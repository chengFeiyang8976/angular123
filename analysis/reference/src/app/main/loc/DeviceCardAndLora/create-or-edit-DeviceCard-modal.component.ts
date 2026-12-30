import { Component, ViewChild, Injector, Output, EventEmitter,ElementRef,OnInit } from '@angular/core';
import { ModalDirective } from 'ngx-bootstrap/modal';
import { finalize } from 'rxjs/operators';
import {OrganizationUnitServiceProxy, CreateOrEditDeviceCardDto, DeviceCardServiceProxy, DeviceGroupServiceProxy, DeviceLoraServiceProxy,ListResultDtoOfMarkerOrganizationUnitViewDto } from '@shared/service-proxies/service-proxies';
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
import { DeviceCardAndLoraOrganizationUnitLookupTableModalComponent } from './DeviceCardAndLora-organizationUnit-lookup-table-modal.component';




@Component({
	selector: 'createOrEditDeviceCardModal',
	templateUrl: './create-or-edit-DeviceCard-modal.component.html',
	styleUrls: ['./create-or-edit-DeviceCard-modal.component.less']
})
export class CreateOrEditDeviceCardManageModalComponent extends AppComponentBase implements OnInit {
	@ViewChild('alarmRegionMapDiv', { static: false })
	alarmRegionMap: ElementRef;
	@ViewChild('createOrEditModal', { static: true })
	modal: ModalDirective;	
	@ViewChild('locAlarmLMapLookupTableModal', { static: true })
	locAlarmLMapLookupTableModal: LocAlarmLMapLookupTableModalComponent;
	@ViewChild('bottomTabs', { static: false })
	staticTabs: TabsetComponent;

	@Output() modalSave: EventEmitter<any> = new EventEmitter<any>();

	@ViewChild('locationMarkerOrganizationUnitLookupTableModal', { static: true })
	locationMarkerOrganizationUnitLookupTableModal: DeviceCardAndLoraOrganizationUnitLookupTableModalComponent;

	active = false;
	saving = false;	

	
	loadingMap: string = '/assets/images/loading.png';
	MAX_INTERACTION: number = 10;
	layerTreeData: TreeNode[];

	
	//设备列表
	deviceCardInfo: CreateOrEditDeviceCardDto = new CreateOrEditDeviceCardDto();
	//所属组织名称	
	organizationUnitDisplayName = '';	
	//所属Lora基站SN
	loraSN='';
	//Lora基站列表
	public DeviceLoraList =[]; 
	constructor(
		injector: Injector,
		private _deviceCardService: DeviceCardServiceProxy,
		private _organizationUnitService: OrganizationUnitServiceProxy,
		private _deviceGroupService: DeviceGroupServiceProxy,
		private _deviceLoraService: DeviceLoraServiceProxy		
		) {
		super(injector);		
	}
	ngOnInit(){
		
	}
	onShown() {
		
	}
	

	show(deviceId?: number, organizationUnitDisplayName?: string): void {	
		let that=this;		
		let _this = this;
		let self=this;
		this._deviceLoraService.getAll('',0,10000).subscribe((result) => {
			 console.log(result.items);
			 let items = result.items;
			 if(items.length>0)
			 {			
				self.DeviceLoraList=[];				
				 for(let i = 0;i<items.length;i++){
					 let item =  items[i];
					 self.DeviceLoraList.push({
						 id:item.id,
						 label:item.loraNum+'('+item.loraSN+')'
					 });
				 }			
			 }    
		});		
		if (!deviceId) {
			this.deviceCardInfo = new CreateOrEditDeviceCardDto();
			this.deviceCardInfo.id = deviceId;			
			this.deviceCardInfo.cardSN = '';	
			this.deviceCardInfo.cardName='';
			this.deviceCardInfo.loraId=-1;
			this.deviceCardInfo.organizationUnitId=-1;	
			this.organizationUnitDisplayName = '';
			this.loraSN='';		
			this.active = true;			
			this.modal.show();
		} else {			
			this._deviceCardService.getDeviceCardForView(deviceId).subscribe((result) => {
				console.log(result);
				this.deviceCardInfo = result.deviceCardDto;	
				this.organizationUnitDisplayName = organizationUnitDisplayName;				
				this.active = true;
				this.modal.show();
			});
		}		
	}
	
	
	save(): void {		
		if (!this.deviceCardInfo.cardName || this.deviceCardInfo.cardName.trim() === '') {			
			this.pMessage.add({ severity: 'warn', key: 'tc', summary: '请输入测距卡名称！' });
			return;
		}
		if (!this.deviceCardInfo.cardSN) {			
			this.pMessage.add({ severity: 'warn', key: 'tc', summary: '请输入测距卡SN！' });
			return;
		}	
		if (this.deviceCardInfo.loraId === -1) {
			this.pMessage.add({ severity: 'warn', key: 'tc', summary: '请选择所属Lora基站' });
			return;
		}
		if (this.deviceCardInfo.organizationUnitId === -1) {
			this.pMessage.add({ severity: 'warn', key: 'tc', summary: '请选择所属车间' });
			return;
		}
		if (true) {
			this.saving = true;			
			let num = '';
			let sLen = 12 - this.deviceCardInfo.cardSN.length;
			for (let i = 0; i < sLen; i++) {
				num += '0';
			}
			let self = this;
			this.deviceCardInfo.cardSN = num + this.deviceCardInfo.cardSN;		
			console.log(self.deviceCardInfo);
			this._deviceCardService
				.createOrEdit(self.deviceCardInfo)
				.pipe(
					finalize(() => {
						self.saving = false;
					})
				)
				.subscribe(() => {
					self.pMessage.add({ severity: 'success', key: 'tc', summary: '保存成功' });
					self.close();
					self.modalSave.emit(null);
					//abp.event.trigger('abp.origin.update', true);					
				});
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

		
	}
	openSelectOrganizationUnitModal() {
			this.locationMarkerOrganizationUnitLookupTableModal.id = this.deviceCardInfo.organizationUnitId;
			this.locationMarkerOrganizationUnitLookupTableModal.displayName = this.organizationUnitDisplayName;
			this.locationMarkerOrganizationUnitLookupTableModal.show();
		}
	
		setOrganizationUnitIdNull() {
			this.deviceCardInfo.organizationUnitId = null;
			this.organizationUnitDisplayName = '';
		}
	
		getNewOrganizationUnitId() {
			this.deviceCardInfo.organizationUnitId = this.locationMarkerOrganizationUnitLookupTableModal.id;
			this.organizationUnitDisplayName = this.locationMarkerOrganizationUnitLookupTableModal.displayName;
		}
	
		private getTreeDataFromServer(): void {
			this._organizationUnitService.getOrganizationUnitsWithMarkers().subscribe((result: ListResultDtoOfMarkerOrganizationUnitViewDto) => {
				// 将组织机构存储到缓存中
				window.localStorage.setItem('markerTreeData', JSON.stringify(result.items));
			});
	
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
			this.deviceCardInfo.cardSN = event.target.value;
		} else {
			return;
		}
	}
}
