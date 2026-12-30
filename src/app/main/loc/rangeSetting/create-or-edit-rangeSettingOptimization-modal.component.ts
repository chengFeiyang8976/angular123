import { Component, ViewChild, Injector, Output, EventEmitter, ElementRef, OnInit, AfterViewInit } from '@angular/core';
import { ModalDirective } from 'ngx-bootstrap/modal';
import { TabsetComponent } from 'ngx-bootstrap/tabs';
import { finalize } from 'rxjs/operators';
import {	
	CreateOrEditRangeSettingDto,
	RangeSettingServiceProxy,
	LMapsServiceProxy
} from '@shared/service-proxies/service-proxies';
import { AppComponentBase } from '@shared/common/app-component-base';
import * as moment from 'moment';
import { rangeSettingLMapLookupTableModalComponent } from './rangeSetting-lMap-lookup-table-modal.component';
import { ArrayToTreeConverterService } from '@shared/utils/array-to-tree-converter.service';
import Feature from 'ol/Feature';
import { Style, Fill, Stroke, Circle as CircleStyle } from 'ol/style';
import VectorSource from 'ol/source/Vector';
import VectorLayer from 'ol/layer/Vector';
import GeoJSON from 'ol/format/GeoJSON';
import { Coordinate } from 'ol/coordinate';
import Map from 'ol/Map';
import View from 'ol/View';
import { getCenter, Extent } from 'ol/extent';
import ImageLayer from 'ol/layer/Image';
import Projection from 'ol/proj/Projection';
import Static from 'ol/source/ImageStatic';
import { Draw, Snap,Modify,DragPan } from 'ol/interaction';
import GeometryType from 'ol/geom/GeometryType';
import { AppConsts } from '@shared/AppConsts';
import { TreeNode } from 'primeng/api';
import { alarmTypes, alarmShowTypes } from '@app/shared/dict/alarm';
import { SelectItem } from 'primeng/api';
import Overlay from "ol/Overlay";
import { LineString, Polygon } from "ol/geom";

@Component({
	selector: 'createOrEditrangeSettingOptimizationModal',
	templateUrl: './create-or-edit-rangeSettingOptimization-modal.component.html',
	styleUrls: ['./create-or-edit-rangeSettingOptimization-modal.component.less'],
	styles: [
		`
      :host >>> input:disabled {
        color: #ACA899;
        background: #00101a;
      }
    `
	]
})

export class CreateOrEditrangeSettingOptimizationModalComponent extends AppComponentBase implements OnInit, AfterViewInit {
	@ViewChild('alarmRegionMapDiv', { static: false })
	alarmRegionMap: ElementRef;
	@ViewChild('bottomTabs', { static: false })
	staticTabs: TabsetComponent;
	@ViewChild('createOrEditModal', { static: true })
	modal: ModalDirective;
	@ViewChild('locAlarmLMapLookupTableModal', { static: true })
	rangeSettingLMapLookupTableModal: rangeSettingLMapLookupTableModalComponent;
	@Output() modalSave: EventEmitter<any> = new EventEmitter<any>();

	active = false;
	saving = false;
	markerTreeData: TreeNode[];
	selectedMarkers: TreeNode[];
	selctedParents: TreeNode[];
	coordinate:Coordinate;
	startTime = '';
	endTime = '';
	selectedType: any;
	locRangeSetting: CreateOrEditRangeSettingDto = new CreateOrEditRangeSettingDto();	
	
	lMapName = '';
	public map: Map;
	layer: ImageLayer;
	regionFeatures: Feature[] = [];	
	drawEvent: Draw;
	modify:Modify;
	pan:null;
	// 绘图类型
	drawSnap: Snap;
	drawType = GeometryType.POLYGON;
	//drawType = GeometryType.POINT;
	classGroup: SelectItem[] = [];
	selectedClass: any;
	selectClassInfo='';
	//drawType = GeometryType.LINE_STRING;
	
