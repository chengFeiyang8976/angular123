import { Component, ViewChild, Injector, Output, EventEmitter, ElementRef, OnInit, AfterViewInit } from '@angular/core';
import { ModalDirective } from 'ngx-bootstrap/modal';
import { TabsetComponent } from 'ngx-bootstrap/tabs';
import { finalize } from 'rxjs/operators';
import {	
	CreateOrEditRangeSettingDto,
	RangeSettingServiceProxy,
	LMapsServiceProxy,
	ExamineAreaSettingServiceProxy,
	CreateOrEditExamineAreaSettingDto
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
	selector: 'createOrEditrangeSettingModal',
	templateUrl: './create-or-edit-rangeSetting-modal.component.html',
	styleUrls: ['./create-or-edit-rangeSetting-modal.component.less'],
	styles: [
		`
      :host >>> input:disabled {
        color: #ACA899;
        background: #00101a;
      }
    `
	]
})

export class CreateOrEditrangeSettingModalComponent extends AppComponentBase implements OnInit, AfterViewInit {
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
	locRangeSetting: CreateOrEditExamineAreaSettingDto = new CreateOrEditExamineAreaSettingDto();	
	//默认颜色配置
	aColor=[
		{value:1,class:"r1"},
		{value:2,class:"r2"},
		{value:3,class:"r3"},
		{value:4,class:"r4"},
		{value:5,class:"r5"}
	];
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
			color: '#ff8080',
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

