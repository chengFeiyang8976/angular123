import { Component, ViewChild, Injector, Output, EventEmitter, ElementRef, OnInit, AfterViewInit } from '@angular/core';
import { ModalDirective } from 'ngx-bootstrap/modal';
import { TabsetComponent } from 'ngx-bootstrap/tabs';
import { finalize } from 'rxjs/operators';
import {
	CreateOrEditLocAlarmDto,
	LMapsServiceProxy,
	InspectInfoServiceProxy,
	CreateOrEditInspectInfoDto,
	InspectPointServiceProxy,
	GetInspectInfoForViewDto
} from '@shared/service-proxies/service-proxies';
import {
	CalculateService,
	IMapAxis,
} from '@app/shared/common/calculate.service';
import { AppComponentBase } from '@shared/common/app-component-base';
import * as moment from 'moment';
import { LocAlarmLMapLookupTableModalComponent } from '../../locAlarms/locAlarm-lMap-lookup-table-modal.component';
import { ArrayToTreeConverterService } from '@shared/utils/array-to-tree-converter.service';
import Feature from 'ol/Feature';
import { Style, Icon, Text as olText, Fill } from 'ol/style';
import VectorSource from 'ol/source/Vector';
import VectorLayer from 'ol/layer/Vector';
import GeoJSON from 'ol/format/GeoJSON';
import Map from 'ol/Map';
import View from 'ol/View';
import { getCenter, Extent } from 'ol/extent';
import ImageLayer from 'ol/layer/Image';
import Projection from 'ol/proj/Projection';
import Static from 'ol/source/ImageStatic';
import GeometryType from 'ol/geom/GeometryType';
import { AppConsts } from '@shared/AppConsts';
import { TreeNode } from 'primeng/api';
import { alarmShowTypes, weekShowTypes } from '@app/shared/dict/alarm';
import IconAnchorUnits from 'ol/style/IconAnchorUnits';

@Component({
  selector: 'createOrEditLocInspectRouteModal',
  templateUrl: './inspects-route.component.html',
  styleUrls: ['./inspects-route.component.less']
})

export class InspectsRouteComponent extends AppComponentBase implements OnInit, AfterViewInit {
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
	locRoute: CreateOrEditInspectInfoDto = new CreateOrEditInspectInfoDto();
	// 监控方式
	monitorStyle = [0, 1, 0, 0];
	public map: Map;
	layer: ImageLayer;
	regionFeatures: Feature[] = [];
	labelDisabled = {
		OverPersionCountDisabled: true,
		OverSecondDisabled: true,
		GatherRadiusDisabled: true
	};
	// 巡检点
	inspectsPoints: any[] = [];
	// 绘图类型
	drawType = GeometryType.POINT;
	extent: Extent = [0, 0, 1152, 328];
	// 监控输出选项'
	selectedCategories: string[] = ['1'];
	// 重复类别输出选项
	selectedWeek: string[] = [];
	childrenLayerSource = new VectorSource({
		features: this.regionFeatures,
		attributions: 'childenLayer'
	});
	childrenMapLayer = new VectorLayer({
		source: this.childrenLayerSource
	});
	loadingMap = '/assets/images/loading.png';
	MAX_INTERACTION = 10;
	alarmShowType: any[] = alarmShowTypes.filter(item => item.value !== '4' && item.value !== '0');
	weekShowType: any[] = weekShowTypes;
	selectedInspectPoint: any[] = [];
	// 是否显示巡检路线
	isShowMap: boolean;
	weekProps: string[] = weekShowTypes.map(item => item.prop);
	// 总图code
	mainMapCode = 1;
	layerTreeData: TreeNode[];

