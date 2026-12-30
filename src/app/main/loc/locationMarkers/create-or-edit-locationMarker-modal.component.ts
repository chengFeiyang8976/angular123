import { Component, ViewChild, Injector, Output, EventEmitter } from '@angular/core';
import { ModalDirective } from 'ngx-bootstrap/modal';
import { finalize } from 'rxjs/operators';
import { 
	LocationMarkersServiceProxy, 
	CreateOrEditLocationMarkerDto,
	OrganizationUnitServiceProxy,
	ListResultDtoOfMarkerOrganizationUnitViewDto,
	DeviceInHandInfoServiceProxy,
	DeviceInHandInfoDto
	} from '@shared/service-proxies/service-proxies';
import { AppComponentBase } from '@shared/common/app-component-base';
import * as moment from 'moment';
import { LocationMarkerOrganizationUnitLookupTableModalComponent } from './locationMarker-organizationUnit-lookup-table-modal.component';
import { AppConsts } from '@shared/AppConsts';
import { HttpResponse } from '@angular/common/http';
import { workTypeListInfo } from '../../../../assets/typeConfig';

@Component({
	selector: 'createOrEditLocationMarkerModal',
	templateUrl: './create-or-edit-locationMarker-modal.component.html',
	styleUrls: ['./create-or-edit-locationMarker-modal.component.less']
})
export class CreateOrEditLocationMarkerModalComponent extends AppComponentBase {
	@ViewChild('createOrEditModal', { static: true })
	modal: ModalDirective;
	@ViewChild('locationMarkerOrganizationUnitLookupTableModal', { static: true })
	locationMarkerOrganizationUnitLookupTableModal: LocationMarkerOrganizationUnitLookupTableModalComponent;

	@Output() modalSave: EventEmitter<any> = new EventEmitter<any>();

	active = false;
	saving = false;
	currentPhotoUrl: string = '';
	// 输入验证
	validate = {
		'tel': {
			'status': false,
			'label': '电话'
		}
	};

	locationMarker: CreateOrEditLocationMarkerDto = new CreateOrEditLocationMarkerDto();

	organizationUnitDisplayName = '';
	// 标签照片
	uploadUrl: string = '';
	// originTreeData = [];
	public aWorkType = workTypeListInfo;
	public DeviceInHandList =[]; 
	//默认颜色配置
	aColor=[
		{value:1,class:"r1"},
		{value:2,class:"r2"},
		// {value:3,class:"r3"},
		// {value:4,class:"r4"},
		// {value:5,class:"r5"}
	];
	shape=[
		{value:1,class:"./assets/images/R0.png"},
		{value:2,class:"./assets/images/car.png"},
		// {value:3,class:"./assets/images/box.png"},
		// {value:4,class:"./assets/images/gray.png"},
	];
	
	constructor(
		injector: Injector,
		private _locationMarkersServiceProxy: LocationMarkersServiceProxy,
		private _organizationUnitService: OrganizationUnitServiceProxy,
		private _DeviceInHandInfoServiceProxy:DeviceInHandInfoServiceProxy
		) {
		super(injector);
		this.uploadUrl = AppConsts.remoteServiceBaseUrl + '/File/UploadFilesToPath';
	}