	extent: Extent = [0, 0, 1152, 328];
	disabledRegion: Boolean;
	measureTooltipElement:any;	
	measureTooltip:Overlay;
	// 监控输出选项'
	selectedCategories: string[] = ['1'];
	styleRegion = new Style({
		fill: new Fill({
			color: 'rgba(255, 128, 128, .2)'
		}),
		stroke: new Stroke({
			color: '#ff0000',
			width: 2
		}),
		image: new CircleStyle({
		radius: 7,
		fill: new Fill({
			color: '#ff8080',
		}),
    })
	});
	childrenLayerSource = new VectorSource({
		features: this.regionFeatures,
		attributions: 'childenLayer'
	});
	childrenMapLayer = new VectorLayer({
		source: this.childrenLayerSource,
		style: this.styleRegion
	});
	loadingMap: string = '/assets/images/loading.png';
	MAX_INTERACTION: number = 10;	
	outBoundsRegion: any[] = new Array(16).fill('');
	olCoords: any[] = [];
	aAlarmType: any[] = alarmTypes;
	alarmShowType: any[] = alarmShowTypes;
	sketch:any;
	sketchName='优化判断区';
	AllRangeInfo: string[];
	AllolCoords: any[] = [];//绘制完成存储
	constructor(
		injector: Injector,
		private elementRef: ElementRef,
		private _lMapsServiceProxy: LMapsServiceProxy,
		private _arrayToTreeConverterService: ArrayToTreeConverterService,
		private _RangeSettingServiceProxy: RangeSettingServiceProxy
	) {
		super(injector);
	}

	ngAfterViewInit() {
		this.getTreeDataFromServer();
	}

	ngOnInit() {
		
		let projection = new Projection({
			code: 'xkcd-image',
			units: 'pixels',
			extent: this.extent
		});
		let sourceConfig = {
			attributions: '',
			url: this.loadingMap,
			projection: projection,
			imageExtent: this.extent
		};
		let layerSource: Static = new Static(sourceConfig);
		this.layer = new ImageLayer({
			visible: true,
			source: layerSource
		});
		this.map = new Map({
			controls: [],
			layers: [this.layer, this.childrenMapLayer],
			view: new View({
				projection: projection,
				center: getCenter(this.extent),
				zoom: 2,
				maxZoom: 8
			})
		});		
		this.addInteractions();
		let _this=this;
		_this.classGroup=[];
		//优化判断区
		let classes=['自动定位区域','优化模拟区','模拟点位'];
        let result = [].concat(classes);
        // @ts-ignore
        if (result) {
            result.forEach((item) => {
                _this.classGroup = [
                    ..._this.classGroup,
                    {
                        label:
                            item,
                        value: {
                            id: item                           
                        },
                    },
                ];
            });
        }		
	}
	createMeasureTooltip() {
		if (this.measureTooltipElement) {
			this.measureTooltipElement.parentNode.removeChild(this.measureTooltipElement);
		}
		this.measureTooltipElement = document.createElement("div");
		this.measureTooltipElement.className = "ol-tooltip ol-tooltip-measure";
		this.measureTooltip = new Overlay({
		  element: this.measureTooltipElement,
		  offset: [0, -15],		 
		  //positioning: "bottom-center",
		  stopEvent: false,
		  insertFirst: false
		});
		this.map.addOverlay(this.measureTooltip);
	  }
	  
