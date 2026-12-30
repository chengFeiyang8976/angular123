import { Component, ViewChild, Injector, Output, EventEmitter,ElementRef,OnInit } from '@angular/core';
import { ModalDirective } from 'ngx-bootstrap/modal';
import { finalize } from 'rxjs/operators';
import {CreateOrEditBindFireDeviceDto,BindFireDeviceServiceProxy } from '@shared/service-proxies/service-proxies';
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
	selector: 'createOrEditDeviceFireModal',
	templateUrl: './create-or-edit-DeviceFire-modal.component.html',
	styleUrls: ['./create-or-edit-DeviceFire-modal.component.less']
})
export class CreateOrEditDeviceFireManageModalComponent extends AppComponentBase implements OnInit {
	@ViewChild('alarmRegionMapDiv', { static: false })
	alarmRegionMap: ElementRef;
	@ViewChild('createOrEditModal', { static: true })
	modal: ModalDirective;		
	@ViewChild('bottomTabs', { static: false })
	staticTabs: TabsetComponent;

	@Output() modalSave: EventEmitter<any> = new EventEmitter<any>();

	

	active = false;
	saving = false;	

	
	loadingMap: string = '/assets/images/loading.png';
	MAX_INTERACTION: number = 10;
	layerTreeData: TreeNode[];

	
	//设备列表
	deviceFireInfo: CreateOrEditBindFireDeviceDto = new CreateOrEditBindFireDeviceDto();
	
	constructor(
		injector: Injector,		
		private _bindFireDeviceService: BindFireDeviceServiceProxy		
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
		if (!deviceId) {
			this.deviceFireInfo = new CreateOrEditBindFireDeviceDto();
			this.deviceFireInfo.id = deviceId;			
			this.deviceFireInfo.alarmContent = '灭火器缺失,请检查灭火器';	
			this.deviceFireInfo.deviceName='';	
			this.deviceFireInfo.imei='';			
			this.active = true;			
			this.modal.show();
		} else {			
			this._bindFireDeviceService.getFireDeviceForView(deviceId).subscribe((result) => {
				console.log(result);
				this.deviceFireInfo = result;	
				this.active = true;
				this.modal.show();
			});
		}		
	}
	
	
	save(): void {		
		if (!this.deviceFireInfo.deviceName || this.deviceFireInfo.deviceName.trim() === '') {			
			this.pMessage.add({ severity: 'warn', key: 'tc', summary: '请输入灭火器名称！' });
			return;
		}
		if (!this.deviceFireInfo.alarmContent || this.deviceFireInfo.alarmContent.trim() === '') {			
			this.pMessage.add({ severity: 'warn', key: 'tc', summary: '请输入报警播放内容！' });
			return;
		}
		if (!this.deviceFireInfo.imei || this.deviceFireInfo.imei.trim() === '') {			
			this.pMessage.add({ severity: 'warn', key: 'tc', summary: '请输入设备唯一识别码！' });
			return;
		}
		if (true) {
			this.saving = true;	
			let self = this;
			console.log(self.deviceFireInfo);
			this._bindFireDeviceService
				.createOrEdit(self.deviceFireInfo)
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