	constructor(
		injector: Injector,
		private elementRef: ElementRef,
		private _lMapsServiceProxy: LMapsServiceProxy,
		private _arrayToTreeConverterService: ArrayToTreeConverterService,
		private _RangeSettingServiceProxy: RangeSettingServiceProxy,
		private _ExamineAreaSettingServiceProxy: ExamineAreaSettingServiceProxy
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
		// let _this=this;
		// _this.classGroup=[];
		// let classes=['吸附区域','定位区域'];
        // let result = [].concat(classes);
        // // @ts-ignore
        // if (result) {
        //     result.forEach((item) => {
        //         _this.classGroup = [
        //             ..._this.classGroup,
        //             {
        //                 label:
        //                     item,
        //                 value: {
        //                     id: item                           
        //                 },
        //             },
        //         ];
        //     });
        // }		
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
		this.childrenLayerSource.clear(true);
		let self = this;
		let qujuNumber=0;		
		let mapInteractionLength = this.map.getInteractions().getLength();	
		console.log(mapInteractionLength);
		if (mapInteractionLength < this.MAX_INTERACTION) {
			self.drawEvent = new Draw({
				source: self.childrenLayerSource,
				type: self.drawType,
				style: self.styleRegion,
				snapTolerance:1,
			});			
			this.drawEvent.on('drawstart', (evt) => {
				qujuNumber++;
				console.log(evt);
				self.sketch=evt.feature;
				let tooltipCoord;
				let listener = self.sketch.getGeometry().on("change", function (evt) {
					//console.log(evt);
					const geom = evt.target;
					let output;
					if (geom instanceof Polygon) {
					  output = qujuNumber;
					  tooltipCoord = geom.getInteriorPoint().getCoordinates(); 		
					  console.log(tooltipCoord);			  
					} else if (geom instanceof LineString) {
					  output = qujuNumber;
					  tooltipCoord = geom.getLastCoordinate();
					}
					// self.measureTooltipElement.innerHTML = output;
					self.measureTooltip.setPosition(tooltipCoord);
				  });
			});	
			this.drawEvent.on("drawend", function (evt) {			     
				// self.measureTooltipElement.innerHTML = qujuNumber;			
				self.measureTooltipElement.className = "ol-tooltip ol-tooltip-static";
				self.measureTooltip.setOffset([0, -7]);
				console.log(self.measureTooltip);
				console.log(self.measureTooltipElement);
				// unset sketch
				self.sketch = null;
				// unset tooltip so that a new one can be created
				self.measureTooltipElement = null;
				self.createMeasureTooltip();				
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
	show(rangeSettingId?: string): void {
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
		this.selctedParents = [];
		this.setLMapIdNull();
		if (!rangeSettingId) {
			// 添加
			this.locRangeSetting = new CreateOrEditExamineAreaSettingDto();
			this.locRangeSetting.name='';
			this.locRangeSetting.regionGeojsonStr='';
			this.lMapName = '';			
			this.locRangeSetting.id = parseInt(rangeSettingId);	
			// this.locRangeSetting.rangeType=0;
			// this.selectClassInfo='吸附区域';
			this.active = true;
			this.modal.show();
		} else {
			// 修改
			this.selectedCategories = [];			
			let self = this;
			this._ExamineAreaSettingServiceProxy.getWifiInfoForEdit(parseInt(rangeSettingId)).subscribe((result) => {
				console.log(result);
				self.locRangeSetting = result;
				self.lMapName = result.lMapName;
				self.active = true;
				self.modal.show();
				self.changeLMap().then(() => {
					if (self.locRangeSetting.regionGeojsonStr) {
						let geojson = new GeoJSON();
						console.log(self.locRangeSetting.regionGeojsonStr);
						let geoArr=self.locRangeSetting.regionGeojsonStr.split("$");
						geoArr.forEach(element => {
							if(element!=''){
								let regionGeo = JSON.parse(element);
								regionGeo['geometry']['coordinates'][0] = self.correctRegionY(regionGeo['geometry']['coordinates']);								
								// self.setInnerHtml(self.selectClassInfo,regionGeo['geometry']['coordinates'][0][0]);
								let feature = geojson.readFeature(JSON.stringify(regionGeo));
								self.childrenLayerSource.addFeature(feature);
							}
							
						});
						// let regionGeo = JSON.parse(self.locRangeSetting.geoRegionString);
						// regionGeo['geometry']['coordinates'][0] = self.correctRegionY(regionGeo['geometry']['coordinates']);
						// let feature = geojson.readFeature(JSON.stringify(regionGeo));
						// self.childrenLayerSource.addFeature(feature);
					} else if (self.locRangeSetting.regionGeojsonStr) {
						self.outBoundsRegion = [];
						let regionGeojsonStr = JSON.parse(result.regionGeojsonStr);
						for (let i = 0; i < regionGeojsonStr.length; i++) {
							let item = regionGeojsonStr[i];
							if (Array.isArray(item)) {
								item.forEach(coord => {
									self.outBoundsRegion.push(coord.x);
									self.outBoundsRegion.push(coord.y);
								})
							}
						}
					}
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
		 console.log(this.measureTooltip);
	}
	onChangeClass(event: any) {        
        // if(event.value.id=='吸附区域'){		
		// 	this.locRangeSetting.rangeType=0;
        // }else if(event.value.id=='定位区域'){			
		// 	this.locRangeSetting.rangeType=1;
        // }        
    }

	save(): void {
		if (!this.locRangeSetting.name || this.locRangeSetting.name.trim() === '') {
			this.pMessage.add({ severity: 'warn', key: 'tc', summary: '请输入名称' });
			return;
		}
		// if (!this.validateLabel(this.locRangeSetting.name)) {
		// 	this.pMessage.add({ severity: 'warn', key: 'tc', summary: '名称只支持大小写、汉字、数字和下划线' });
		// 	return;
		// }
		if (this.lMapName === '') {		
			this.pMessage.add({ severity: 'warn', key: 'tc', summary: '请选择地图' });
			return;
		}		
		if (this.childrenLayerSource.getFeatures().length === 0) {		
			this.pMessage.add({ severity: 'warn', key: 'tc', summary: '请选择区域' });
			return;
		}
		this.saving = true;
		let st = this.startTime.split(':');
		let et = this.endTime.split(':');
		let department = [];		
		
		let feat = this.childrenLayerSource.getFeatures();
		if (feat && feat.length > 0) {
			let convertor = new GeoJSON();
			this.locRangeSetting.regionGeojsonStr="";
			feat.forEach(element => {
				let res1 = convertor.writeFeature(element);
				res1 = JSON.parse(res1);
				res1['geometry']['coordinates'][0] = this.correctRegionY(res1['geometry']['coordinates']);
				console.log(JSON.stringify(res1));	
				this.locRangeSetting.regionGeojsonStr+=JSON.stringify(res1)+'$';	
			});
			// let res = convertor.writeFeature(feat[0]);
			// res = JSON.parse(res);
			// // 修正Y坐标
			// res['geometry']['coordinates'][0] = this.correctRegionY(res['geometry']['coordinates']);
			// this.locRangeSetting.geoRegionString = JSON.stringify(res);
		}			
		this._ExamineAreaSettingServiceProxy
			.createOrEdit(this.locRangeSetting)
			.pipe(
				finalize(() => {
					this.saving = false;
				})
			)
			.subscribe(() => {
				this.childrenLayerSource.clear(true);
				this.pMessage.add({ severity: 'success', key: 'tc', summary: this.l('SavedSuccessfully') });				
				this.close();
				this.modalSave.emit(null);
			});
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
			coordinates = aCoordinates.map((item) => {
				item[1] = this.extent[3] - item[1];
				return item;
			});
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
	// 报警类型选择触发
	selectAlarmType(value: any, type?: string) {
		value = Number(value);
		type != 'edit' && this.initAlarmParams();
		this.disabledRegion = false;
		this.childrenLayerSource.clear(true);
		let mapInteractionLength = this.map.getInteractions().getLength();
		if (mapInteractionLength < this.MAX_INTERACTION) {
			this.addInteractions();
		}
		let OverPersionCountDisabled = false,
			OverSecondDisabled = false,
			GatherRadiusDisabled = false;
		if ([0, 1].includes(value)) {
			OverPersionCountDisabled = true;
			OverSecondDisabled = true;
			GatherRadiusDisabled = true;
		}
		if ([2].includes(value)) {
			GatherRadiusDisabled = true;
		}
		if ([3, 9, 10].includes(value)) {
			OverPersionCountDisabled = true;
			GatherRadiusDisabled = true;
		}
		if ([5, 8].includes(value)) {
			OverPersionCountDisabled = true;
			OverSecondDisabled = true;
			GatherRadiusDisabled = true;
		}
		if ([4].includes(value)) {
			this.disabledRegion = true;
			this.map.removeInteraction(this.drawEvent);
		}
		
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
