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
    TokenAuthServiceProxy,
    GetTokenModel
} from '@shared/service-proxies/service-proxies';
import { AppComponentBase } from '@shared/common/app-component-base';
import { CreateOrEditLocationMarkerModalComponent } from './create-or-edit-locationMarker-modal.component';
import { ViewLocationMarkerModalComponent } from './view-locationMarker-modal.component';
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
import { FileUpload } from 'primeng/primeng';
import { SelectItem } from 'primeng/api';
import { AppSessionService } from '@shared/common/session/app-session.service';
// import { SureLoginComponent } from '../../../../components/sure-login/sure-login.component'
import { OriganizationPersonComponent } from '../light-equipment/origanization-person/origanization-person.component';


@Component({
    templateUrl: './locationMarkers.component.html',
    styleUrls: ['./locationMarkers.component.less'],
    encapsulation: ViewEncapsulation.None,
    animations: [appModuleAnimation()],
})
export class LocationMarkersComponent
    extends AppComponentBase
    implements AfterViewInit, OnDestroy {
    @ViewChild('createOrEditLocationMarkerModal', { static: true })
    createOrEditLocationMarkerModal: CreateOrEditLocationMarkerModalComponent;
    @ViewChild('viewLocationMarkerModalComponent', { static: true })
    viewLocationMarkerModal: ViewLocationMarkerModalComponent;
    @ViewChild('dataTable', { static: true })
    dataTable: Table;
    @ViewChild('paginator', { static: true })
    paginator: Paginator;
    @ViewChild('ExcelFileUpload', { static: true })
    IniFileUpload: FileUpload;
    @ViewChild('reportOriganzationModel', { static: false})
    reportOriganzationModel: OriganizationPersonComponent;
    // @ViewChild('sureLoginModel', {static: true})
    // sureLoginModel: SureLoginComponent

    advancedFiltersAreShown = false;
    filterText = '';
    codeFilter = '';
    nameFilter = '';
    workTypeFilter = '';
    identifyIDFilter = '';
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
    uploadLink: string = AppConsts.remoteServiceBaseUrl + '/File/DownExcel';  
    loadTimer: any; // 加载数据定时器
    MAX_LOAD_TIME: number = 60 * 1000; // 定时刷新间隔
    markers: SelectItem[] = [];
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
   

    constructor(
        injector: Injector,
        private _locationMarkersServiceProxy: LocationMarkersServiceProxy,
        private _httpClient: HttpClient,
        private _fileDownloadService: FileDownloadService,
        private _organizationUnitService: OrganizationUnitServiceProxy,
        private _tokenAuthServiceProxy: TokenAuthServiceProxy,
        private _sessionService: AppSessionService
    ) {
        super(injector);
        this.uploadUrl =
           AppConsts.remoteServiceBaseUrl + '/File/ImportMarkerInfoFromInt';
            // this.uploadUrl =
            // AppConsts.lightServiceBaseUrl + '/File/ImportUWBAndLightMac';
            //ImportUWBAndLightMac
    }
    // tslint:disable-next-line:use-lifecycle-interface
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
        this.getLocationMarkers();
        this.getTreeDataFromCatch();
    }
    ngAfterViewInit(): void {
        let self = this;
        self.loadTimer = setInterval(function () {
            self.getLocationMarkers();
        }, self.MAX_LOAD_TIME);
    }
    ngOnDestroy() {
      clearInterval(this.loadTimer);
    }

    getLocationMarkers(event?: LazyLoadEvent) {
        this.maxResultCount = this.getTableViewMaxCount();
        if(this.maxResultCount<20)
        {
            this.maxResultCount=20;            
        }
        this.spinner.show();
        this._locationMarkersServiceProxy
            .getAll(
                this.filterText,
                this.codeFilter,
                this.nameFilter,
                this.workTypeFilter,
                this.identifyIDFilter,
                this.phoneNumFilter,
                this.maxEduTimeFilter,
                this.minEduTimeFilter,
                this.maxJiaoDiTimeFilter,
                this.minJiaoDiTimeFilter,
                this.otherInfoFilter,
                this.sexFilter,
                this.organizationUnitIdFilter,
                '',
                this.skipCount,
                this.maxResultCount
            )
            .subscribe((result) => {
                this.primengTableHelper.totalRecordsCount = result.totalCount;
                this.primengTableHelper.records = result.items;
                this.isSearchList = false;
                // this.isLoading = false;
                this.spinner.hide();
            });
    }

    reloadPage(): void {
        this.getLocationMarkers();
    }

    createLocationMarker(): void {
        this.createOrEditLocationMarkerModal.show();
    }
    // 导入前判断是否已经导入过组织机构，否则提示阻止
    importLocationMarker(data: { files: File }): void {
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
    deleteLocationMarker(locationMarker: LocationMarkerDto): void {
        // tslint:disable-next-line:indent
			let name = locationMarker['name'];
			this.message.confirm('确定要删除-' + name + '吗？', (isConfirmed) => {
			    if (isConfirmed) {
			        this._locationMarkersServiceProxy
									.delete(locationMarker.id)
									.subscribe(() => {
											this.reloadPage();
											this.notify.success(this.l('SuccessfullyDeleted'));
											this.getTreeDataFromServer();
									});
					}
			});
    }
    private getTreeDataFromServer(): void {
        this._organizationUnitService
            .getOrganizationUnitsWithMarkers()
            .subscribe(
                (result: ListResultDtoOfMarkerOrganizationUnitViewDto) => {
                    // 将组织机构存储到缓存中
                    window.localStorage.setItem(
                        'markerTreeData',
                        JSON.stringify(result.items)
                    );
                }
            );
    }
    private getTreeDataFromCatch(): void {
        let items = JSON.parse(window.localStorage.getItem('markerTreeData'));
        items.forEach((item) => {
            if (item.isMarker) {
                this.markers = [
                    ...this.markers,
                    {
                        label:
                            item.displayName +
                            '(' +
                            item.locationMaker.identifyID +
                            ')',
                        value: {
                            id: item.locationMaker.id,
                            macaddr: item.locationMaker.identifyID,
                            labelName: item.locationMaker.name,
                        },
                    },
                ];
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
                this.identifyIDFilter,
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
        this.getLocationMarkers(null);
    }
    // 筛选标签
    onSelectMarker(event: any): void {
        const { value } = event;
        if (value) {
            this.identifyIDFilter = value['macaddr'];
        } else {
            this.identifyIDFilter = '';
        }
        this.skipCount = 0;
        this.isSearchList = true;
        this.getLocationMarkers(null);
    }
    importMarkers() {
        let downloadA = document.createElement('a');
        downloadA.setAttribute('download', '');
        downloadA.setAttribute('href', this.uploadLink);
        downloadA.click();
    }
    checkedBoxChanged(event: any) {
         console.log(event)
        const { locationMarker } = event;
        const { checkedAccountAll } = this.markerCondition;
        if (!locationMarker) {
            let aChecked = this.primengTableHelper.records.map((item) => {
                item.checked = checkedAccountAll;
                return item.locationMarker.id;
            });
            this.markerCondition.checked = checkedAccountAll ? aChecked : [];
        } else {
            let mid = locationMarker.id;
            let exit = this.markerCondition.checked.indexOf(mid);
            if (exit === -1) {
                this.markerCondition.checked.push(mid);
            } else {
                this.markerCondition.checked.splice(exit, 1);
            }
        }
        // console.log(this.markerCondition.checked)
    }
    batchDelete(): void {
        // deleteAllByNoParamter
        let self = this;
        this.message.confirm('确定要删除这些标签吗？', (isConfirmed) => {
            if (isConfirmed) {
                // 删除成功后默认请求第一页数据，在其他页请求当前页
                self._locationMarkersServiceProxy.deleteAll(self.markerCondition.checked).subscribe(result => {
                    self.pMessage.add({ severity: 'success', key: 'tc', summary: '删除成功' });
                    self.getLocationMarkers();
                });
            }
        });
    }
    // 全部删除
    displayPwd(value: boolean): void {
        this.visiblePwd = value;
    }
    toLogin(): void {
        let self = this;
        let currentLoginUser = this._sessionService['user']['loginUserName'];
        this.menuInput.username = currentLoginUser ? currentLoginUser : this._sessionService['user']['userName'];
        // console.log(this.menuInput);
        this._tokenAuthServiceProxy.login(self.menuInput).pipe(
          finalize(() => {
            self.displayPwd(false);
          })
        ).subscribe((result) => {
          if (result && result['result'] === 0) {
            self.displayPwd(false);
              // tslint:disable-next-line:indent
			self.message.confirm('确定要删除全部标签吗？', (isConfirmed) => {
                if (isConfirmed) {
                    self._locationMarkersServiceProxy.deleteAllByNoParamter().subscribe(() => {
                        self.pMessage.add({ severity: 'success', key: 'tc', summary: '删除成功' });
                        self.getLocationMarkers();
                    });
                }
        });
          } else {
            self.pMessage.add({ severity: 'warn', key: 'tc', summary: '验证失败' });
          }
        });
      }
    getSelectNode(e) {
         console.log(e);
        if (e) {
            const { data } = e;
            this.organizationUnitDisplayNameFilter = data.displayName;
            this.organizationUnitIdFilter = data.id;
            this.reloadPage();
        }
    }
    reset() {
        this.organizationUnitDisplayNameFilter = '';
        this.organizationUnitIdFilter = '';
        this.identifyIDFilter = '';
        this.reloadPage();
    }
}
