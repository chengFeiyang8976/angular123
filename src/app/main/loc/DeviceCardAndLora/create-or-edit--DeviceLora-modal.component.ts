import { Component, ViewChild, Injector, Output, EventEmitter,ElementRef,OnInit } from '@angular/core';
import { ModalDirective } from 'ngx-bootstrap/modal';
import { finalize } from 'rxjs/operators';
import { 
	 DeviceLoraServiceProxy,CreateOrEditDeviceLoraDto
	 } from '@shared/service-proxies/service-proxies';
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
	selector: 'createOrEditDeviceLoraManageModal',
	templateUrl: './create-or-edit-DeviceLora-modal.component.html',
	styleUrls: ['./create-or-edit-DeviceLora-modal.component.less']
})
export class CreateOrEditDeviceLoraManageModalComponent extends AppComponentBase implements OnInit {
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
	deviceLoraInfo: CreateOrEditDeviceLoraDto = new CreateOrEditDeviceLoraDto();	
	
	constructor(
		injector: Injector,
		private _deviceLoraService: DeviceLoraServiceProxy,	
			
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
		if (!deviceId) {
			this.deviceLoraInfo = new CreateOrEditDeviceLoraDto();
			this.deviceLoraInfo.id = deviceId;			
			this.deviceLoraInfo.loraSN = '';	
			this.deviceLoraInfo.loraNum=-1;
			this.deviceLoraInfo.loraIP = '';
			this.deviceLoraInfo.loraPort = -1;
			this.deviceLoraInfo.loraChannel = -1;					
			this.active = true;			
			this.modal.show();
		} else {			
			this._deviceLoraService.getDeviceCardForView(deviceId).subscribe((result) => {
				console.log(result);
				this.deviceLoraInfo = result;	
				this.active = true;
				this.modal.show();
			});
		}
		
	}
	
	
	save(): void {	
		if (!this.deviceLoraInfo.loraSN || this.deviceLoraInfo.loraSN.trim() === '') {			
			this.pMessage.add({ severity: 'warn', key: 'tc', summary: '请输入Lora基站SN！' });
			return;
		}
		if (!this.deviceLoraInfo.loraNum) {			
			this.pMessage.add({ severity: 'warn', key: 'tc', summary: '请输入Lora基站编号！' });
			return;
		}
		if (!this.deviceLoraInfo.loraIP || this.deviceLoraInfo.loraIP.trim() === '') {			
			this.pMessage.add({ severity: 'warn', key: 'tc', summary: '请输入Lora基站IP！' });
			return;
		}
		let pattern = /^(\d{1,3}\.){3}\d{1,3}$/;
		if (!pattern.test(this.deviceLoraInfo.loraIP)){
			this.pMessage.add({ severity: 'warn', key: 'tc', summary: 'IP地址输入不正确！' });
			return;
		}
		if (!this.deviceLoraInfo.loraPort) {			
			this.pMessage.add({ severity: 'warn', key: 'tc', summary: '请输入Lora基站端口！' });
			return;
		}
		pattern = /^[0-9]*$/;
		if (!pattern.test(this.deviceLoraInfo.loraPort.toString())){
			this.pMessage.add({ severity: 'warn', key: 'tc', summary: '端口输入不正确！' });
			return;
		}

		if (!this.deviceLoraInfo.loraChannel) {			
			this.pMessage.add({ severity: 'warn', key: 'tc', summary: '请输入Lora基站通道号！' });
			return;
		}
		if (true) {
			this.saving = true;			
			let num = '';
			let sLen = 4 - this.deviceLoraInfo.loraSN.length;
			for (let i = 0; i < sLen; i++) {
				num += '0';
			}
			let self = this;
			this.deviceLoraInfo.loraSN = num + this.deviceLoraInfo.loraSN;	
			this._deviceLoraService
				.createOrEdit(self.deviceLoraInfo)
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
	}

	

	close(): void {
		this.active = false;		
		this.modal.hide();
	}
	// 限制输入框【16进制】,最长12位
	setIdentify(event) {
		const pattern = /^[a-fA-F0-9]*$/;
		const MAX_LENGTH = 4;
		if (event.target.value.length <= MAX_LENGTH) {
			if (pattern.test(event.target.value)) {
				event.target.value = event.target.value.toUpperCase();
			} else {
				event.target.value = event.target.value.replace(/[^a-fA-F0-9]/g, '');
			}
			this.deviceLoraInfo.loraSN = event.target.value;
		} else {
			return;
		}
	}	
	
	
	
}
