import { Component, ViewChild, Injector, Output, EventEmitter, ElementRef, OnInit, AfterViewInit } from '@angular/core';
import { ModalDirective } from 'ngx-bootstrap/modal';
import { TabsetComponent } from 'ngx-bootstrap/tabs';
import { finalize } from 'rxjs/operators';
import {
	LocAlarmsServiceProxy,
	CreateOrEditLocAlarmDto,
	LMapsServiceProxy
} from '@shared/service-proxies/service-proxies';
import { AppComponentBase } from '@shared/common/app-component-base';
import * as moment from 'moment';
import { LocAlarmLMapLookupTableModalComponent } from './locAlarm-lMap-lookup-table-modal.component';
import { ArrayToTreeConverterService } from '@shared/utils/array-to-tree-converter.service';
import Feature from 'ol/Feature';
import { Style, Fill, Stroke, Circle as CircleStyle } from 'ol/style';
import VectorSource from 'ol/source/Vector';
import VectorLayer from 'ol/layer/Vector';
import GeoJSON from 'ol/format/GeoJSON';
import Map from 'ol/Map';
import View from 'ol/View';
import { getCenter, Extent } from 'ol/extent';
import ImageLayer from 'ol/layer/Image';
import Projection from 'ol/proj/Projection';
import Static from 'ol/source/ImageStatic';
import { Draw, Snap } from 'ol/interaction';
import GeometryType from 'ol/geom/GeometryType';
import { AppConsts } from '@shared/AppConsts';
import { TreeNode } from 'primeng/api';
import Polygon from 'ol/geom/Polygon';
import { alarmTypes, alarmShowTypes } from '@app/shared/dict/alarm';

@Component({
	selector: 'createOrEditLocAlarmModal',
	templateUrl: './create-or-edit-locAlarm-modal.component.html',
	styleUrls: ['./create-or-edit-locAlarm-modal.component.less'],
	styles: [
		`
      :host >>> input:disabled {
        color: #ACA899;
        background: #00101a;
      }
    `
	]
})

export class CreateOrEditLocAlarmModalComponent extends AppComponentBase implements OnInit, AfterViewInit {
	@ViewChild('alarmRegionMapDiv', { static: false })
	alarmRegionMap: ElementRef;
	@ViewChild('bottomTabs', { static: false })
	staticTabs: TabsetComponent;
	@ViewChild('createOrEditModal', { static: true })
	modal: ModalDirective;
	@ViewChild('locAlarmLMapLookupTableModal', { static: true })
	locAlarmLMapLookupTableModal: LocAlarmLMapLookupTableModalComponent;
	@Output() modalSave: EventEmitter<any> = new EventEmitter<any>();

	active = false;
	saving = false;
	markerTreeData: TreeNode[];
	selectedMarkers: TreeNode[];
	selctedParents: TreeNode[];
	startTime = '';
	endTime = '';
	locAlarm: CreateOrEditLocAlarmDto = new CreateOrEditLocAlarmDto();
	// 监控方式
	monitorStyle = [0, 1, 0, 0, 0];
	lMapName = '';
	public map: Map;
	layer: ImageLayer;
	regionFeatures: Feature[] = [];
	labelDisabled = {
		OverPersionCountDisabled: true,
		OverSecondDisabled: true,
		GatherRadiusDisabled: true
	};
	drawEvent: Draw;
	// 绘图类型
	drawSnap: Snap;
	drawType = GeometryType.POLYGON;
	extent: Extent = [0, 0, 1152, 328];
	disabledRegion: Boolean;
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
	isOutBounds: Boolean; // 是否选中了越界
	showBrounds: Boolean; // 是否开启越界报警
	outBoundsRegion: any[] = new Array(16).fill('');
	olCoords: any[] = [];
	aAlarmType: any[] = alarmTypes;
	alarmShowType: any[] = alarmShowTypes;
	//默认颜色配置
	aColor=[
		{value:1,class:"r1"},
		{value:2,class:"r2"},
		{value:3,class:"r3"},
		{value:4,class:"r4"},
		{value:5,class:"r5"}
	];

