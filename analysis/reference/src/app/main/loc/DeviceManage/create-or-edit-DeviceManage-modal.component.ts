import { Component, ViewChild, Injector, Output, EventEmitter,ElementRef,OnInit } from '@angular/core';
import { ModalDirective } from 'ngx-bootstrap/modal';
import { finalize } from 'rxjs/operators';
import { ZH_WifiInfoDto,ZH_WifiInfoServiceProxy,LMapsServiceProxy, OrganizationUnitServiceProxy, ListResultDtoOfMarkerOrganizationUnitViewDto,CreateOrEditZH_WifiInfoDto } from '@shared/service-proxies/service-proxies';
import { AppComponentBase } from '@shared/common/app-component-base';
import * as moment from 'moment';
import { AppConsts } from '@shared/AppConsts';
import { HttpResponse } from '@angular/common/http';
import { List } from 'lodash';
import { SelectItem } from 'primeng/api';
import Map from 'ol/Map';
import ImageLayer from 'ol/layer/Image';
import Feature from 'ol/Feature';
import { Draw, Snap } from 'ol/interaction';
import GeometryType from 'ol/geom/GeometryType';
import { getCenter, Extent } from 'ol/extent';
import { Style, Icon} from 'ol/style';
import IconAnchorUnits from 'ol/style/IconAnchorUnits';
import VectorSource from 'ol/source/Vector';
import VectorLayer from 'ol/layer/Vector';
import { TreeNode } from 'primeng/api';
import Projection from 'ol/proj/Projection';
import Static from 'ol/source/ImageStatic';
import View from 'ol/View';
import { LocAlarmLMapLookupTableModalComponent } from '../locAlarms/locAlarm-lMap-lookup-table-modal.component';
import { TabsetComponent } from 'ngx-bootstrap/tabs';
import GeoJSON from 'ol/format/GeoJSON';




@Component({
	selector: 'createOrEditDeviceManageModal',
	templateUrl: './create-or-edit-DeviceManage-modal.component.html',
	styleUrls: ['./create-or-edit-DeviceManage-modal.component.less']
})
export class CreateOrEditDeviceManageModalComponent extends AppComponentBase implements OnInit {
	@ViewChild('alarmRegionMapDiv', { static: false })
	alarmRegionMap: ElementRef;
	@ViewChild('createOrEditModal', { static: true })
	modal: ModalDirective;	
	@ViewChild('locAlarmLMapLookupTableModal', { static: true })
	locAlarmLMapLookupTableModal: LocAlarmLMapLookupTableModalComponent;
	@ViewChild('bottomTabs', { static: false })
	staticTabs: TabsetComponent;

	@Output() modalSave: EventEmitter<any> = new EventEmitter<any>();

	active = false;
	saving = false;	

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
					src: './assets/images/control.png'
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

