import {
    Component,
    Injector,
    ViewEncapsulation,
    ViewChild,
    AfterViewInit,
    OnDestroy,
} from '@angular/core';
import {
    WorkOrderServiceProxy,
    WorkOrderDto,
    WorkOrderOnlineEditServiceProxy,
    WorkOrderEditDto
} from '@shared/service-proxies/service-proxies';
import { AppComponentBase } from '@shared/common/app-component-base';
import { CreateOrEditDeviceWorkOrderModalComponent } from './create-or-edit-DeviceWorkOrder-modal.component';
import {CreateOrEditDeviceOnlineEditWorkOrderModalComponent} from './create-or-edit-DeviceOnlineEditWorkOrder-modal.component';
import { appModuleAnimation } from '@shared/animations/routerTransition';
import { Table } from 'primeng/components/table/table';
import { Paginator } from 'primeng/components/paginator/paginator';
import { LazyLoadEvent } from 'primeng/components/common/lazyloadevent';
import { FileDownloadService } from '@shared/utils/file-download.service';
import * as _ from 'lodash';
import * as moment from 'moment';
import { HttpClient } from '@angular/common/http';
import { AppConsts } from '@shared/AppConsts';
import { finalize } from 'rxjs/operators';
import { FileUpload } from 'primeng/primeng';
import { SelectItem } from 'primeng/api';
import { AppSessionService } from '@shared/common/session/app-session.service';


