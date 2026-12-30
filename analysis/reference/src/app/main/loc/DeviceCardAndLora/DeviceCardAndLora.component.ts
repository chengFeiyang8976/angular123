import {
    Component,
    Injector,
    ViewEncapsulation,
    ViewChild,
    AfterViewInit,
    OnDestroy,
} from '@angular/core';
import {   
    OrganizationUnitServiceProxy,
   DeviceCardServiceProxy,
   DeviceGroupServiceProxy,
   DeviceLoraServiceProxy,
   DeviceCardDto,
   DeviceGroupDto,
   DeviceLoraDto,
   SendMesDto
} from '@shared/service-proxies/service-proxies';
import { AppComponentBase } from '@shared/common/app-component-base';
import { CreateOrEditDeviceCardManageModalComponent } from './create-or-edit-DeviceCard-modal.component';
import { CreateOrEditDeviceLoraManageModalComponent } from './create-or-edit--DeviceLora-modal.component';
import{CreateOrEditDeviceGroupManageModalComponent} from './create-or-edit-DeviceGroup-modal.component';
import { appModuleAnimation } from '@shared/animations/routerTransition';
import { Table } from 'primeng/components/table/table';
import { Paginator } from 'primeng/components/paginator/paginator';
import { LazyLoadEvent } from 'primeng/components/common/lazyloadevent';
import { FileDownloadService } from '@shared/utils/file-download.service';
import * as moment from 'moment';
import { HttpClient } from '@angular/common/http';
import { AppConsts } from '@shared/AppConsts';
import { finalize } from 'rxjs/operators';
import { FileUpload } from 'primeng/fileupload';
import { SelectItem } from 'primeng/api';
import { AppSessionService } from '@shared/common/session/app-session.service';
import { OriganizationPersonComponent } from '../light-equipment/origanization-person/origanization-person.component';