	//设备所属地图
	GmapCode=0;
	//设备列表
	deviceInfo: CreateOrEditZH_WifiInfoDto = new CreateOrEditZH_WifiInfoDto();	
	//默认颜色配置
	aColor=[
		{value:1,class:"r1"},
		{value:2,class:"r2"},
		// {value:3,class:"r3"},
		// {value:4,class:"r4"},
		// {value:5,class:"r5"}
	];
	shape=[
        {value:1,class:"./assets/images/SW_LYQ01.png"},
        {value:2,class:"./assets/images/SW_LYQ02.png"},
        // {value:3,class:"./assets/images/box.png"},
		// {value:4,class:"./assets/images/gray.png"},
    ];
	constructor(
		injector: Injector,
		private _ZH_WifiInfoServiceProxy: ZH_WifiInfoServiceProxy,
		private _organizationUnitService: OrganizationUnitServiceProxy,
		private _lMapsServiceProxy: LMapsServiceProxy		
		) {
		super(injector);		
	}
	ngOnInit(){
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
	onShown() {
		this.map.setTarget(this.alarmRegionMap.nativeElement);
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
	setLMapIdNull() {
		this.GmapCode = null;
		this.lMapName = '';
		this.map.removeInteraction(this.drawEvent); // 清楚绘制围栏操作
		this.setMap(this.loadingMap, this.extent);
	}
	// 从缓存中拿去地图数据
	private getLayers(): void {
		let layerData = window.localStorage.getItem('layerTreeData');
		this.layerTreeData = JSON.parse(layerData);		
	}
	getNewLMapId() {
		// console.log(this.locAlarmLMapLookupTableModal)
		this.GmapCode = this.locAlarmLMapLookupTableModal.id;
		this.lMapName = this.locAlarmLMapLookupTableModal.displayName;
		let self = this;
		this.changeLMap().then(() => {
			self.childrenLayerSource.clear(true);
		});
	}
	
	// 设置地图
	setMap(url: string, extent: any) {
		console.log(url);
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
	openSelectLMapModal() {
		// console.log(this.locPoint)
		this.locAlarmLMapLookupTableModal.id = this.GmapCode;
		this.locAlarmLMapLookupTableModal.displayName = this.lMapName;
		this.locAlarmLMapLookupTableModal.show();
	}

	show(deviceId?: number): void {				
		this.setLMapIdNull();
		this.getLayers();
		let that=this;		
		let _this = this;		
		if (!deviceId) {
			this.deviceInfo = new CreateOrEditZH_WifiInfoDto();
			this.deviceInfo.id = deviceId;			
			this.deviceInfo.deviceMac = '';			
			this.lMapName = '';
			this.deviceInfo.channel=0;
			this.deviceInfo.colorSetting='0';
			this.deviceInfo.deviceName='';
			this.deviceInfo.devicePointGeojsonStr='';
			this.deviceInfo.mapCode=0;
			this.deviceInfo.remake='';
			this.deviceInfo.signalIntension=0;
			this.deviceInfo.ssid='';
			this.active = true;			
			this.modal.show();
		} else {			
			this._ZH_WifiInfoServiceProxy.getWifiInfoForEdit(deviceId).subscribe((result) => {
				console.log(result);
				this.deviceInfo = result;				
				this.lMapName = _this.findMapNameById(this.deviceInfo.mapCode);
				this.GmapCode=this.deviceInfo.mapCode;
				console.log(this.lMapName);				
				this.changeLMap().then(() => {
					if (_this.deviceInfo.devicePointGeojsonStr) {
						let geojson = new GeoJSON();
						let regionGeo = JSON.parse(_this.deviceInfo.devicePointGeojsonStr);
						regionGeo['geometry']['coordinates'] = _this.correctRegionY(regionGeo['geometry']['coordinates']);
						let feature = geojson.readFeature(JSON.stringify(regionGeo));
						_this.childrenLayerSource.addFeature(feature);
					}
				});
				this.active = true;
				this.modal.show();
			});
		}
		this.addInteractions();
	}
	changeLMap() {
		console.log('hsdjkfhsdjafhkjsdfhksdj')
		if (!this.GmapCode) {
			return;
		}
		return new Promise((resolve, reject) => {
			this._lMapsServiceProxy.getLMapForView(this.GmapCode).subscribe((lyrmap) => {
				let lyrExtent: ol.Extent = [0, 0, lyrmap.lMap.width, lyrmap.lMap.height];
				this.extent = lyrExtent || this.extent;
				this.setMap(AppConsts.remoteServiceBaseUrl + lyrmap.lMap.filePath, this.extent);
				resolve(lyrmap);
			});
		})
	}
	
	save(): void {
		// if (!this.deviceInfo.organizationUnitId || this.deviceInfo.organizationUnitId < 1) {			
		// 	this.pMessage.add({ severity: 'warn', key: 'tc', summary: '请选择测量组！' });
		// 	return;
		// }
		// if (!this.deviceInfo.loraSettingId || this.deviceInfo.loraSettingId < 1) {			
		// 	this.pMessage.add({ severity: 'warn', key: 'tc', summary: '请选择物联网关！' });
		// 	return;
		// }
		if (!this.deviceInfo.deviceName || this.deviceInfo.deviceName.trim() === '') {			
			this.pMessage.add({ severity: 'warn', key: 'tc', summary: '请输入设备名字！' });
			return;
		}
		if (!this.deviceInfo.deviceMac) {			
			this.pMessage.add({ severity: 'warn', key: 'tc', summary: '请输入设备ID！' });
			return;
		}	
		if (this.lMapName === '') {
			this.pMessage.add({ severity: 'warn', key: 'tc', summary: '请选择地图' });
			return;
		}
		if (this.childrenLayerSource.getFeatures().length === 0) {
			this.pMessage.add({ severity: 'warn', key: 'tc', summary: '请添加设备位置！' });
			return;
		}
		// if (!this.deviceInfo.ip) {			
		// 	this.pMessage.add({ severity: 'warn', key: 'tc', summary: '请输入设备IP！' });
		// 	return;
		// }	
		// let pattern = /^(\d{1,3}\.){3}\d{1,3}$/;
		// if (!pattern.test(this.deviceInfo.ip)){
		// 	this.pMessage.add({ severity: 'warn', key: 'tc', summary: 'IP地址输入不正确！' });
		// 	return;
		// }

		// if (!this.deviceInfo.port) {			
		// 	this.pMessage.add({ severity: 'warn', key: 'tc', summary: '请输入设备端口！' });
		// 	return;
		// }	
		// pattern = /^[0-9]*$/;
		// if (!pattern.test(this.deviceInfo.port)){
		// 	this.pMessage.add({ severity: 'warn', key: 'tc', summary: '端口输入不正确！' });
		// 	return;
		// }

		// if (!this.deviceInfo.lon) {			
		// 	this.pMessage.add({ severity: 'warn', key: 'tc', summary: '请填写设备位置经度!' });
		// 	return;
		// }	
		// pattern = /^-?[1-9]\d*\.\d*|0\.\d*[1-9]\d*$/;
		// if (!pattern.test(String(this.deviceInfo.lon))){
		// 	this.pMessage.add({ severity: 'warn', key: 'tc', summary: '经度输入只能为浮点数！' });
		// 	return;
		// }
		// if (!this.deviceInfo.lat) {			
		// 	this.pMessage.add({ severity: 'warn', key: 'tc', summary: '请填写设备位置纬度!' });
		// 	return;
		// }
		// if (!pattern.test(String(this.deviceInfo.lat))){
		// 	this.pMessage.add({ severity: 'warn', key: 'tc', summary: '纬度输入只能为浮点数！' });
		// 	return;
		// }
		// pattern = /^[0-9]*$/;
		// if (!this.deviceInfo.alt) {			
		// 	this.pMessage.add({ severity: 'warn', key: 'tc', summary: '请填写设备位置高度!' });
		// 	return;
		// }
		// if (!pattern.test(String(this.deviceInfo.alt))){
		// 	this.pMessage.add({ severity: 'warn', key: 'tc', summary: '设备高度只能为整数！' });
		// 	return;
		// }
		// let pattern1 = /^-?[1-9]\d*\.\d*|0\.\d*[1-9]\d*$/;
		// pattern = /^[0-9]*$/;
		// if (!this.deviceInfo.angle) {			
		// 	this.pMessage.add({ severity: 'warn', key: 'tc', summary: '请填写设备位置角度!' });
		// 	return;
		// }
		// if (!pattern.test(String(this.deviceInfo.angle))&&!pattern1.test(String(this.deviceInfo.angle))){
		// 	this.pMessage.add({ severity: 'warn', key: 'tc', summary: '设备角度只能为整数或浮点数！' });
		// 	return;
		// }

		if (true) {
			this.saving = true;
			this.deviceInfo.mapCode = this.findMapCodeById(this.GmapCode);
			let feat = this.childrenLayerSource.getFeatures();
			if (feat && feat.length > 0) {
				let convertor = new GeoJSON();
				let res = convertor.writeFeature(feat[0]);
				res = JSON.parse(res);
				// 修正Y坐标
				res['geometry']['coordinates'] = this.correctRegionY(res['geometry']['coordinates']);
				this.deviceInfo.devicePointGeojsonStr = JSON.stringify(res);
			}
			let num = '';
			let sLen = 12 - this.deviceInfo.deviceMac.length;
			for (let i = 0; i < sLen; i++) {
				num += '0';
			}
			let self = this;
			this.deviceInfo.deviceMac = num + this.deviceInfo.deviceMac;		
			
			this._ZH_WifiInfoServiceProxy
				.createOrEdit(self.deviceInfo)
				.pipe(
					finalize(() => {
						self.saving = false;
					})
				)
				.subscribe(() => {
					self.pMessage.add({ severity: 'success', key: 'tc', summary: '保存成功' });
					self.close();
					self.modalSave.emit(null);
					abp.event.trigger('abp.origin.update', true);
					// self.getTreeDataFromServer();
				});
		}
	}

	

	close(): void {
		this.active = false;		
		this.modal.hide();
	}
	// 限制输入框【16进制】,最长12位
	setIdentify(event) {
		const pattern = /^[a-fA-F0-9]*$/;
		const MAX_LENGTH = 12;
		if (event.target.value.length <= MAX_LENGTH) {
			if (pattern.test(event.target.value)) {
				event.target.value = event.target.value.toUpperCase();
			} else {
				event.target.value = event.target.value.replace(/[^a-fA-F0-9]/g, '');
			}
			this.deviceInfo.deviceMac = event.target.value;
		} else {
			return;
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
	findMapNameById(id: number) {
		let layer = this.layerTreeData[0];
		if (layer['data']['lMap']['id'] === id) {
			return layer['data']['lMap']['name']
		} else {
			let map = layer.children.find(item => item['data']['lMap']['id'] === id)
			return map ? map['data']['lMap']['name'] : '总图'
		}
	}
	// 修正Y坐标
	correctRegionY(coordinates: any) {
		if (Object.prototype.toString.call(coordinates) === '[object Array]') {
			coordinates[1] = this.extent[3] - coordinates[1];
			return coordinates;
		}
		return [];
	}
	
}