	// 添加绘图交互
	addInteractions() {
		// this.AllRangeInfo=[];
		// this.childrenLayerSource.clear(true);
	
		let self = this;
		self.AllolCoords = [];				
		let mapInteractionLength = this.map.getInteractions().getLength();	
		if (mapInteractionLength < this.MAX_INTERACTION) {
			self.drawEvent = new Draw({
				source: self.childrenLayerSource,
				type: self.drawType,
				style: self.styleRegion,
				snapTolerance:1,
			});			
			this.drawEvent.on('drawstart', (evt) => {			
				//console.log(self.childrenLayerSource);
				
				self.sketch=evt.feature;
				let tooltipCoord;
				//console.log(self.sketch);
				let listener = self.sketch.getGeometry().on("change", function (evt) {					
					const geom = evt.target;
					let output;
					if (geom instanceof Polygon) {
					  output = self.sketchName;
					  tooltipCoord = geom.getInteriorPoint().getCoordinates(); 		
					 // console.log(tooltipCoord);			  
					} else if (geom instanceof LineString) {
					  output = self.sketchName;
					  tooltipCoord = geom.getLastCoordinate();
					}
					self.measureTooltipElement.innerHTML = output;
					self.measureTooltip.setPosition(tooltipCoord);
				  });
			});	
			this.drawEvent.on("drawend", function (evt) {			     
				self.measureTooltipElement.innerHTML = self.sketchName;			
				self.measureTooltipElement.className = "ol-tooltip ol-tooltip-static";
				self.measureTooltip.setOffset([0, -7]);
				self.AllRangeInfo.push(self.sketchName);
				//console.log(self.measureTooltip);
				//console.log(self.measureTooltipElement);
				// unset sketch
				self.sketch = null;
				// unset tooltip so that a new one can be created
				self.measureTooltipElement = null;
				self.createMeasureTooltip();
				
				let feat=self.childrenLayerSource.getFeatures();
				if (feat && feat.length > 0){
					let convertor = new GeoJSON();
					
					feat.forEach(element => {
						let flag=false;	
						let res1 = convertor.writeFeature(element);
						res1 = JSON.parse(res1);	
						console.log(JSON.stringify(res1));
						if(self.AllolCoords.length==0){
							self.AllolCoords.push(JSON.stringify(res1));
						}else{
							self.AllolCoords.forEach(element1 => {
								if(element1==JSON.stringify(res1)){
									flag=true;
								}
							});
							if(flag==false){
								self.AllolCoords.push(JSON.stringify(res1));
							}
						}
						
					});
					console.log(self.AllolCoords);
					console.log(self.AllRangeInfo);
				}else{
					console.log('空空空');
				}			
			  });		
			this.map.addInteraction(self.drawEvent);
			//this.map.addInteraction(self.modify);
		}
		this.createMeasureTooltip();
	}
	mapOnkeydownFn(e){
		let self = this;
		if(e.keyCode==90&&e.ctrlKey){
			
		}
	}
	onShown() {
		this.map.setTarget(this.alarmRegionMap.nativeElement);
	}
	// 弹框关闭触发
	initMonitorStyle() {		
		this.selectedCategories = ['1'];
	}
	show(name?: string): void {
		let lays= this.map.getOverlays();
		//console.log(lays);
		lays.forEach(element1 => {
			//console.log(element1);
			this.map.removeOverlay(element1);			
		});
		lays.forEach(element1 => {
			//console.log(element1);
			this.map.removeOverlay(element1);			
		});
		lays.forEach(element1 => {
			//console.log(element1);
			this.map.removeOverlay(element1);			
		});
		this.AllRangeInfo=[];
		this.childrenLayerSource.clear(true);
		this.selctedParents = [];
		this.setLMapIdNull();
		if (!name) {
			// 添加
			this.locRangeSetting = new CreateOrEditRangeSettingDto();
			this.locRangeSetting.name='';
			this.locRangeSetting.geoRegionString='';
			this.lMapName = '';			
			this.locRangeSetting.id = '';	
			this.locRangeSetting.rangeType=0;			
			this.active = true;
			this.modal.show();
		} else {
			// 修改
			this.selectedCategories = [];	
			this.AllRangeInfo=[];	
			this.AllolCoords=[];	
			let self = this;
			this._RangeSettingServiceProxy.getAllOptimizationByName(name).subscribe((result) => {
				//console.log(result);
				
				self.locRangeSetting.geoRegionString='';
				result.forEach(element => {
					//self.locRangeSetting = element;
					self.locRangeSetting.name=element.name;
					self.lMapName = element.lMapName;	
					self.locRangeSetting.lMapId=element.lMapId;
					self.locRangeSetting.id=element.id;
					if(element.rangeType==2){
						this.AllRangeInfo.push('优化判断区');
						self.locRangeSetting.geoRegionString+=element.geoRegionString+'$';
						self.AllolCoords.push(element.geoRegionString);
					}else if(element.rangeType==3){
						this.AllRangeInfo.push('优化模拟区');
						self.locRangeSetting.geoRegionString+=element.geoRegionString+'$';
						self.AllolCoords.push(element.geoRegionString);
					}else{
						this.AllRangeInfo.push('模拟点位');
						self.locRangeSetting.geoRegionString+=element.geoRegionString.split("$")[0]+'$';
						self.AllolCoords.push(element.geoRegionString.split("$")[0]);
					}					
				});	
				
				self.active = true;
				self.modal.show();				
				self.changeLMap().then(() => {
					if (self.locRangeSetting.geoRegionString) {
						let geojson = new GeoJSON();
						//console.log(self.locRangeSetting.geoRegionString);
						let geoArr=self.locRangeSetting.geoRegionString.split("$");
						let datai=0;
						geoArr.forEach(element => {
							if(element!=''){
								//console.log(element);
								let regionGeo = JSON.parse(element);
								//console.log(regionGeo);
								if(regionGeo['geometry']['type']=='Point'){
									regionGeo['geometry']['coordinates'] = this.correctRegionYByPoint(regionGeo['geometry']['coordinates']);		
								}else{
									regionGeo['geometry']['coordinates'][0] = this.correctRegionY(regionGeo['geometry']['coordinates']);
									self.setInnerHtml(self.AllRangeInfo[datai],regionGeo['geometry']['coordinates'][0][0]);		
								}
								//regionGeo['geometry']['coordinates'][0] = self.correctRegionY(regionGeo['geometry']['coordinates']);								
								
								let feature = geojson.readFeature(JSON.stringify(regionGeo));
								self.childrenLayerSource.addFeature(feature);
								datai++;
							}
							
						});	
						let newAllolCoords=[];
						self.AllolCoords.forEach(element=>{
							let regionGeo = JSON.parse(element);								
							if(regionGeo['geometry']['type']=='Point'){
								regionGeo['geometry']['coordinates'] = this.correctRegionYByPoint(regionGeo['geometry']['coordinates']);		
							}else{
								regionGeo['geometry']['coordinates'][0] = this.correctRegionY(regionGeo['geometry']['coordinates']);							
							}
							newAllolCoords.push(JSON.stringify(regionGeo));
						})
						self.AllolCoords=newAllolCoords;
						console.log(self.AllolCoords);
						console.log(self.AllRangeInfo);					
					} 
					// else if (self.locRangeSetting.geoRegionString) {
					// 	self.outBoundsRegion = [];
					// 	let regionGeojsonStr = JSON.parse(result[0].geoRegionString);
					// 	for (let i = 0; i < regionGeojsonStr.length; i++) {
					// 		let item = regionGeojsonStr[i];
					// 		if (Array.isArray(item)) {
					// 			item.forEach(coord => {
					// 				self.outBoundsRegion.push(coord.x);
					// 				self.outBoundsRegion.push(coord.y);
					// 			})
					// 		}
					// 	}
					// }
				});
			});
		}
		this.addInteractions();
		this.markerTreeData[0].expanded = true;


		
			
	
	}
	setInnerHtml(str:string,coord:any){
		this.measureTooltipElement.innerHTML = str;
		this.measureTooltip.setPosition(coord);			
		this.measureTooltipElement.className = "ol-tooltip ol-tooltip-static";
		this.sketch = null;		
		this.measureTooltipElement = null;		
		 this.createMeasureTooltip();
		// console.log(this.measureTooltip);
	}
	onChangeClass(event: any) {        
        if(event.value.id=='自动定位区域'){	
			this.sketchName='自动定位区域';	
			if(this.drawType!=GeometryType.POLYGON){
				this.drawType=GeometryType.POLYGON;			
				this.map.removeInteraction(this.drawEvent);
				this.addInteractions();
			}	
			//this.locRangeSetting.rangeType=0;
        }else if(event.value.id=='优化模拟区'){	
			this.sketchName='优化模拟区';
			if(this.drawType!=GeometryType.POLYGON){
				this.drawType=GeometryType.POLYGON;			
				this.map.removeInteraction(this.drawEvent);
				this.addInteractions();
			}
			
        }else if(event.value.id=='模拟点位'){	
			this.sketchName='模拟点位';	
			if(this.drawType!=GeometryType.POINT){
				this.drawType=GeometryType.POINT;			
				this.map.removeInteraction(this.drawEvent);
				this.addInteractions();
			}	
        }         
    }

