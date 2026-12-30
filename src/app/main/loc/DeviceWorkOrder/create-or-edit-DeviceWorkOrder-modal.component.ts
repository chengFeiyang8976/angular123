import { Component, ViewChild, Injector, Output, EventEmitter } from '@angular/core';
import { ModalDirective } from 'ngx-bootstrap/modal';
import { finalize } from 'rxjs/operators';
import { 
	WorkOrderServiceProxy,
	CreateOrEditWorkOrderDto,
	DeviceGroupServiceProxy,
	} from '@shared/service-proxies/service-proxies';
import { AppComponentBase } from '@shared/common/app-component-base';
import * as moment from 'moment';
import { AppConsts } from '@shared/AppConsts';
import { HttpResponse } from '@angular/common/http';

@Component({
	selector: 'createOrEditDeviceWorkOrderModal',
	templateUrl: './create-or-edit-DeviceWorkOrder-modal.component.html',
	styleUrls: ['./create-or-edit-DeviceWorkOrder-modal.component.less']
})
export class CreateOrEditDeviceWorkOrderModalComponent extends AppComponentBase {
	@ViewChild('createOrEditModal', { static: true })
	modal: ModalDirective;	

	@Output() modalSave: EventEmitter<any> = new EventEmitter<any>();

	active = false;
	saving = false;
	isLoading=false;
	isLoading1=false;
	displayMap: boolean;
	currentPhotoUrl: string = '';	
	currentExcelUrl: string = '';	

	workOrder: CreateOrEditWorkOrderDto = new CreateOrEditWorkOrderDto();
	//分组列表
	public DeviceGroupList =[]; 
	// 标签照片
	uploadUrl: string = '';
	// 标签文件
	uploadExcelUrl: string = '';
 	mapTitle = '工单图片';
	
	constructor(
		injector: Injector,
		private _workOrderService: WorkOrderServiceProxy,
		private _DeviceGroupService: DeviceGroupServiceProxy,	
		) {
		super(injector);
		this.uploadExcelUrl = AppConsts.remoteServiceBaseUrl + '/File/ImportDeviceWorkOrderFromInt';
		this.uploadUrl = AppConsts.remoteServiceBaseUrl + '/File/UploadFilesToPath';
	}

	show(locationMarkerId?: number): void {
		console.log(this.uploadUrl);
		let self=this;
		this._DeviceGroupService.getAll('',0,10000).subscribe((result) => {
			 console.log(result.items);
			 let items = result.items;
			 if(items.length>0)
			 {			
				self.DeviceGroupList=[];				
				 for(let i = 0;i<items.length;i++){
					 let item =  items[i];
					 self.DeviceGroupList.push({
						 id:item.groupName,
						 label:item.groupName
					 });
				 }			
			 }    
		});		
		//初始化设备列表		
		if (!locationMarkerId) {
			this.workOrder = new CreateOrEditWorkOrderDto();
			this.workOrder.id = locationMarkerId;
			this.workOrder.remake='';
			this.workOrder.uploadExcelPath = '';
			this.workOrder.uploadImagePath = '';
			this.workOrder.submitPeople = '';			
			this.active = true;			
			this.modal.show();
		} else {
			this._workOrderService.getWorkOrderForView(locationMarkerId).subscribe((result) => {
				this.workOrder.id = result.id;
				this.workOrder.remake=result.remake;
				this.workOrder.uploadExcelPath = result.uploadExcelPath;
				this.workOrder.uploadImagePath = result.uploadImagePath;
				this.workOrder.submitPeople = result.submitPeople;						
				this.currentPhotoUrl = AppConsts.remoteServiceBaseUrl + this.workOrder.uploadImagePath;
				this.currentExcelUrl= AppConsts.remoteServiceBaseUrl + this.workOrder.uploadExcelPath;
				this.active = true;
				this.modal.show();
			});
		}
	}	
	save(): void {		
		if (!this.workOrder.submitPeople || this.workOrder.submitPeople.trim() === '') {		
			this.pMessage.add({ severity: 'warn', key: 'tc', summary: '请输入名字！' });
			return;
		}
		if (!this.workOrder.uploadExcelPath || this.workOrder.uploadExcelPath.trim() === '') {		
			this.pMessage.add({ severity: 'warn', key: 'tc', summary: '请选择对应工单文件！' });
			return;
		}
		if (!this.workOrder.uploadImagePath || this.workOrder.uploadImagePath.trim() === '') {		
			this.pMessage.add({ severity: 'warn', key: 'tc', summary: '请选择对应工单图片！' });
			return;
		}
		if (!this.workOrder.remake || this.workOrder.remake.trim() === '') {		
			this.pMessage.add({ severity: 'warn', key: 'tc', summary: '请选择对应分组！' });
			return;
		}
		let self=this;			
		this._workOrderService
		.createOrEdit(self.workOrder)
		.pipe(
			finalize(() => {
				self.saving = false;
			})
		)
		.subscribe(() => {
			self.pMessage.add({ severity: 'success', key: 'tc', summary: '修改成功' });
			self.close();
			self.modalSave.emit(null);							
		});
	}

	

	close(): void {
		this.active = false;
		this.currentPhotoUrl = '';
		this.modal.hide();
	}	
	 onUpload1(event: any): void {
		 console.log(event);
        let res: HttpResponse<any> = event.originalEvent;
        console.log(res);
		if(res.body.result){
			let path = res.body.result[0].path;
			console.log(path); 
			this.workOrder.uploadExcelPath = path;
			this.uploadExcelUrl = AppConsts.remoteServiceBaseUrl + this.workOrder.uploadExcelPath; 
			console.log(this.uploadExcelUrl); 
			this.isLoading1 = false;
		}else{
			if(res.body.error){
				alert('数据格式有问题，请检查后重试！！');
					this.isLoading1 = false;
					this.uploadExcelUrl='';
					this.workOrder.uploadExcelPath='';
			}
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
		// if (fileSize > 100 * 1024) {
		// 	// console.log('图片必须是30kb以下');
		// 	this.pMessage.add({ severity: 'warn', key: 'tc', summary: '图片大小必须是30kb以下' });
		// 	return;
		// }
		let reader = new FileReader();
		let self = this;
		reader.onload = function (e: any) {
			// console.log(e)
			if (e) {
				let data = e.target.result;
				// console.log(data)
				let image = new Image();
				image.onload = function () {
					// console.log(isProcess)
					self.currentPhotoUrl = AppConsts.remoteServiceBaseUrl + path;
					 console.log(self.currentPhotoUrl)
					self.workOrder.uploadImagePath = path;
					self.isLoading=false;
				}
				image.src = String(data);
			}
		}
		reader.readAsDataURL(file);
	}
	onBeforeLoad(event: any): void {
        this.isLoading = true;        
    }
	onBeforeUpload(event): void {
		event.xhr.setRequestHeader('Authorization', 'Bearer ' + abp.auth.getToken());
	}
	 onError(event: any): void {
        // this.saving = false;
        this.isLoading = false;
        this.pMessage.add({severity: 'error', key: 'tc', summary: '图片上传失败！'});
    }
	onBeforeLoad1(event: any): void {
        this.isLoading1 = true;        
    }
	onBeforeUpload1(event): void {
		event.xhr.setRequestHeader('Authorization', 'Bearer ' + abp.auth.getToken());
	}
	 onError1(event: any): void {
        // this.saving = false;
        this.isLoading1 = false;
        this.pMessage.add({severity: 'error', key: 'tc', summary: '文件上传失败！'});
    }
	 viewMap(event: any) {
      this.displayMap = true;
    }
}
