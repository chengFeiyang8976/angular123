import { Component, ViewChild, Injector, Output, EventEmitter, ElementRef, OnInit, AfterViewInit } from '@angular/core';
import { ModalDirective } from 'ngx-bootstrap/modal';
import { TabsetComponent } from 'ngx-bootstrap/tabs';
import { finalize } from 'rxjs/operators';
import {
	LMapsServiceProxy,
	JudgeCarPositionServiceProxy,
	JudgeCarPositionDto,
	CreateOrEditJudgeCarPositionDto
} from '@shared/service-proxies/service-proxies';
import { AppComponentBase } from '@shared/common/app-component-base';
import { LocAlarmLMapLookupTableModalComponent } from '../../locAlarms/locAlarm-lMap-lookup-table-modal.component';
import Feature from 'ol/Feature';
import { Style, Icon} from 'ol/style';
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
import IconAnchorUnits from 'ol/style/IconAnchorUnits';
import { TreeNode } from 'primeng/api';

@Component({
  selector: 'createOrEditJudgeCarPositionModal',
  templateUrl: './JudgeCarPosition.component.html',
  styleUrls: ['./JudgeCarPosition.component.less']
})

export class JudgeCarPositionComponent extends AppComponentBase implements OnInit, AfterViewInit {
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
	JudgeCarPositionDto: CreateOrEditJudgeCarPositionDto = new CreateOrEditJudgeCarPositionDto();
	lMapName = '';
	public map: Map;
	layer: ImageLayer;
	regionFeatures: Feature[] = [];
	drawEvent: Draw;
	// 绘图类型
	drawSnap: Snap;
	drawType = GeometryType.POINT;
	extent: Extent = [0, 0, 1152, 328];
	styleRegion = new Style({
		image: new Icon(
			({
					anchor: [35, 65],
					anchorXUnits: IconAnchorUnits.PIXELS,
					anchorYUnits: IconAnchorUnits.PIXELS,
					//图标缩放比例
					scale: 0.5,
					//透明度
					opacity: 1,
					//图标的url
					src: './assets/images/xj.png'
			})
	)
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
	layerTreeData: TreeNode[];

	constructor(
		injector: Injector,
		private _lMapsServiceProxy: LMapsServiceProxy,		
		private _judgeCarPositionService: JudgeCarPositionServiceProxy
	) {
		super(injector);
	}

	ngAfterViewInit() {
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
	}
	show(locInspectId?: number): void {
		this.setLMapIdNull();
		this.getLayers();
		if (!locInspectId) {
			// 添加
			this.JudgeCarPositionDto = new CreateOrEditJudgeCarPositionDto();
			this.JudgeCarPositionDto.judgeCarPositionName = '';		
			this.JudgeCarPositionDto.inspectPointGeojsonStr = '';
			this.lMapName = '';
			this.JudgeCarPositionDto.beaconValue=-65;
			this.JudgeCarPositionDto.beaconMac='';
			this.JudgeCarPositionDto.beaconMac1='';
			this.JudgeCarPositionDto.positionMac='';
			this.JudgeCarPositionDto.positionMac1='';
		} else {
			// 修改
			let _this = this;
			this._judgeCarPositionService.getJudgeCarPositionForView(locInspectId).subscribe((res: JudgeCarPositionDto) => {
				console.log(res)
				_this.JudgeCarPositionDto.id = res.id;
				_this.JudgeCarPositionDto.mapCode = _this.findMapIdByCode(res.mapCode);
				_this.JudgeCarPositionDto.inspectPointGeojsonStr = res.inspectPointGeojsonStr;
				_this.JudgeCarPositionDto.judgeCarPositionName = res.judgeCarPositionName;
				_this.JudgeCarPositionDto.beaconMac=res.beaconMac;
				_this.JudgeCarPositionDto.beaconMac1=res.beaconMac1;
				_this.JudgeCarPositionDto.positionMac=res.positionMac;
				_this.JudgeCarPositionDto.positionMac1=res.positionMac1;
				_this.JudgeCarPositionDto.beaconValue=res.beaconValue;				
				_this.lMapName = res.mapName
				_this.changeLMap().then(() => {
					if (_this.JudgeCarPositionDto.inspectPointGeojsonStr) {
						let geojson = new GeoJSON();
						let regionGeo = JSON.parse(_this.JudgeCarPositionDto.inspectPointGeojsonStr);
						regionGeo['geometry']['coordinates'] = _this.correctRegionY(regionGeo['geometry']['coordinates']);
						let feature = geojson.readFeature(JSON.stringify(regionGeo));
						_this.childrenLayerSource.addFeature(feature);
					}
				})
			})
		}
		this.active = true;
		this.modal.show();
		this.addInteractions();
	}

	save(): void {
		if (!this.JudgeCarPositionDto.judgeCarPositionName || this.JudgeCarPositionDto.judgeCarPositionName.trim() === '') {
			this.pMessage.add({ severity: 'warn', key: 'tc', summary: '请输入名称' });
			return;
		}
		if (!this.validateLabel(this.JudgeCarPositionDto.judgeCarPositionName)) {
			this.pMessage.add({ severity: 'warn', key: 'tc', summary: '名称只支持大小写、汉字、数字和下划线' });
			return;
		}
		if (this.lMapName === '') {
			this.pMessage.add({ severity: 'warn', key: 'tc', summary: '请选择地图' });
			return;
		}
		if (this.childrenLayerSource.getFeatures().length === 0) {
			this.pMessage.add({ severity: 'warn', key: 'tc', summary: '请添加巡检点' });
			return;
		}
		this.saving = true;
		this.JudgeCarPositionDto.mapCode = this.findMapCodeById(this.JudgeCarPositionDto.mapCode);
		let feat = this.childrenLayerSource.getFeatures();
		if (feat && feat.length > 0) {
			let convertor = new GeoJSON();
			let res = convertor.writeFeature(feat[0]);
			res = JSON.parse(res);
			// 修正Y坐标
			res['geometry']['coordinates'] = this.correctRegionY(res['geometry']['coordinates']);
			this.JudgeCarPositionDto.inspectPointGeojsonStr = JSON.stringify(res);
		}
		// console.log(this.locPoint)
		this._judgeCarPositionService
			.createOrEdit(this.JudgeCarPositionDto)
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
		// 从缓存中拿去地图数据
		private getLayers(): void {
			let layerData = window.localStorage.getItem('layerTreeData');
			this.layerTreeData = JSON.parse(layerData)
			// console.log(this.layerTreeData)
			// this.mainMapCode = this.layerTreeData[0]['data']['lMap']['id'];
		}
	openSelectLMapModal() {
		// console.log(this.locPoint)
		this.locAlarmLMapLookupTableModal.id = this.JudgeCarPositionDto.mapCode;
		this.locAlarmLMapLookupTableModal.displayName = this.lMapName;
		this.locAlarmLMapLookupTableModal.show();
	}
	// 修正Y坐标
	correctRegionY(coordinates: any) {
		if (Object.prototype.toString.call(coordinates) === '[object Array]') {
			coordinates[1] = this.extent[3] - coordinates[1];
			return coordinates;
		}
		return [];
	}
	setLMapIdNull() {
		this.JudgeCarPositionDto.mapCode = null;
		this.lMapName = '';
		this.map.removeInteraction(this.drawEvent); // 清楚绘制围栏操作
		this.setMap(this.loadingMap, this.extent);
	}

	findMapIdByCode(code: number) {
		let layer = this.layerTreeData[0];
		if (layer['data']['lMap']['code'] === code) {
			return layer['data']['lMap']['id']
		} else {
			let map = layer.children.find(item => item['data']['lMap']['code'] === code)
			return map ? map['data']['lMap']['id'] : 0
		}
	}
	findMapCodeById(id: number) {
		let layer = this.layerTreeData[0];
		if (layer['data']['lMap']['id'] === id) {
			return layer['data']['lMap']['code']
		} else {
			let map = layer.children.find(item => item['data']['lMap']['id'] === id)
			return map ? map['data']['lMap']['code'] : 0
		}
	}

	getNewLMapId() {
		// console.log(this.locAlarmLMapLookupTableModal)
		this.JudgeCarPositionDto.mapCode = this.locAlarmLMapLookupTableModal.id;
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
		// 清除图层
		this.setLMapIdNull();
	}
	changeLMap() {
		if (!this.JudgeCarPositionDto.mapCode) {
			return;
		}
		return new Promise((resolve, reject) => {
			this._lMapsServiceProxy.getLMapForView(this.JudgeCarPositionDto.mapCode).subscribe((lyrmap) => {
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
}