	show(locationMarkerId?: number, organizationUnitDisplayName?: string): void {
		//初始化设备列表
		let self=this;
		this._DeviceInHandInfoServiceProxy.getAll('',0,10000).subscribe((result) => {
			 console.log(result.items);
			 let items = result.items;
			 if(items.length>0)
			 {			
				self.DeviceInHandList=[];				
				 for(let i = 0;i<items.length;i++){
					 let item =  items[i];
					 self.DeviceInHandList.push({
						 id:item.id,
						 label:item.deviceName+'('+item.deviceMac+')'
					 });
				 }			
			 }    
		});
		 //初始化工种信息
		 let workTypeList= abp.setting.get('AppConfig:WorkTypeSetting');
		 if(workTypeList.length>0)
		 {			
			 this.aWorkType=[];
			 let WorkTypeInfoList=workTypeList.split(",");
			 for(let i = 0;i<WorkTypeInfoList.length;i++){
				 let item =  WorkTypeInfoList[i];
				 this.aWorkType.push({
					 id:i,
					 label:item
				 });
			 }			
		 }     
		if (!locationMarkerId) {
			this.locationMarker = new CreateOrEditLocationMarkerDto();
			this.locationMarker.id = locationMarkerId;
			this.locationMarker.deviceInHandInfoId=-1;
			this.locationMarker.code = '1';
			this.locationMarker.sex = 0;
			this.locationMarker.eduTime = moment().startOf('day');
			this.locationMarker.jiaoDiTime = moment().startOf('day');
			this.organizationUnitDisplayName = '';
			this.locationMarker.identifyID = '';
			this.locationMarker.shapeSetting='1';
			this.locationMarker.colorSetting='1';
			this.active = true;
			// console.log(this.modal)
			this.modal.show();
		} else {
			this._locationMarkersServiceProxy.getLocationMarkerForEdit(locationMarkerId).subscribe((result) => {
				// console.log(result)
				this.locationMarker = result.locationMarker;
				this.organizationUnitDisplayName = organizationUnitDisplayName;
				this.currentPhotoUrl = AppConsts.remoteServiceBaseUrl + this.locationMarker.imgUrl;
				this.active = true;
				this.modal.show();
			});
		}
	}
	verfiValidate() {
		for (let key in this.validate) {
			if (this.validate[key]['status']) {
				this.pMessage.add({ severity: 'error', key: 'tc', summary: this.validate[key]['label'] + '格式错误' });
				return false;
			}
		}
		return true;
	}
	save(): void {
		if (!this.locationMarker.organizationUnitId || this.locationMarker.organizationUnitId < 1) {
			// abp.message.error('请选择部门！');
			this.pMessage.add({ severity: 'warn', key: 'tc', summary: '请选择部门！' });
			return;
		}
		if (!this.locationMarker.name || this.locationMarker.name.trim() === '') {
			// abp.message.error('请输入名字！');
			this.pMessage.add({ severity: 'warn', key: 'tc', summary: '请输入名字！' });
			return;
		}
		if (!this.locationMarker.identifyID) {
			// abp.message.error('请输入标签ID！');
			this.pMessage.add({ severity: 'warn', key: 'tc', summary: '请输入标签ID！' });
			return;
		}
		// if (this.locationMarker.deviceInHandInfoId==-1) {
		// 	// abp.message.error('请输入标签ID！');
		// 	this.pMessage.add({ severity: 'warn', key: 'tc', summary: '请选择手持设备！' });
		// 	return;
		// }
		// if (!this.locationMarker.imgUrl) {
		// 	this.pMessage.add({ severity: 'warn', key: 'tc', summary: '请上传照片！' });
		// 	return;
		// }
		if (this.verfiValidate()) {
			this.saving = true;
			let num = '';
			let sLen = 12 - this.locationMarker.identifyID.length;
			for (let i = 0; i < sLen; i++) {
				num += '0';
			}
			let self = this;
			this.locationMarker.identifyID = num + this.locationMarker.identifyID;
			// locationMarker.eduTime._d
			this.locationMarker.eduTime = moment(this.locationMarker.eduTime).set({
			    hour: 8,
			    minute: 0,
			    second: 0,
			});
			this.locationMarker.jiaoDiTime = moment(this.locationMarker.jiaoDiTime).set({
				hour: 8,
				minute: 0,
				second: 0,
		});
			this._locationMarkersServiceProxy
				.createOrEdit(self.locationMarker)
				.pipe(
					finalize(() => {
						self.saving = false;
					})
				)
				.subscribe(() => {
					self.pMessage.add({ severity: 'success', key: 'tc', summary: '修改成功' });
					self.close();
					self.modalSave.emit(null);
					abp.event.trigger('abp.origin.update', true);
					self.getTreeDataFromServer();
				});
		}
	}

	openSelectOrganizationUnitModal() {
		this.locationMarkerOrganizationUnitLookupTableModal.id = this.locationMarker.organizationUnitId;
		this.locationMarkerOrganizationUnitLookupTableModal.displayName = this.organizationUnitDisplayName;
		this.locationMarkerOrganizationUnitLookupTableModal.show();
	}

	setOrganizationUnitIdNull() {
		this.locationMarker.organizationUnitId = null;
		this.organizationUnitDisplayName = '';
	}

	getNewOrganizationUnitId() {
		this.locationMarker.organizationUnitId = this.locationMarkerOrganizationUnitLookupTableModal.id;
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
		this.currentPhotoUrl = '';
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
			this.locationMarker.identifyID = event.target.value;
		} else {
			return;
		}
	}
	// 验证电话格式
	verifiTel(event) {
		let mobile = event.target.value;
		let phone = /^(((13[0-9]{1})|(15[0-9]{1})|(18[0-9]{1})|(17[0-9]{1})|(16[0-9]{1})|(19[0-9]{1}))+\d{8})$/;
		if (mobile.length == 11) {
			//手机号码
			if (phone.test(mobile)) {
				this.validate.tel.status = false;
				return true;
			}
		} else {
			this.validate.tel.status = true;
		}
	}
	onUpload(event): void {
		let res: HttpResponse<any> = event.originalEvent;
		let path = res.body.result[0].path;
		// console.log(event)
		let fileTypes = ['/jpg', '/jpeg'];
		let file = event.files[0];
		let fileType = file.type, fileSize = file.size;
		if (fileType) {
			// console.log('图片类型不对');
			let isExit = true;
			for (let i = 0; i < fileTypes.length; i++) {
				if (fileType.includes(fileTypes[i])) {
					isExit = false;
				}
			}
			if (isExit) {
				this.pMessage.add({ severity: 'warn', key: 'tc', summary: '图片类型不对，必须为jpg格式' });
				return;
			}
		}
		if (fileSize > 30 * 1024) {
			// console.log('图片必须是30kb以下');
			this.pMessage.add({ severity: 'warn', key: 'tc', summary: '图片大小必须是30kb以下' });
			return;
		}
		let reader = new FileReader();
		let self = this;
		reader.onload = function (e: any) {
			// console.log(e)
			if (e) {
				let data = e.target.result;
				// console.log(data)
				let image = new Image();
				image.onload = function () {
					let width = image.width, height = image.height;
					if (width === 130 && height === 160) {
						// console.log(isProcess)
						self.currentPhotoUrl = AppConsts.remoteServiceBaseUrl + path;
						// console.log(this.currentPhotoUrl)
						self.locationMarker.imgUrl = path;
					} else {
						// console.log('图片宽高不对')
						self.pMessage.add({ severity: 'warn', key: 'tc', summary: '图片宽高必须为130*160!' });
						return;
					}
				}
				image.src = String(data);
			}
		}
		reader.readAsDataURL(file);
	}

	onBeforeUpload(event): void {
		event.xhr.setRequestHeader('Authorization', 'Bearer ' + abp.auth.getToken());
	}
}
