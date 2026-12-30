import {
    Component,
    Injector,
    ViewEncapsulation,
    ViewChild,
    AfterViewInit,
    OnDestroy,
} from '@angular/core';
import {
    LocationMarkersServiceProxy,
    LocationMarkerDto,   
    Sex,
    OrganizationUnitServiceProxy,
    ListResultDtoOfMarkerOrganizationUnitViewDto,
    LMapsServiceProxy,
    TokenAuthServiceProxy,   
    GetTokenModel,
    ZH_WifiInfoServiceProxy,
    ZH_WifiInfoDto,
    DeviceInHandInfoServiceProxy,
    DeviceInHandInfoDto
} from '@shared/service-proxies/service-proxies';
import { AppComponentBase } from '@shared/common/app-component-base';
import { CreateOrEditDeviceManageModalComponent } from './create-or-edit-DeviceManage-modal.component';
import { CreateOrEditDeviceInHandManageModalComponent } from './create-or-edit--DeviceInHandManage-modal.component';
// import { ViewDeviceManageModalComponent } from './view-DeviceManage-modal.component';
import { appModuleAnimation } from '@shared/animations/routerTransition';
import { Table } from 'primeng/components/table/table';
import { Paginator } from 'primeng/components/paginator/paginator';
import { LazyLoadEvent } from 'primeng/components/common/lazyloadevent';
import { FileDownloadService } from '@shared/utils/file-download.service';
// import * as _ from 'lodash';
import * as moment from 'moment';
import { HttpClient } from '@angular/common/http';
import { AppConsts } from '@shared/AppConsts';
import { finalize } from 'rxjs/operators';
import { FileUpload } from 'primeng/fileupload';
import { SelectItem } from 'primeng/api';
import { AppSessionService } from '@shared/common/session/app-session.service';
// import { SureLoginComponent } from '../../../../components/sure-login/sure-login.component'
import { OriganizationPersonComponent } from '../light-equipment/origanization-person/origanization-person.component';



