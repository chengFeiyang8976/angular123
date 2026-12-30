import { Component, ViewChild, Injector, Output, EventEmitter } from '@angular/core';
import { ModalDirective } from 'ngx-bootstrap/modal';
import { finalize } from 'rxjs/operators';
import { 
	WorkOrderOnlineEditServiceProxy,
	CreateOrEditWorkOrderOnlineEditDto	
	} from '@shared/service-proxies/service-proxies';
import { AppComponentBase } from '@shared/common/app-component-base';
import * as moment from 'moment';
import { AppConsts } from '@shared/AppConsts';
import { HttpResponse } from '@angular/common/http';

@Component({
	selector: 'createOrEditDeviceOnlineEditWorkOrderModal',
	templateUrl: './create-or-edit-DeviceOnlineEditWorkOrder-modal.component.html',
	styleUrls: ['./create-or-edit-DeviceOnlineEditWorkOrder-modal.component.less']
})
export class CreateOrEditDeviceOnlineEditWorkOrderModalComponent extends AppComponentBase {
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
	
	//分组列表
	public DeviceGroupList =[]; 
	// 标签照片
	uploadUrl: string = '';
	// 标签文件
	uploadExcelUrl: string = '';
 	mapTitle = '工单图片';
	rows: CreateOrEditWorkOrderOnlineEditDto[] = [];
	g_orderGuid: string = '';

	// keys: (keyof CreateOrEditWorkOrderOnlineEditDto)[] = [
	// 'homeWorkNum','homeWorkPartment','homeWorkLocation','homeWorkProject',
	// 'homeWorkType','riskFactors','riskDescription','firePreventionMeasures',
	// 'emergencyMeasure','riskAssessment_L','riskAssessment_E','riskAssessment_C',
	// 'riskAssessment_D','riskLevel','noteDate'
	// ];
	
	keys: (keyof CreateOrEditWorkOrderOnlineEditDto)[] = [
	'homeWorkNum','homeWorkPartment','homeWorkProject','cardNum',
	'deviceNum','workFirePeople','lookFirePeople','cooperatingPeople',
	'homeWorkProjectCurrentState'
	];


	constructor(
		injector: Injector,
		private _WorkOrderOnlineEditService: WorkOrderOnlineEditServiceProxy,			
		) {
		super(injector);		
	}

	show(orderGuid?: string): void {	
		let self=this;
			this.rows = [];		
		//初始化设备列表		
		if (!orderGuid) {				
			this.g_orderGuid=orderGuid;
			this.active = true;			
			this.modal.show();
		} else {
			this._WorkOrderOnlineEditService.getWorkOrderForView(orderGuid).subscribe((result) => {
				this.g_orderGuid=result.orderGuid;
				result.workOrderInfoDtos.forEach(item=>{
					self.rows.push({
						homeWorkNum: item.homeWorkNum,
						homeWorkPartment: item.homeWorkPartment,						
						homeWorkProject: item.homeWorkProject,
						cardNum: item.cardNum,
						deviceNum: item.deviceNum,
						workFirePeople: item.workFirePeople,
						lookFirePeople: item.lookFirePeople,
						cooperatingPeople: item.cooperatingPeople,
						homeWorkProjectCurrentState: item.homeWorkProjectCurrentState,						
					} as CreateOrEditWorkOrderOnlineEditDto);
				});
				console.log(self.rows);
				this.active = true;
				this.modal.show();
			});
		}
	}	
	addRow() {
		this.rows.push({
			homeWorkNum: undefined,
			homeWorkPartment: undefined,			
			homeWorkProject: undefined,
			cardNum: undefined,
			deviceNum: undefined,
			workFirePeople: undefined,
			lookFirePeople: undefined,
			cooperatingPeople: undefined,
			homeWorkProjectCurrentState: undefined,					
		} as CreateOrEditWorkOrderOnlineEditDto);
	}

	removeRow(index: number) {
		this.rows.splice(index, 1);
	}
	save(): void {
		let self=this;	
		self.rows.forEach(item=>{
			item.guidInfo=self.g_orderGuid;
		})		
		this._WorkOrderOnlineEditService
		.createOrEdit(self.rows)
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
		this.modal.hide();
	}	
	
	
}