	save(): void {		
		
		if (!this.locRangeSetting.name || this.locRangeSetting.name.trim() === '') {
			this.pMessage.add({ severity: 'warn', key: 'tc', summary: '请输入名称' });
			return;
		}
		if (!this.validateLabel(this.locRangeSetting.name)) {
			this.pMessage.add({ severity: 'warn', key: 'tc', summary: '名称只支持大小写、汉字、数字和下划线' });
			return;
		}
		if (this.lMapName === '') {		
			this.pMessage.add({ severity: 'warn', key: 'tc', summary: '请选择地图' });
			return;
		}		
		if (this.childrenLayerSource.getFeatures().length === 0) {		
			this.pMessage.add({ severity: 'warn', key: 'tc', summary: '请选择区域' });
			return;
		}		
		let NotPointInfo=[];
		this.AllRangeInfo.forEach(element=>{
			if(element!='模拟点位'){
				NotPointInfo.push(element);
			}
		})
		if(NotPointInfo.length>3){
			this.pMessage.add({ severity: 'warn', key: 'tc', summary: '最多可设置三个区域' });
			return;
		}	
		if(this.locRangeSetting.id!=''){
			this._RangeSettingServiceProxy
			.deleteRangeSettingByName(this.locRangeSetting.name)
			.subscribe(() => {				                     
			});
		}
		this.saving = true;	
		//let feat = this.childrenLayerSource.getFeatures();
		let dataArr:any[] = [];
		// if (feat && feat.length > 0) {
		// 	let convertor = new GeoJSON();	
		// 	let sdata=0;		
		// 	feat.forEach(element => {
		// 		let res1 = convertor.writeFeature(element);
		// 		res1 = JSON.parse(res1);	
		// 		console.log(JSON.stringify(res1));	

		// 		if(res1['geometry']['type']=='Point'){
		// 			res1['geometry']['coordinates'] = this.correctRegionYByPoint(res1['geometry']['coordinates']);		
		// 		}else{
		// 			res1['geometry']['coordinates'][0] = this.correctRegionY(res1['geometry']['coordinates']);		
		// 		}
		// 		console.log(JSON.stringify(res1)+'$'+this.AllRangeInfo[sdata]+'$'+sdata);						
		// 		 let sss=JSON.stringify(res1)+'$'+this.AllRangeInfo[sdata]+'$'+sdata;	
		// 		 dataArr.push(JSON.stringify(sss));
		// 		sdata++;
		// 	});			
		// }
		if(this.AllolCoords.length>0){
			let sdata=0;
			this.AllolCoords.forEach(element => {				
				let res1 = element;	
				res1 = JSON.parse(res1);	
				console.log(JSON.stringify(res1));	
				if(res1['geometry']['type']=='Point'){
					res1['geometry']['coordinates'] = this.correctRegionYByPoint(res1['geometry']['coordinates']);		
				}else{
					res1['geometry']['coordinates'][0] = this.correctRegionY(res1['geometry']['coordinates']);		
				}
				console.log(JSON.stringify(res1)+'$'+this.AllRangeInfo[sdata]+'$'+sdata);						
				 let sss=JSON.stringify(res1)+'$'+this.AllRangeInfo[sdata]+'$'+sdata;	
				 dataArr.push(JSON.stringify(sss));
				sdata++;
			});	
		}
		if(dataArr.length==this.AllolCoords.length){
			console.log('相同了');
			dataArr.forEach(element1 => {
				let element=JSON.parse(element1);
				let setting= new CreateOrEditRangeSettingDto();	
				if(element.split("$")[1]=='优化判断区'){
					setting.rangeType=2;
					setting.geoRegionString=element.split("$")[0];
				}
				if(element.split("$")[1]=='优化模拟区'){
					setting.rangeType=3;
					setting.geoRegionString=element.split("$")[0];
				}
				if(element.split("$")[1]=='模拟点位'){
					setting.rangeType=5;
					setting.geoRegionString=element.split("$")[0]+"$"+element.split("$")[2];
				}
				console.log(setting.geoRegionString);
				setting.id='';
				setting.lMapId=this.locRangeSetting.lMapId;
				setting.name=this.locRangeSetting.name;			
				this._RangeSettingServiceProxy.createOrEdit(setting)
					.pipe(
						finalize(() => {
							this.saving = false;
						})
					)
					.subscribe(() => {
						console.log('成功');
					});
					
			});
		}	
		
		
		this.childrenLayerSource.clear(true);
		this.AllRangeInfo=[];
		this.pMessage.add({ severity: 'success', key: 'tc', summary: this.l('SavedSuccessfully') });				
		this.close();
		this.modalSave.emit(null);		
	}
	
