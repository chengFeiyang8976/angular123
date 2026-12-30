import { Component, ViewChild, Injector, Output, EventEmitter,ElementRef,OnInit } from '@angular/core';
import { ModalDirective } from 'ngx-bootstrap/modal';
import { finalize } from 'rxjs/operators';
import { 
	Device4GControlBindServiceProxy,CreateOrEditDevice4GControlBindDto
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
	selector: 'createOrEditDevice4GControlManageModal',
	templateUrl: './create-or-edit-Device4GControl-modal.component.html',
	styleUrls: ['./create-or-edit-Device4GControl-modal.component.less']
})
export class CreateOrEditDevice4GControlManageModalComponent extends AppComponentBase implements OnInit {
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
	Device4GControl: CreateOrEditDevice4GControlBindDto = new CreateOrEditDevice4GControlBindDto();	
	
	constructor(
		injector: Injector,
		private _device4GControlBindService: Device4GControlBindServiceProxy,	
			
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
			this.Device4GControl = new CreateOrEditDevice4GControlBindDto();
			this.Device4GControl.id = deviceId;			
			this.Device4GControl.deviceName = '';	
			this.Device4GControl.beasonSN='';
			this.Device4GControl.imei = '';						
			this.active = true;			
			this.modal.show();
		} else {			
			this._device4GControlBindService.getBindBeaconSNForView(deviceId).subscribe((result) => {
				console.log(result);
				this.Device4GControl = result;	
				this.active = true;
				this.modal.show();
			});
		}
		
	}
	
	
	save(): void {	
		if (!this.Device4GControl.deviceName || this.Device4GControl.deviceName.trim() === '') {			
			this.pMessage.add({ severity: 'warn', key: 'tc', summary: '请输入电焊机名称！' });
			return;
		}
		if (!this.Device4GControl.beasonSN || this.Device4GControl.beasonSN.trim() === '') {			
			this.pMessage.add({ severity: 'warn', key: 'tc', summary: '请输入蓝牙信标SN！' });
			return;
		}
		if (!this.Device4GControl.imei || this.Device4GControl.imei.trim() === '') {			
			this.pMessage.add({ severity: 'warn', key: 'tc', summary: '请输入控制器唯一识别标识！' });
			return;
		}

		
		if (true) {
			this.saving = true;			
			let num = '';
			let sLen = 4 - this.Device4GControl.beasonSN.length;
			for (let i = 0; i < sLen; i++) {
				num += '0';
			}
			let self = this;
			this.Device4GControl.beasonSN = num + this.Device4GControl.beasonSN;	
			this._device4GControlBindService
				.createOrEdit(self.Device4GControl)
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
			this.Device4GControl.beasonSN = event.target.value;
		} else {
			return;
		}
	}	
	
	
	
}