@Component({
    templateUrl: './DeviceManage.component.html',
    styleUrls: ['./DeviceManage.component.less'],
    encapsulation: ViewEncapsulation.None,
    animations: [appModuleAnimation()],
})
export class DeviceManageComponent
    extends AppComponentBase
    implements AfterViewInit, OnDestroy {
    @ViewChild('createOrEditDeviceManageModal', { static: true })
    createOrEditDeviceManageModal: CreateOrEditDeviceManageModalComponent;
    @ViewChild('createOrEditDeviceInHandManageModal', { static: true })
    createOrEditDeviceInHandManageModal: CreateOrEditDeviceInHandManageModalComponent;
    // @ViewChild('viewLocationMarkerModalComponent', { static: true })
    // viewLocationMarkerModal: ViewDeviceManageModalComponent;
    @ViewChild('dataTable', { static: true })
    dataTable: Table;
    @ViewChild('paginator', { static: true })
    paginator: Paginator;
    @ViewChild('ExcelFileUpload', { static: true }) ExcelFileUpload: FileUpload;
    @ViewChild('reportOriganzationModel', { static: false})
    reportOriganzationModel: OriganizationPersonComponent;
  
    // @ViewChild('sureLoginModel', {static: true})
    // sureLoginModel: SureLoginComponent

    advancedFiltersAreShown = false;
    filterText = '';
    codeFilter = '';
    nameFilter = '';
    workTypeFilter = '';
    DeviceMacFilter = '';
    phoneNumFilter = '';
    maxEduTimeFilter: moment.Moment;
    minEduTimeFilter: moment.Moment;
    maxJiaoDiTimeFilter: moment.Moment;
    minJiaoDiTimeFilter: moment.Moment;
    otherInfoFilter = '';
    sexFilter = -1;
    organizationUnitDisplayNameFilter = '';
    organizationUnitIdFilter='';
    skipCount = 0;
    maxResultCount = 20;
    sex = Sex;   
    uploadUrl: string;
    isLoading = true;
    isImport = false;
    isSearchList: boolean;
    uploadLink: string = AppConsts.remoteServiceBaseUrl + '/File/DownExcelByDevice';  
    loadTimer: any; // 加载数据定时器
    MAX_LOAD_TIME: number = 60 * 1000; // 定时刷新间隔
    //所有设备
    devices: SelectItem[] = [];
    loginVisible: boolean;
    PermissionView=false;//只查看权限
    // 全选标签
    markerCondition = {
        checkedAccountAll: false,
        checked: []
    };
    menuInput: GetTokenModel = new GetTokenModel();
    visiblePwd: boolean;
    department: string;
    currentTabIdx = 0;
    recordsHis: any[] = [];
    recordsHisTotal = 0;
    // 地图列表
    aMaps: any[] = [];
    

    constructor(
        injector: Injector,
        private _locationMarkersServiceProxy: LocationMarkersServiceProxy,
        private _ZH_WifiInfoServiceProxy:ZH_WifiInfoServiceProxy,
        private _httpClient: HttpClient,
        private _fileDownloadService: FileDownloadService,
        private _organizationUnitService: OrganizationUnitServiceProxy,
        private _tokenAuthServiceProxy: TokenAuthServiceProxy,       
        private _sessionService: AppSessionService,
        private _LMapsServiceProxy:LMapsServiceProxy,
        private _DeviceInHandInfoServiceProxy:DeviceInHandInfoServiceProxy,
    ) {
        super(injector); 
        this.uploadUrl =
        AppConsts.remoteServiceBaseUrl + '/File/ImportWifiDeviceInfoFromInt';              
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
        this.getTreeDataFromCatch();     
        let self = this;
        self.maxResultCount = self.getTableViewMaxCount();
        if(self.maxResultCount<15)
        {
            self.maxResultCount=20;           
        }
        this._LMapsServiceProxy.getMapList().subscribe((res) => {
            self.aMaps = res.map((item) => {
                let map = {
                    label: item.lMap.code,
                    value: item.lMap,
                };
                return map;
            });           
        });
        if (self.currentTabIdx === 0) {          
            self.getDeviceList();
        }else if(self.currentTabIdx === 1){
            self.getDeviceInHandInfoList();
        }         
    }
    ngAfterViewInit(): void {
        let self = this;        
    }   
    tabSelect(index: number) {
        this.currentTabIdx = index;
        this.skipCount = 0;
        this.recordsHisTotal = 0;
        this.recordsHis = [];  
        this.reset();     
        this.reloadPage();       
       
    }    
    
    ngOnDestroy() {
      clearInterval(this.loadTimer);
    }
    getMapByCode(code: number) {
        let self=this;       
        let mapname='';
        for (let i = 0; i < self.aMaps.length; i++) {
            let item = self.aMaps[i];                        
            //chen
            if(item.label==code+1){
                mapname=item.value.name;
            }                        
        }  
        return mapname;
    }
    getDeviceInHandInfoList(event?: LazyLoadEvent) {       
        this._DeviceInHandInfoServiceProxy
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
    getDeviceList(event?: LazyLoadEvent) {       
        this._ZH_WifiInfoServiceProxy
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
    
    reloadPage(): void {
        this.spinner.show();
        this.maxResultCount = this.getTableViewMaxCount();
        if(this.maxResultCount<15)
        {
            this.maxResultCount=20;           
        }
        if (this.currentTabIdx === 0) {
            this.getDeviceList();
        } else if (this.currentTabIdx === 1) {
            this.getDeviceInHandInfoList();
        }        
    }
    //新增设备
    createDevice(): void {
         this.createOrEditDeviceManageModal.show();
    }
    //新增设备
    createDeviceInHand(): void {
        this.createOrEditDeviceInHandManageModal.show();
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
    deleteDevice(zH_WifiInfoDto: ZH_WifiInfoDto): void {
        // tslint:disable-next-line:indent
			let name = zH_WifiInfoDto['deviceName'];
			this.message.confirm('确定要删除-' + name + '吗？', (isConfirmed) => {
			    if (isConfirmed) {
			        this._ZH_WifiInfoServiceProxy
									.delete(zH_WifiInfoDto.id)
									.subscribe(() => {
											this.reloadPage();
											this.notify.success(this.l('SuccessfullyDeleted'));
											// this.getTreeDataFromServer();
									});
					}
			});
    }
    deleteDeviceInHand(deviceInHandInfoDto: DeviceInHandInfoDto): void {
        // tslint:disable-next-line:indent
			let name = deviceInHandInfoDto['deviceName'];
			this.message.confirm('确定要删除-' + name + '吗？', (isConfirmed) => {
			    if (isConfirmed) {
			        this._DeviceInHandInfoServiceProxy
									.delete(deviceInHandInfoDto.id)
									.subscribe(() => {
											this.reloadPage();
											this.notify.success(this.l('SuccessfullyDeleted'));
											// this.getTreeDataFromServer();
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
       exportToExcel(): void {
        this._locationMarkersServiceProxy
            .getLocationMarkersToExcel(
                this.filterText,
                this.codeFilter,
                this.nameFilter,
                this.workTypeFilter,
                this.DeviceMacFilter,
                this.phoneNumFilter,
                this.maxEduTimeFilter,
                this.minEduTimeFilter,
                this.maxJiaoDiTimeFilter,
                this.minJiaoDiTimeFilter,
                this.otherInfoFilter,
                this.sexFilter,
                this.organizationUnitIdFilter
            )
            .subscribe((result) => {
                this._fileDownloadService.downloadTempFile(result);
            });
    }
    // 分页触发
    paginate(event) {
        const { page } = event;
        this.skipCount = page;
        console.log('chen----------------3');
        this.getDeviceList(null);
    }
    // 筛选标签
    onSelectMarker(event: any): void {
        const { value } = event;
        if (value) {
            this.DeviceMacFilter = value['macaddr'];
        } else {
            this.DeviceMacFilter = '';
        }
        this.skipCount = 0;
        this.isSearchList = true;
        console.log('chen----------------4');
        this.getDeviceList(null);
    }
    DownLoadDevice() {
        let downloadA = document.createElement('a');
        downloadA.setAttribute('download', '');
        downloadA.setAttribute('href', this.uploadLink);
        downloadA.click();
    }
    checkedBoxChanged(event: any) {
         console.log(event)
        const { highPrecisionDeviceDto } = event;
        const { checkedAccountAll } = this.markerCondition;
        if (!highPrecisionDeviceDto) {
            let aChecked = this.primengTableHelper.records.map((item) => {
                item.checked = checkedAccountAll;
                return item.highPrecisionDeviceDto.id;
            });
            this.markerCondition.checked = checkedAccountAll ? aChecked : [];
        } else {
            let mid = highPrecisionDeviceDto.id;
            let exit = this.markerCondition.checked.indexOf(mid);
            if (exit === -1) {
                this.markerCondition.checked.push(mid);
            } else {
                this.markerCondition.checked.splice(exit, 1);
            }
        }
        // console.log(this.markerCondition.checked)
    }
    
   
    
    reset() {   
        if (this.currentTabIdx === 0) {
            this.DeviceMacFilter = '';           
        } 
        this.reloadPage();
    }

    private getTreeDataFromCatch(): void {  
        this._ZH_WifiInfoServiceProxy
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
                                item.deviceName +
                                '(' +
                                item.deviceMac +
                                ')',
                            value: {
                                id: item.id,
                                macaddr: item.deviceMac,
                                labelName: item.deviceName,
                            },
                        },
                    ];
                });
            });
    }
}