	openSelectLMapModal() {
		this.rangeSettingLMapLookupTableModal.id = this.locRangeSetting.lMapId;
		this.rangeSettingLMapLookupTableModal.displayName = this.lMapName;
		this.rangeSettingLMapLookupTableModal.show();
	}
	// 修正Y坐标
	correctRegionY(coordinates) {
		if (Object.prototype.toString.call(coordinates) === '[object Array]') {
			let aCoordinates = coordinates[0];
			//console.log((coordinates.length));
			coordinates = aCoordinates.map((item) => {
				item[1] = this.extent[3] - item[1];
				return item;
			});
			return coordinates;
		}
		return [];
	}
	// 修正Y坐标
	correctRegionYByPoint(coordinates: any) {
		if (Object.prototype.toString.call(coordinates) === '[object Array]') {
			coordinates[1] = this.extent[3] - coordinates[1];
			return coordinates;
		}
		return [];
	}
	setLMapIdNull() {
		this.locRangeSetting.lMapId = null;
		this.lMapName = '';
		this.map.removeInteraction(this.drawEvent); // 清楚绘制围栏操作
		// this.map.removeInteraction(this.drawSnap);
		this.setMap(this.loadingMap, this.extent);
	}

	getNewLMapId() {
		this.locRangeSetting.lMapId = this.rangeSettingLMapLookupTableModal.id;
		this.lMapName = this.rangeSettingLMapLookupTableModal.displayName;
		let self = this;
		this.changeLMap().then(() => {
			self.childrenLayerSource.clear(true);
		});
	}