@Component({
    templateUrl: './DeviceWorkOrder.component.html',
    styleUrls: ['./DeviceWorkOrder.component.less'],
    encapsulation: ViewEncapsulation.None,
    animations: [appModuleAnimation()],
})
export class DeviceWorkOrderComponent
    extends AppComponentBase
    implements AfterViewInit, OnDestroy {
    @ViewChild('createOrEditDeviceWorkOrderModal', { static: true })
    createOrEditDeviceWorkOrderModal: CreateOrEditDeviceWorkOrderModalComponent;    
     @ViewChild('createOrEditDeviceOnlineEditWorkOrderModal', { static: true })
    createOrEditDeviceOnlineEditWorkOrderModal: CreateOrEditDeviceOnlineEditWorkOrderModalComponent;    
    @ViewChild('dataTable', { static: true })
    dataTable: Table;
    @ViewChild('paginator', { static: true })
    paginator: Paginator;
    @ViewChild('ExcelFileUpload', { static: true })
    IniFileUpload: FileUpload;     

    advancedFiltersAreShown = false;
    
    skipCount = 0;
    maxResultCount = 20;   
    uploadUrl: string;
    isLoading = true;
    isImport = false;
    isSearchList: boolean;
    uploadLink: string = AppConsts.remoteServiceBaseUrl + '/File/DownExcel';
    mapTitle = '首钢股份（  热轧  ）作业部动火作业项目火灾风险管控清单';
    displayMap = false;    
    mapTitle1 = '首钢股份（  热轧  ）作业部动火作业项目火灾风险管控清单';
    displayMap1 = false;    
    tableData =[];
    maxGenerateTimeFilter: moment.Moment = moment();      
    minGenerateTimeFilter: moment.Moment = moment();
    // 全选标签
    markerCondition = {
        checkedAccountAll: false,
        checked: []
    };      
   currentTabIdx = 0;   
   PermissionView=false;//只查看权限   
  

   

    constructor(
        injector: Injector,
        private _workOrderService: WorkOrderServiceProxy,
        private _httpClient: HttpClient,
        private _fileDownloadService: FileDownloadService,       
        private _sessionService: AppSessionService,
        private _WorkOrderOnlineEditService:WorkOrderOnlineEditServiceProxy
    ) {
        super(injector);
        this.uploadUrl =
           AppConsts.remoteServiceBaseUrl + '/File/ImportMarkerInfoFromInt';          
    } 
    
    






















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
            self.getWorkOrders();    
        }else if(self.currentTabIdx === 1){
            self.getDeviceWorkOrders();
        }          
         
    }
    ngAfterViewInit(): void {       
    }
    ngOnDestroy() {      
    }
    checkWorkOrder(workOrderDto:WorkOrderDto){
        console.log(workOrderDto);
        this.tableData=[];
        this.tableData=workOrderDto.workOrderInfoDtos;
        this.displayMap=true;
    }
   checkWorkOrder1(workOrderEditDto:WorkOrderEditDto){
     this.createOrEditDeviceOnlineEditWorkOrderModal.show(workOrderEditDto.orderGuid);
   }
   
    searchLocAlarm(){
         this.getDeviceWorkOrders();
    }
    tabSelect(index: number) {      
        this.currentTabIdx = index;
        this.skipCount = 0;
        this.primengTableHelper.totalRecordsCount = 0;
        this.primengTableHelper.records = null;         
        this.reloadPage(); 
    } 
    getDeviceWorkOrders(event?: LazyLoadEvent) {
        this.maxResultCount = this.getTableViewMaxCount();
        if(this.maxResultCount<20)
        {
            this.maxResultCount=20;            
        }
        let self=this;
        this.spinner.show();
        this._WorkOrderOnlineEditService
            .getAll(
                 self.minGenerateTimeFilter,
                self.maxGenerateTimeFilter,               
                '',
                this.skipCount,
                this.maxResultCount
            )
            .subscribe((result) => {
                this.primengTableHelper.totalRecordsCount = result.totalCount;
                this.primengTableHelper.records = result.items;
                this.isSearchList = false;              
                this.spinner.hide();
            });
    }
    getWorkOrders(event?: LazyLoadEvent) {
        this.maxResultCount = this.getTableViewMaxCount();
        if(this.maxResultCount<20)
        {
            this.maxResultCount=20;            
        }
        let self=this;
        this.spinner.show();
        this._workOrderService
            .getAll(
                 self.minGenerateTimeFilter,
                self.maxGenerateTimeFilter,               
                '',
                this.skipCount,
                this.maxResultCount
            )
            .subscribe((result) => {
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
            this.getWorkOrders(null);
        }else if(this.currentTabIdx === 1){
            this.getDeviceWorkOrders(null);
        }   
    }

    creategetWorkOrders(): void {
        this.createOrEditDeviceWorkOrderModal.show();
    }
    creategetWorkOrders1(): void {
        this.createOrEditDeviceOnlineEditWorkOrderModal.show();
    }
    // 导入前判断是否已经导入过组织机构，否则提示阻止
    importWorkOrders(data: { files: File }): void {
        const formData: FormData = new FormData();
        const file = data.files[0];
        formData.append('file', file, file.name);
        this.isImport = true;
        this._httpClient
            .post<any>(this.uploadUrl, formData)
            .pipe(finalize(() => this.IniFileUpload.clear()))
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
    deleteWorkOrders(WorkOrder: WorkOrderDto): void {      
			this.message.confirm('确定要删除工单吗？', (isConfirmed) => {
			    if (isConfirmed) {
			        this._workOrderService
									.delete(WorkOrder.id)
									.subscribe(() => {
											this.reloadPage();
											this.notify.success(this.l('SuccessfullyDeleted'));											
									});
					}
			});
    }
   deleteWorkOrders1(workOrderEditDto:WorkOrderEditDto){
this.message.confirm('确定要删除工单吗？', (isConfirmed) => {
			    if (isConfirmed) {
			        this._WorkOrderOnlineEditService
									.delete(workOrderEditDto.orderGuid)
									.subscribe(() => {
											this.reloadPage();
											this.notify.success(this.l('SuccessfullyDeleted'));											
									});
					}
			});
   }
   
    onUploadiniError(): void {
        this.pMessage.add({
            severity: 'error',
            key: 'tc',
            summary: '导入失败',
        });
        // this.notify.error(this.l('导入失败'));
    }

   
    // 分页触发
    paginate(event) {
        const { page } = event;
        this.skipCount = page;
        this.getWorkOrders(null);
    }   
    importWorkOrder(WorkOrder: WorkOrderDto) {
        let downloadA = document.createElement('a');
        downloadA.setAttribute('download', '');
        downloadA.setAttribute('href', AppConsts.remoteServiceBaseUrl+WorkOrder.uploadImagePath);
        downloadA.setAttribute('target', '_blank'); // 在新窗口中打开
        downloadA.click();
    }
    importWorkOrder1(WorkOrder: WorkOrderDto) {       

        let downloadB = document.createElement('a');
        downloadB.setAttribute('download', '');
        downloadB.setAttribute('href', AppConsts.remoteServiceBaseUrl+WorkOrder.uploadExcelPath);
        downloadB.click();
    }
   
    // 导出
    importOnlineWorkOrder(workOrderEditDto:WorkOrderEditDto): void {       
        let uploadLink = AppConsts.remoteServiceBaseUrl + '/File/DownWorkOrderExcel' + '?orderGuid=' + workOrderEditDto.orderGuid;       
        let downloadA = document.createElement('a');
        downloadA.setAttribute('download', '');
        downloadA.setAttribute('href', uploadLink);
        downloadA.click();
    } 
}