	constructor(
		injector: Injector,
		private elementRef: ElementRef,
		private _lMapsServiceProxy: LMapsServiceProxy,
		private _arrayToTreeConverterService: ArrayToTreeConverterService,
		private _locAlarmsServiceProxy: LocAlarmsServiceProxy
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
		// 读取越界报警配置
		this.showBrounds = abp.setting.get('AppConfig:CrossIsOpen') === 'true';
		this.addInteractions();
	}
	// 添加绘图交互
	addInteractions() {
		this.childrenLayerSource.clear(true);
		let self = this;
		let mapInteractionLength = this.map.getInteractions().getLength();
		if (mapInteractionLength < this.MAX_INTERACTION) {
			this.drawEvent = new Draw({
				source: self.childrenLayerSource,
				type: self.drawType,
				style: self.styleRegion
			});
			this.drawEvent.on('drawstart', (evt) => {
				self.childrenLayerSource.clear(true);
			});
			this.map.addInteraction(self.drawEvent);
		}
	}
	onShown() {
		this.map.setTarget(this.alarmRegionMap.nativeElement);
	}
	// 弹框关闭触发
	initMonitorStyle() {
		this.monitorStyle = [0, 1, 0, 0, 0];
		this.selectedCategories = ['1'];
	}
	show(locAlarmId?: number): void {
		this.selectedMarkers = [];
		this.selctedParents = [];
		this.setLMapIdNull();
		if (!locAlarmId) {
			// 添加
			this.locAlarm = new CreateOrEditLocAlarmDto();
			this.locAlarm.alarmType = 0;
			this.locAlarm.name = '';
			this.locAlarm.alarmDuration = '3';
			this.locAlarm.gatherRadius = '0';
			this.locAlarm.overPersionCount = 0;
			this.locAlarm.overSecond = '0';
			this.locAlarm.fenceHeight = 5;
			this.locAlarm.fenceOpacity = 0.35;
			this.locAlarm.fenceOffset = 0;
			this.locAlarm.isOpenAlarm=true;
			this.locAlarm.colorSetting='2';
			this.locAlarm.id = locAlarmId;
			this.locAlarm.beginTime = moment('HH:mm');
			this.startTime = moment().format('HH:mm');
			this.locAlarm.endTime = moment('HH:mm');
			this.endTime = moment().format('HH:mm');
			this.lMapName = '';
			this.selectedMarkers = [];
			this.active = true;
			this.modal.show();
		} else {
			// 修改
			this.selectedCategories = [];
			this.monitorStyle = [];
			let self = this;
			this._locAlarmsServiceProxy.getLocAlarmForEdit(locAlarmId).subscribe((result) => {
				// console.log(result)
				self.locAlarm = result.locAlarm;
				self.lMapName = result.lMapName;
				self.isOutBounds = result.locAlarm.alarmType === 8;
				self.startTime = self.locAlarm.beginTime.format('HH:mm'); //.startOf('minute');
				self.endTime = self.locAlarm.endTime.format('HH:mm'); //.startOf('minute');
				// let selctedParents = self.locAlarm.department.split(',');
				let selctedParents = self.locAlarm.department ? self.locAlarm.department.split(',') : [];
				self.locAlarm.monitorStyle.split('').forEach((item, index) => {
					if (item === '1') {
						self.selectedCategories.push(index.toString());
					}
					self.monitorStyle.push(Number(item));
				});
				self.selectedMarkers = [];
				for (let marked of self.locAlarm.markerIds) {
					let node = self.findRecursive(self.markerTreeData[0], marked, 1);
					// 查找子级标签
					if (node) {
						// 标签
						self.selectedMarkers.push(node);
					}
				}
				for (let parent of selctedParents) {
					let node = self.findRecursive(self.markerTreeData[0], Number(parent), 0);
					// 查找父级标签
					if (node) {
						// 标签
						self.selctedParents.push(node);
					}
				}
				self.selectedMarkers = self.selectedMarkers.concat(...self.selctedParents);
				self.lMapName = result.lMapName;
				self.selectAlarmType(self.locAlarm.alarmType, 'edit');
				self.active = true;
				self.modal.show();
				self.changeLMap().then(() => {
					if (self.locAlarm.regionGeojsonStr && !self.disabledRegion && !self.isOutBounds) {
						let geojson = new GeoJSON();
						let regionGeo = JSON.parse(self.locAlarm.regionGeojsonStr);
						regionGeo['geometry']['coordinates'][0] = self.correctRegionY(regionGeo['geometry']['coordinates']);
						let feature = geojson.readFeature(JSON.stringify(regionGeo));
						self.childrenLayerSource.addFeature(feature);
					} else if (self.locAlarm.regionGeojsonStr && !self.disabledRegion && self.isOutBounds) {
						self.outBoundsRegion = [];
						let regionGeojsonStr = JSON.parse(result.locAlarm.regionGeojsonStr);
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

	save(): void {
		if (!this.locAlarm.name || this.locAlarm.name.trim() === '') {
			this.pMessage.add({ severity: 'warn', key: 'tc', summary: '请输入名称' });
			return;
		}
		// if (!this.validateLabel(this.locAlarm.name)) {
		// 	this.pMessage.add({ severity: 'warn', key: 'tc', summary: '名称只支持大小写、汉字、数字和下划线' });
		// 	return;
		// }
		if (this.lMapName === '') {
			// abp.message.error('请选择地图');
			this.pMessage.add({ severity: 'warn', key: 'tc', summary: '请选择地图' });
			return;
		}
		if (this.selectedMarkers.length === 0 && !this.isOutBounds) {
			// abp.message.error('请选择标签');
			this.pMessage.add({ severity: 'warn', key: 'tc', summary: '请选择标签' });
			return;
		}
		if (!this.disabledRegion && !this.isOutBounds && this.childrenLayerSource.getFeatures().length === 0) {
			// abp.message.error('请选择区域');
			this.pMessage.add({ severity: 'warn', key: 'tc', summary: '请选择区域' });
			return;
		}
		this.saving = true;
		let st = this.startTime.split(':');
		let et = this.endTime.split(':');
		let department = [];
		this.locAlarm.markerIds = [];
		// 越界报警处理
		if (this.isOutBounds) {
			this.locAlarm.markerIds = [0];
			let boundsRegion = this.perpareBoundsRegion();
			if (boundsRegion) {
				// 判断面是否相交
				let isSeparated = this.judgeBoundsRegion(this.olCoords[0], this.olCoords[1]);
				// console.log(isSeparated, this.olCoords)
				if (isSeparated === 0) {
					this.locAlarm.regionGeojsonStr = JSON.stringify(boundsRegion);
				} else {
					this.pMessage.add({ severity: 'warn', key: 'tc', summary: '越界区域不能相交' });
					return;
				}
			} else {
				return;
			}
		}
		this.locAlarm.beginTime = moment().set('hour', Number(st[0])).set('minute', Number(st[1]));
		this.locAlarm.endTime = moment().set('hour', Number(et[0])).set('minute', Number(et[1]));
		this.locAlarm.monitorStyle = this.monitorStyle.join('');
		if (!this.disabledRegion && !this.isOutBounds) {
			let feat = this.childrenLayerSource.getFeatures();
			if (feat && feat.length > 0) {
				let convertor = new GeoJSON();
				let res = convertor.writeFeature(feat[0]);
				res = JSON.parse(res);
				// 修正Y坐标
				res['geometry']['coordinates'][0] = this.correctRegionY(res['geometry']['coordinates']);
				this.locAlarm.regionGeojsonStr = JSON.stringify(res);
			}
		} else if (this.disabledRegion && !this.isOutBounds) {
			this.locAlarm.regionGeojsonStr = '{"type":"Feature","geometry":{"type":"Polygon","coordinates":[[]]},"properties":null}';
		}
		if (!this.isOutBounds) {
			// 非越界报警下执行
			this.selectedMarkers.forEach((p) => {
				if (p.data.isMarker) {
					this.locAlarm.markerIds.push(p.data.markerId);
				} else if (!p.data.isMarker && p.data.markerId === -1) {
					department.push(p.data.id);
				}
			});
		}
		this.locAlarm.department = department.join(',');
		this._locAlarmsServiceProxy
			.createOrEdit(this.locAlarm)
			.pipe(
				finalize(() => {
					this.saving = false;
				})
			)
			.subscribe(() => {
				this.childrenLayerSource.clear(true);
				this.pMessage.add({ severity: 'success', key: 'tc', summary: this.l('SavedSuccessfully') });
				// this.notify.info(this.l('SavedSuccessfully'));
				this.close();
				this.modalSave.emit(null);
				console.log(1111111111111);  
			});
	}
	// 准备越界报警的坐标数据
	perpareBoundsRegion() {
		let result = [], child = [], coord = [];
		this.olCoords = [];
		for (let i = 0; i < this.outBoundsRegion.length; i++) {
			let item = this.outBoundsRegion[i];
			if (item === '') {
				this.pMessage.add({ severity: 'warn', key: 'tc', summary: '请填写完区域坐标值' });
				return;
			}
			if ((i + 1) % 2 === 0) {
				child.push({ x: this.outBoundsRegion[i - 1], y: item });
				coord.push([this.outBoundsRegion[i - 1], item]);
			}
			if ([16, 8].includes(i + 1)) {
				result.push(child);
				this.olCoords.push(coord);
				child = [];
				coord = [];
			}
		}
		return result;
	}
	// 判断越界区域的空间关系
	judgeBoundsRegion(coorsA, coorsB) {
		let geomA = new Polygon([coorsA]);
		let geomB = new Polygon([coorsB]);
		let boola = coorsA.some(item => {
			return geomB.containsXY(item[0], item[1])
		});
		let boolb = coorsB.some(item => {
			return geomA.containsXY(item[0], item[1])
		});
		// console.log([+boola][+boolb])
		return [
			[0, 1],
			[2, 3]
		][+boola][+boolb];
	}
	openSelectLMapModal() {
		this.locAlarmLMapLookupTableModal.id = this.locAlarm.lMapId;
		this.locAlarmLMapLookupTableModal.displayName = this.lMapName;
		this.locAlarmLMapLookupTableModal.show();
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
		this.locAlarm.lMapId = null;
		this.lMapName = '';
		this.map.removeInteraction(this.drawEvent); // 清楚绘制围栏操作
		// this.map.removeInteraction(this.drawSnap);
		this.setMap(this.loadingMap, this.extent);
	}

	getNewLMapId() {
		this.locAlarm.lMapId = this.locAlarmLMapLookupTableModal.id;
		this.lMapName = this.locAlarmLMapLookupTableModal.displayName;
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
		this.isOutBounds = false;
		this.olCoords = [];
		this.outBoundsRegion = new Array(16).fill('');
		// 清除图层
		this.setLMapIdNull();
	}
	changeLMap() {
		if (!this.locAlarm.lMapId) {
			return;
		}
		return new Promise((resolve, reject) => {
			this._lMapsServiceProxy.getLMapForView(this.locAlarm.lMapId).subscribe((lyrmap) => {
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
		this.locAlarm.gatherRadius = '0';
		this.locAlarm.overPersionCount = 0;
		this.locAlarm.overSecond = '0';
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
		// 越界
		if ([8].includes(value)) {
			this.isOutBounds = true;
		} else {
			this.isOutBounds = false;
		}
		console.log(this.locAlarm.alarmType);
		if(this.locAlarm.alarmType==19){
			OverPersionCountDisabled = true;			
			GatherRadiusDisabled = true;
		}
		this.labelDisabled = {
			OverPersionCountDisabled,
			OverSecondDisabled,
			GatherRadiusDisabled
		};
		
		 this.locAlarm.alarmType = value;  
	}
	// 选择监控方式触发
	checkMonitorStyle(event: any, value: any): void {
		if (Number(value) !== 1) {
			this.bindCheck(event, value);
			this.monitorStyle[value] = event ? 1 : 0;
		}
	}
	// 选择声光报警关联弹框
	bindCheck(event: any, value: any) {
		const SG_ALARM = '4', ALERT_ALARM = '3';
		if (value === SG_ALARM) {
			this.monitorStyle[3] = event ? 1 : 0;
			if (event && !this.selectedCategories.find(item => item === ALERT_ALARM)) {
				this.selectedCategories.push(ALERT_ALARM);
			}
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
			this.locAlarm[label] = value;
		} else {
			this.locAlarm[label] = '0';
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

	handleChangeSwitch(event) {
		const { checked } = event;
		this.locAlarm.isOpenAlarm = checked ? true : false;
	  }
}