	close(): void {
		this.initMonitorStyle();
		this.active = false;
		this.modal.hide();
		this.childrenLayerSource.clear(true);
		this.disabledRegion = false;	
		this.olCoords = [];
		this.outBoundsRegion = new Array(16).fill('');
		// 清除图层
		this.setLMapIdNull();
	}
	changeLMap() {
		if (!this.locRangeSetting.lMapId) {
			return;
		}
		return new Promise((resolve, reject) => {
			this._lMapsServiceProxy.getLMapForView(this.locRangeSetting.lMapId).subscribe((lyrmap) => {
				let lyrExtent: ol.Extent = [0, 0, lyrmap.lMap.width, lyrmap.lMap.height];
				this.extent = lyrExtent || this.extent;
				this.setMap(AppConsts.remoteServiceBaseUrl + lyrmap.lMap.filePath, this.extent);
				resolve(lyrmap);
			});
		})
	}
	// 设置地图
	setMap(url: string, extent: any) {
		let po: olx.ProjectionOptions = {
			code: 'xkcd-image',
			units: 'pixels',
			extent: this.extent
		};
		let lyrProjection = new Projection(po);
		this.layer.setSource(
			new Static({
				attributions: '',
				url,
				projection: lyrProjection,
				imageExtent: this.extent
			})
		);
		this.map.setView(
			new View({
				projection: lyrProjection,
				center: getCenter(this.extent),
				zoom: 1.5,
				maxZoom: 4,
				minZoom: 0.5
			})
		);
		this.childrenLayerSource.clear(true);
	}

