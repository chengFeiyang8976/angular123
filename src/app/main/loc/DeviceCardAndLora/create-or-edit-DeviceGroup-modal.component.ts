import { Component, ViewChild, Injector, Output, EventEmitter,ElementRef,OnInit } from '@angular/core';
import { ModalDirective } from 'ngx-bootstrap/modal';
import { finalize } from 'rxjs/operators';
import {OrganizationUnitServiceProxy, CreateOrEditDeviceCardDto, DeviceCardServiceProxy, DeviceGroupServiceProxy, DeviceLoraServiceProxy,ListResultDtoOfMarkerOrganizationUnitViewDto,CreateOrEditDeviceGroupDto } from '@shared/service-proxies/service-proxies';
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
	selector: 'createOrEditDeviceGroupManageModal',
	templateUrl: './create-or-edit-DeviceGroup-modal.component.html',
	styleUrls: ['./create-or-edit-DeviceGroup-modal.component.less']
})
export class CreateOrEditDeviceGroupManageModalComponent extends AppComponentBase implements OnInit {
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

	
	loadingMap: string = '/assets/images/loading.png';
	MAX_INTERACTION: number = 10;
	layerTreeData: TreeNode[];

	
	//设备列表
	deviceGroupInfo: CreateOrEditDeviceGroupDto = new CreateOrEditDeviceGroupDto();
	//Lora基站列表
	public DeviceCardList =[]; 
	constructor(
		injector: Injector,
		private _deviceCardService: DeviceCardServiceProxy,	
		private _deviceGroupService: DeviceGroupServiceProxy		
		) {
		super(injector);		
	}
	ngOnInit(){
		
	}
	onShown() {
		
	}
	

	show(deviceId?: number): void {	
		let that=this;		
		let _this = this;
		let self=this;
		this._deviceCardService.getAll('','',0,10000).subscribe((result) => {
			 console.log(result.items);
			 let items = result.items;
			 if(items.length>0)
			 {			
				self.DeviceCardList=[];				
				 for(let i = 0;i<items.length;i++){
					 let item =  items[i];
					 self.DeviceCardList.push({
						 id:item.deviceCardDto.id,
						 label:item.deviceCardDto.cardName+'('+item.deviceCardDto.cardSN+')'
					 });
				 }			
			 }    
		});		
		if (!deviceId) {
			this.deviceGroupInfo = new CreateOrEditDeviceGroupDto();
			this.deviceGroupInfo.id = deviceId;			
			this.deviceGroupInfo.cardId1 = -1;	
			this.deviceGroupInfo.cardId2=-1;
			this.deviceGroupInfo.overDistance=0;
			this.deviceGroupInfo.intervalNum=0;
			this.deviceGroupInfo.groupName='';				
			this.active = true;			
			this.modal.show();
		} else {			
			this._deviceGroupService.getDeviceGroupForView(deviceId).subscribe((result) => {
				console.log(result);
				this.deviceGroupInfo = result;								
				this.active = true;
				this.modal.show();
			});
		}		
	}
	
	
	save(): void {		
		if (!this.deviceGroupInfo.groupName || this.deviceGroupInfo.groupName.trim() === '') {			
			this.pMessage.add({ severity: 'warn', key: 'tc', summary: '请输入分组名称！' });
			return;
		}
		if (this.deviceGroupInfo.cardId1=== -1) {			
			this.pMessage.add({ severity: 'warn', key: 'tc', summary: '请选择配对卡！' });
			return;
		}	
		if (this.deviceGroupInfo.cardId2 === -1) {
			this.pMessage.add({ severity: 'warn', key: 'tc', summary: '请选择配对卡！' });
			return;
		}
		if (this.deviceGroupInfo.cardId2 === this.deviceGroupInfo.cardId1) {
			this.pMessage.add({ severity: 'warn', key: 'tc', summary: '配对卡卡号相同，请重新选择！' });
			return;
		}
		if (!this.deviceGroupInfo.overDistance) {
			this.pMessage.add({ severity: 'warn', key: 'tc', summary: '请输入超限距离！' });
			return;
		}
		if (!this.deviceGroupInfo.intervalNum) {
			this.pMessage.add({ severity: 'warn', key: 'tc', summary: '请输入时隙号！' });
			return;
		}
		if (true) {
			this.saving = true;	
			let self = this;
			console.log(self.deviceGroupInfo);
			this._deviceGroupService
				.createOrEdit(self.deviceGroupInfo)
				.pipe(
					finalize(() => {
						self.saving = false;
					})
				)
				.subscribe(() => {
					self.pMessage.add({ severity: 'success', key: 'tc', summary: '保存成功' });
					self.close();
					self.modalSave.emit(null);
				});
		}		
		
	}
	
	

	close(): void {
		this.active = false;		
		this.modal.hide();
	}	
}
