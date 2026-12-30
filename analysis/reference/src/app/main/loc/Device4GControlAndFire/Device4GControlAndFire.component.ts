import {
    Component,
    Injector,
    ViewEncapsulation,
    ViewChild,
    AfterViewInit,
    OnDestroy,
} from '@angular/core';
import {   
    Device4GControlBindServiceProxy,
    BindFireDeviceServiceProxy,
    BindFireDeviceDto,
    BindBeaconSNDto
} from '@shared/service-proxies/service-proxies';
import { AppComponentBase } from '@shared/common/app-component-base';
import { CreateOrEditDevice4GControlManageModalComponent } from './create-or-edit-Device4GControl-modal.component';
import { CreateOrEditDeviceFireManageModalComponent } from './create-or-edit-DeviceFire-modal.component';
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
    templateUrl: './Device4GControlAndFire.component.html',
    styleUrls: ['./Device4GControlAndFire.component.less'],
    encapsulation: ViewEncapsulation.None,
    animations: [appModuleAnimation()],
})
export class Device4GControlAndFireComponent
    extends AppComponentBase
    implements AfterViewInit, OnDestroy {
    @ViewChild('createOrEditDevice4GControlManageModal', { static: true })
    createOrEditDevice4GControlManageModal: CreateOrEditDevice4GControlManageModalComponent;
    @ViewChild('createOrEditDeviceFireModal', { static: true })
    createOrEditDeviceFireModal: CreateOrEditDeviceFireManageModalComponent;  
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
        private _sessionService: AppSessionService,     
        private _device4GControlBindService:Device4GControlBindServiceProxy,       
        private _bindFireDeviceService:BindFireDeviceServiceProxy,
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
        let self = this;
        self.maxResultCount = self.getTableViewMaxCount();
        if(self.maxResultCount<15)
        {
            self.maxResultCount=20;           
        }       
        if (self.currentTabIdx === 0) {          
            self.get4GControlList();
        }else if(self.currentTabIdx === 1){
            self.getDeviceFireList();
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
        this.reloadPage(); 
    }    
    
    ngOnDestroy() {
     
    }    
    get4GControlList(event?: LazyLoadEvent) {  
        let self=this;     
        this._device4GControlBindService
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
    getDeviceFireList(event?: LazyLoadEvent) {       
        this._bindFireDeviceService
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
   
    reloadPage(): void {
        this.spinner.show();
        this.maxResultCount = this.getTableViewMaxCount();
        if(this.maxResultCount<15)
        {
            this.maxResultCount=20;           
        }
        if (this.currentTabIdx === 0) {          
            this.get4GControlList(null);
        }else if(this.currentTabIdx === 1){
            this.getDeviceFireList(null);
        }        
    }
    //新增设备
    create4GControl(): void {
         this.createOrEditDevice4GControlManageModal.show();
    }
    //新增设备
    createDeviceFire(): void {
        this.createOrEditDeviceFireModal.show();
   }    
    delete4GControl(bindBeaconSNDto: BindBeaconSNDto): void {   
			let name = bindBeaconSNDto['deviceName'];
			this.message.confirm('确定要删除-' + name + '吗？', (isConfirmed) => {
			    if (isConfirmed) {
			        this._device4GControlBindService
									.delete(bindBeaconSNDto.id)
									.subscribe(() => {
											this.reloadPage();
											this.notify.success(this.l('SuccessfullyDeleted'));											
									});
					}
			});
    }    
    deleteDeviceFire(bindFireDeviceDto: BindFireDeviceDto): void {       
			let name = bindFireDeviceDto['deviceName'];
			this.message.confirm('确定要删除-' + name + '吗？', (isConfirmed) => {
			    if (isConfirmed) {
                    this._bindFireDeviceService
                    .delete(bindFireDeviceDto.id)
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
            this.get4GControlList();
        }else if(this.currentTabIdx === 1){
            this.getDeviceFireList();
        }
    }  
    
   
}