	private getTreeDataFromServer(): void {
		let self = this;
		let items = JSON.parse(window.localStorage.getItem('markerTreeData'));
		// console.log(items)
		this.markerTreeData = this._arrayToTreeConverterService.createTree(
			items,
			'parentId',
			'id',
			null,
			'children',
			[
				{
					target: 'label',
					targetFunction(item) {
						return item.displayName;
					}
				},
				{
					target: 'expandedIcon',
					value: 'fa fa-folder-open m--font-warning'
				},
				{
					target: 'collapsedIcon',
					value: 'fa fa-folder m--font-warning'
				},
				{
					target: 'leaf',
					targetFunction(item) {
						return item.isMarker;
					}
				},
				{
					target: 'selectable',
					value: true
				},
				{
					target: 'icon',
					targetFunction(item) {
						if (item.isMarker) {
							return 'fa fa-user m--font-warning';
						} else {
							return 'fa fa-folder m--font-warning';
						}
					}
				},
				{
					target: 'memberCount',
					targetFunction(item) {
						return item.memberCount;
					}
				},
				{
					target: 'roleCount',
					targetFunction(item) {
						return item.roleCount;
					}
				}
			]
		);
		this.markerTreeData[0].expanded = true;
	}
	/**
	 *
	 * @param node 节点
	 * @param id 查找的id
	 * @param pic 1：查找标签，0：查找组织
	 */
	private findRecursive(node: TreeNode, id: number, pic?: number): TreeNode {
		let fileType = pic === 1 ? 'markerId' : 'id';
		if (node.data[fileType] === id) {
			return node;
		}
		if (node.children) {
			for (let n of node.children) {
				let res = this.findRecursive(n, id, pic);
				if (res) {
					return res;
				}
			}
		}
	}
	initAlarmParams() {		
	}

	// 取消选择时出发
	onNodeUnselect(event: any) {
		const { parent } = event.node;
		if (parent) {
			let parentId = parent['data']['id'];
			this.spliceMarkers(parentId);
		}
	}

	onChangeNumber(event: any, label: string) {
		const { value } = event.target;
		let reg = /^[0-9]+$/;
		if (reg.test(value)) {
			this.locRangeSetting[label] = value;
		} else {
			this.locRangeSetting[label] = '0';
		}
	}

	spliceMarkers(parentId: number) {
		for (let i = 0; i < this.selectedMarkers.length; i++) {
			let item = this.selectedMarkers[i];
			if (item['data']['id'] === parentId) {
				this.selectedMarkers.splice(i, 1);
				let id = item['data']['parentId'];
				if (!id) {
					return;
				} else {
					this.spliceMarkers(id);
				}
			}
		}
	}
}