	constructor(
		injector: Injector,
		private _lMapsServiceProxy: LMapsServiceProxy,
		private _arrayToTreeConverterService: ArrayToTreeConverterService,
		private _inspectInfoService: InspectInfoServiceProxy,
		private _inspectPointService: InspectPointServiceProxy,
		private _calcService: CalculateService,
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
	}
	onShown() {
		this.map.setTarget(this.alarmRegionMap.nativeElement);
	}
	// 弹框关闭触发
	initMonitorStyle() {
		this.monitorStyle = [0, 1, 0, 0];
		this.selectedCategories = ['1'];
		this.selectedWeek = [];
	}
	show(locRouteId?: number): void {
		this.selectedMarkers = [];
		this.selctedParents = [];
		this.setLMapIdNull();
		this.getAllPointInspect();
		this.getLayers();
		let self = this;
		if (!locRouteId) {
			// 添加
			this.locAlarm = new CreateOrEditLocAlarmDto();
			this.locAlarm.name = '';
			this.locAlarm.beginTime = moment('HH:mm');
			this.startTime = moment().format('HH:mm');
			this.locAlarm.endTime = moment('HH:mm');
			this.endTime = moment().format('HH:mm');
			this.selectedMarkers = [];
			self.changeLMap(self.mainMapCode).then(() => {});
			this.active = true;
			this.modal.show();
		} else {
			// 修改
			this.selectedCategories = [];
			this.monitorStyle = [];
			this._inspectInfoService.getInspectInfoForView(locRouteId).subscribe((result: GetInspectInfoForViewDto) => {
				// console.log(result)
				self.locRoute.id = result.id;
				self.locRoute.name = result.name;
				self.locRoute.beginTime = result.beginTime;
				self.locRoute.endTime = result.endTime;
				self.locRoute.department = result.department;
				self.locRoute.inspectPoints = result.inspectPointViewDtos.map(item => item.id);
				self.locRoute.markerIds = result.locationMarkers.map(item => item.id);
				self.startTime = self.locRoute.beginTime.format('HH:mm');
				self.endTime = self.locRoute.endTime.format('HH:mm');
				self.selectedInspectPoint = self.locRoute.inspectPoints;
				for (let key in result) {
					if (self.weekProps.includes(key)) {
						result[key] && self.selectedWeek.push(key);
					}
				}
				// console.log(self.selectedWeek)
				self.locRoute.monitorStyle = result.monitorStyle;
				// let selctedParents = []
				let selctedParents = self.locRoute.department ? self.locRoute.department.split(',') : [];
				console.log(selctedParents);
				for (let marked of self.locRoute.markerIds) {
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
				result.monitorStyle.split('').forEach((item, index) => {
					(item === '1') && self.selectedCategories.push(index.toString());
					self.monitorStyle.push(Number(item));
				});
				self.selectedMarkers = self.selectedMarkers.concat(...self.selctedParents);
				self.changeLMap(self.mainMapCode).then(() => {
					if (result.inspectPointViewDtos.length > 0) {
						self.setPointToMap(result.inspectPointViewDtos);
					}
				});
				self.active = true;
				self.modal.show();
			});
		}
		this.markerTreeData[0].expanded = true;
	}
	// 将分图坐标投影成总图
	coordConversion(datalayer: any, coord: any) {
		let mapAxis: IMapAxis = {
				leftTopX: datalayer['data']['lMap']['relatedLeftTopX'],
				leftTopY: datalayer['data']['lMap']['relatedLeftTopY'],
				rightBottomX: datalayer['data']['lMap']['relatedpRigthBottomX'],
				rightBottomY: datalayer['data']['lMap']['relatedpRigthBottomY'],
		};
		return this._calcService.GetMasterPoint(
				mapAxis,
				coord,
				datalayer['data']['lMap']['splitType'],
				datalayer['data']['lMap']['width'],
				datalayer['data']['lMap']['height']
		);
	}
	pointStyle(item: any) {
		return new Style({
			image: new Icon({
					anchor: [35, 65],
					anchorXUnits:
							IconAnchorUnits.PIXELS,
					anchorYUnits:
							IconAnchorUnits.PIXELS,
					//图标缩放比例
					scale: 0.5,
					//透明度
					opacity: 0.9,
					//图标的url
					src: './assets/images/xj.png',
			}),
			text: new olText({
					textAlign: 'center',
					//文本基线
					textBaseline: 'middle',
					//字体样式
					font: 'normal 14px',
					//文本内容
					text: item['name'],
					offsetY: 0,
					fill: new Fill({
						color: '#fff',
					}),
			}),
	});
	}
	// 从缓存中拿去地图数据
	private getLayers(): void {
		let layerData = window.localStorage.getItem('layerTreeData');
		this.layerTreeData = JSON.parse(layerData);
		// console.log(this.layerTreeData)
		this.mainMapCode = this.layerTreeData[0]['data']['lMap']['id'];
	}
	/**
	 * TODO 根据巡检点绘制图
	 * @param points
	 */
	setPointToMap(points: any[]) {
		let geojson = new GeoJSON();
		// this.childrenLayerSource.clear();
		points.forEach(item => {
			let mapCode = item.mapCode;
			let regionGeo = JSON.parse(item.inspectPointGeojsonStr);
			if (mapCode !== 1) {
				// 分图转总图
				let datalayer = this.layerTreeData[0].children.find(
					(p) => p.data.lMap.code === mapCode
				);
				regionGeo['geometry']['coordinates'] = this.coordConversion(
						datalayer,
						regionGeo['geometry']['coordinates']
				);
			}
			regionGeo['geometry']['coordinates'] = this.correctRegionY(regionGeo['geometry']['coordinates']);
			let feature = geojson.readFeature(JSON.stringify(regionGeo));
			feature.setStyle(() => {
				return this.pointStyle(item);
			});
			this.childrenLayerSource.addFeature(feature);
		});
	}


	save(): void {
		if (!this.locRoute.name || this.locRoute.name.trim() === '') {
			this.pMessage.add({ severity: 'warn', key: 'tc', summary: '请输入名称' });
			return;
		}
		if (!this.validateLabel(this.locRoute.name)) {
			this.pMessage.add({ severity: 'warn', key: 'tc', summary: '名称只支持大小写、汉字、数字和下划线' });
			return;
		}
		if (!this.checkTime(this.startTime, this.endTime)) {
			this.pMessage.add({ severity: 'warn', key: 'tc', summary: '时间错误' });
			return;
		}
		// if (this.selectedWeek.length === 0) {
		// 	this.pMessage.add({ severity: 'warn', key: 'tc', summary: '请选择重复类别' });
		// 	return;
		// }
		if (this.selectedInspectPoint.length === 0) {
			this.pMessage.add({ severity: 'warn', key: 'tc', summary: '请选择巡检点' });
			return;
		}
		if (this.selectedMarkers.length === 0) {
			this.pMessage.add({ severity: 'warn', key: 'tc', summary: '请选择标签' });
			return;
		}
		this.saving = true;
		let st = this.startTime.split(':');
		let et = this.endTime.split(':');
		this.locRoute.markerIds = [];
		// this.locRoute.markerIds = [];
		let department = [];
		this.selectedMarkers.forEach((p) => {
			if (p.data.isMarker) {
				this.locRoute.markerIds.push(p.data.markerId);
			} else if (!p.data.isMarker && p.data.markerId === -1) {
				department.push(p.data.id);
			}
		});
		this.locRoute.markerIds = Array.from(new Set(this.locRoute.markerIds));
		this.locRoute.department = department.join(',');
		this.locRoute.inspectPoints = this.selectedInspectPoint;
		this.locRoute.beginTime = moment().set('hour', Number(st[0])).set('minute', Number(st[1]));
		this.locRoute.endTime = moment().set('hour', Number(et[0])).set('minute', Number(et[1]));
		this.locRoute.monitorStyle = this.monitorStyle.join('');
		this.locRoute.markerIds = this.selectedMarkers.filter(item => item.data.isMarker).map(item => item.data.markerId);
		this.selectedWeek.forEach(item => {
			this.locRoute[item] = true;
		});
		// console.log(this.locRoute)
		this._inspectInfoService
			.createOrEdit(this.locRoute)
			.pipe(
				finalize(() => {
					this.saving = false;
				})
			)
			.subscribe(() => {
				// this.childrenLayerSource.clear(true);
				this.pMessage.add({ severity: 'success', key: 'tc', summary: this.l('SavedSuccessfully') });
				this.close();
				this.modalSave.emit(null);
			});
	}
	/**
	 * TODO 判断时分是否合法
	 * @param start 开始时分
	 * @param end 结束时分
	 * @returns Boolean
	 */
	checkTime(start: string, end: string) {
		let startTime = start.split(':');
		let endTime = end.split(':');
		if (startTime[0] > endTime[0]) {
			return false;
		}
		if (startTime[0] === endTime[0] && startTime[1] >= endTime[1]) {
			return false;
		}
		return true;
	}
	// 修正Y坐标
	correctRegionY(coordinates: any[]) {
		if (Object.prototype.toString.call(coordinates) === '[object Array]') {
			coordinates[1] = this.extent[3] - coordinates[1];
			return coordinates;
		}
		return [];
	}
	setLMapIdNull() {
		this.setMap(this.loadingMap, this.extent);
	}
	/**
	 * TODO 获取所有巡检点
	 */
	getAllPointInspect() {
		const _this = this;
		this._inspectPointService.getAllByNoPage().subscribe(res => {
			// console.log(res)
			_this.inspectsPoints = [].concat(res);
		});
	}

	getNewLMapId() {
		let self = this;
		this.changeLMap(self.mainMapCode).then(() => {
			self.childrenLayerSource.clear(true);
		});
	}

	close(): void {
		this.initMonitorStyle();
		this.active = false;
		this.childrenLayerSource.clear(true);
		this.selectedInspectPoint = [];
		this.locRoute = new CreateOrEditInspectInfoDto();
		// 清除图层
		this.setLMapIdNull();
		this.modal.hide();
	}
	changeLMap(code: number = 1) {
		let _this = this;
		return new Promise((resolve, reject) => {
			_this._lMapsServiceProxy.getLMapForView(code).subscribe((lyrmap) => {
				let lyrExtent: ol.Extent = [0, 0, lyrmap.lMap.width, lyrmap.lMap.height];
				_this.extent = lyrExtent || _this.extent;
				_this.setMap(AppConsts.remoteServiceBaseUrl + lyrmap.lMap.filePath, _this.extent);
				resolve(lyrmap);
			});
		});
	}
	// 设置地图
	setMap(url: string, extent: any) {
		let po: olx.ProjectionOptions = {
			code: 'xkcd-image',
			units: 'pixels',
			extent: extent
		};
		let lyrProjection = new Projection(po);
		this.layer.setSource(
			new Static({
				attributions: '',
				url,
				projection: lyrProjection,
				imageExtent: extent
			})
		);
		this.map.setView(
			new View({
				projection: lyrProjection,
				center: getCenter(extent),
				zoom: 1.5,
				maxZoom: 4,
				minZoom: 0.5
			})
		);
		this.childrenLayerSource.clear(true);
	}

	private getTreeDataFromServer(): void {
		let items = JSON.parse(window.localStorage.getItem('markerTreeData'));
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
	// 选择监控方式触发
	checkMonitorStyle(event: any, value: any): void {
		if (Number(value) !== 1) {
			this.monitorStyle[value] = event ? 1 : 0;
		}
	}
	// 选择重复类别触发
	checkWeekStyle(event: any, value: any): void {
		console.log(event, value);
		// console.log(this.selectedWeek, this.weekProps)
	}
	// 取消选择时出发
	onNodeUnselect(event: any) {
		const { parent } = event.node;
		if (parent) {
			let parentId = parent['data']['id'];
			this.spliceMarkers(parentId);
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
	/**
	 * TODO 选择训练点触发，同时在地图上绘制巡检点
	 * @param event
	 * @param value
	 */
	checkInspectsPoint(event: Extent, value: number) {
		// console.log(event, value)
		// console.log(this.selectedInspectPoint)
		this.childrenLayerSource.clear();
		this.showRouteMap();
		let points = [];
		let filter_point = [];
		// 筛选出所选的巡检点的路线
		this.selectedInspectPoint.forEach(item => {
			filter_point = this.inspectsPoints.filter(point => point.id === item);
			points.push(filter_point);
			this.setPointToMap(filter_point);
		});
		// console.log(filter_point)
	}
	// 是否显示地图路线
	showRouteMap() {
		this.isShowMap = this.selectedInspectPoint.length > 0;
	}
}