@Component({
    templateUrl: './DeviceCardAndLora.component.html',
    styleUrls: ['./DeviceCardAndLora.component.less'],
    encapsulation: ViewEncapsulation.None,
    animations: [appModuleAnimation()],
})
export class DeviceCardAndLoraComponent
    extends AppComponentBase
    implements AfterViewInit, OnDestroy {
    @ViewChild('createOrEditDeviceCardModal', { static: true })
    createOrEditDeviceCardModal: CreateOrEditDeviceCardManageModalComponent;
    @ViewChild('createOrEditDeviceLoraManageModal', { static: true })
    createOrEditDeviceLoraManageModal: CreateOrEditDeviceLoraManageModalComponent;
    @ViewChild('createOrEditDeviceGroupManageModal', { static: true })
    createOrEditDeviceGroupManageModal: CreateOrEditDeviceGroupManageModalComponent;
    @ViewChild('dataTable', { static: true })
    dataTable: Table;
    @ViewChild('paginator', { static: true })
    paginator: Paginator;
    @ViewChild('ExcelFileUpload', { static: true }) ExcelFileUpload: FileUpload;
    @ViewChild('reportOriganzationModel', { static: false})
    reportOriganzationModel: OriganizationPersonComponent;
  
   

       skipCount = 0;
    maxResultCount = 20;
     
    uploadUrl: string;
    isLoading = true;
    isImport = false;
    isSearchList: boolean;
   
   
    //所有设备
    devices: SelectItem[] = [];
    loginVisible: boolean;
    PermissionView=false;//只查看权限    
   
    visiblePwd: boolean;
    department: string;
    currentTabIdx = 0;
    recordsHis: any[] = [];
    recordsHisTotal = 0;
  
    DeviceMacFilter = '';
   
    constructor(
        injector: Injector,       
        private _httpClient: HttpClient,
        private _fileDownloadService: FileDownloadService,
        private _organizationUnitService: OrganizationUnitServiceProxy,        
        private _sessionService: AppSessionService,     
        private _deviceCardService:DeviceCardServiceProxy,
        private _deviceGroupService:DeviceGroupServiceProxy,
        private _deviceLoraService:DeviceLoraServiceProxy,
    ) {
        super(injector);                
    }
   //初始化加载
    ngOnInit() {       
        console.log("PermissionView:"+AppConsts.PermissionView);
        if(AppConsts.PermissionView==undefined)
        {
            AppConsts.PermissionView=false;
        }
        if(AppConsts.PermissionView==true)
        {
            this.PermissionView=true;          
        } 
        else
        {
            this.PermissionView=false;           
        }   
        this.getDeviceCardListBySelect();     
        let self = this;
        self.maxResultCount = self.getTableViewMaxCount();
        if(self.maxResultCount<15)
        {
            self.maxResultCount=20;           
        }       
        if (self.currentTabIdx === 0) {          
            self.getDeviceCardList();
        }else if(self.currentTabIdx === 1){
            self.getDeviceLoraList();
        }else if(self.currentTabIdx === 2){
            self.getDeviceGroupList();
        }           
    }
    ngAfterViewInit(): void {
        let self = this;        
    }   
    tabSelect(index: number) {      
        this.currentTabIdx = index;
        this.skipCount = 0;
        this.primengTableHelper.totalRecordsCount = 0;
        this.primengTableHelper.records = null;
        this.reset();     
       // this.reloadPage(); 
    }    
    
    ngOnDestroy() {
     
    }    
    getDeviceCardList(event?: LazyLoadEvent) {       
        this._deviceCardService
            .getAll(              
                this.DeviceMacFilter,
                '',
                this.skipCount,
                this.maxResultCount
            )
            .subscribe((result) => {
                console.log(result);
                this.primengTableHelper.totalRecordsCount = result.totalCount;
                this.primengTableHelper.records = result.items;
                this.isSearchList = false;               
                this.spinner.hide();
            });
    }
    getDeviceLoraList(event?: LazyLoadEvent) {       
        this._deviceLoraService
            .getAll(                
                '',
                this.skipCount,
                this.maxResultCount
            )
            .subscribe((result) => {
                console.log(result);
                this.primengTableHelper.totalRecordsCount = result.totalCount;
                this.primengTableHelper.records = result.items;
                this.isSearchList = false;               
                this.spinner.hide();
            });
    }
    getDeviceGroupList(event?: LazyLoadEvent) {       
        this._deviceGroupService
            .getAll(                
                'id',
                this.skipCount,
                this.maxResultCount
            )
            .subscribe((result) => {
                console.log(result);
                this.primengTableHelper.totalRecordsCount = result.totalCount;
                this.primengTableHelper.records = result.items;
                this.isSearchList = false;               
                this.spinner.hide();
            });
    }
    reloadPage(): void {
        this.spinner.show();
        this.maxResultCount = this.getTableViewMaxCount();
        if(this.maxResultCount<15)
        {
            this.maxResultCount=20;           
        }
        if (this.currentTabIdx === 0) {          
            this.getDeviceCardList(null);
        }else if(this.currentTabIdx === 1){
            this.getDeviceLoraList(null);
        }else if(this.currentTabIdx === 2){
            this.getDeviceGroupList(null);
        }         
    }
    //新增设备
    createDeviceCard(): void {
         this.createOrEditDeviceCardModal.show();
    }
    //新增设备
    createDeviceLora(): void {
        this.createOrEditDeviceLoraManageModal.show();
   }
    //新增设备
    createDeviceGroup(): void {
        this.createOrEditDeviceGroupManageModal.show();
   }
    // 导入前判断是否已经导入过组织架构，否则提示阻止
    importDevice(data: { files: File }): void {
        const formData: FormData = new FormData();
        const file = data.files[0];
        formData.append('file', file, file.name);
        this.isImport = true;
        let that=this;
        this._httpClient
            .post<any>(this.uploadUrl, formData)
            .pipe(finalize(() => console.log(this.ExcelFileUpload)))
            .subscribe((response) => {
                if (response.success) {
                    this.pMessage.add({
                        severity: 'success',
                        key: 'tc',
                        summary: response.result.returnValue,
                    });
                    abp.event.trigger('abp.origin.update', true);
                    this.reloadPage();
                } else if (response.error != null) {
                    this.pMessage.add({
                        severity: 'error',
                        key: 'tc',
                        summary: '导入失败',
                        detail: response.error.message,
                    });
                }
                this.isImport = false;
            });
    }
    deleteDeviceCard(deviceCardDto: DeviceCardDto): void {   
			let name = deviceCardDto['cardName'];
			this.message.confirm('确定要删除-' + name + '吗？', (isConfirmed) => {
			    if (isConfirmed) {
			        this._deviceCardService
									.delete(deviceCardDto.id)
									.subscribe(() => {
											this.reloadPage();
											this.notify.success(this.l('SuccessfullyDeleted'));											
									});
					}
			});
    }
    RemoveDeviceCard(deviceCardDto: DeviceCardDto): void {   
        let name = deviceCardDto['cardName'];
        this.message.confirm('确定要解除-' + name + '的绑定吗？', (isConfirmed) => {
            if (isConfirmed) {
                var dto=new SendMesDto();
                dto.cardSN1=deviceCardDto.cardSN;
                dto.cardSN2=deviceCardDto.cardSN;
                this._deviceGroupService.sendMes(dto)                                
                                .subscribe(() => {                                      
                                        this.notify.success('解除绑定成功！');											
                                });
                }
        });
}
    deleteDeviceLora(deviceLoraDto: DeviceLoraDto): void {       
			let name = deviceLoraDto['loraSN'];
			this.message.confirm('确定要删除-' + name + '吗？', (isConfirmed) => {
			    if (isConfirmed) {
                    this._deviceLoraService
                    .delete(deviceLoraDto.id)
                    .subscribe(() => {
                            this.reloadPage();
                            this.notify.success(this.l('SuccessfullyDeleted'));											
                    });
                }
			});
    }    
    deleteDeviceGroup(deviceGroupDto: DeviceGroupDto): void {       
        let name = deviceGroupDto['groupName'];
        this.message.confirm('确定要删除-' + name + '吗？', (isConfirmed) => {
            if (isConfirmed) {
                this._deviceGroupService
                .delete(deviceGroupDto.id)
                .subscribe(() => {
                        this.reloadPage();
                        this.notify.success(this.l('SuccessfullyDeleted'));											
                });
            }
        });
}    
    // 分页触发
    paginate(event) {
        const { page } = event;
        this.skipCount = page;       
        if (this.currentTabIdx === 0) {          
            this.getDeviceCardList();
        }else if(this.currentTabIdx === 1){
            this.getDeviceLoraList();
        }else if(this.currentTabIdx === 2){
            this.getDeviceGroupList();
        }  
    }
    // 筛选标签
    onSelectMarker(event: any): void {
        const { value } = event;
        console.log(value);
        if (value) {
            this.DeviceMacFilter = value['macaddr'];
        } else {
            this.DeviceMacFilter = '';
        }
        this.skipCount = 0;
        this.isSearchList = true;
        if (this.currentTabIdx === 0) {          
            this.getDeviceCardList();
        }else if(this.currentTabIdx === 1){
            this.getDeviceLoraList();
        }else if(this.currentTabIdx === 2){
            this.getDeviceGroupList();
        }  
    }
   
    
   
    
    reset() {   
        if (this.currentTabIdx === 0) {
            this.DeviceMacFilter = '';           
        } 
        this.reloadPage();
    }

    private getDeviceCardListBySelect(): void {  
        this._deviceCardService
            .getAll(                
                '',            
                '',
                0,
                10000
            )
            .subscribe((result) => {
                result.items.forEach((item) => {
                    this.devices = [
                        ...this.devices,
                        {
                            label:
                                item.deviceCardDto.cardName +
                                '(' +
                                item.deviceCardDto.cardSN +
                                ')',
                            value: {
                                id: item.deviceCardDto.id,
                                macaddr: item.deviceCardDto.cardSN,
                                labelName: item.deviceCardDto.cardName,
                            },
                        },
                    ];
                });
            });
    }
}
