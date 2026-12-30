import {
    Component,
    ChangeDetectorRef,
    Injector,
    OnInit,
    ViewEncapsulation,
    ViewChild,
    AfterViewInit,
    OnDestroy,
} from '@angular/core';
import {
    LocAlarmsServiceProxy,
    LocAlarmDto,
    AlarmType,
    AlarmHistoriesServiceProxy,
    AlarmHistoryDto,
    UpdateAlarmContentDto,
    DataViewServiceProxy,
} from '@shared/service-proxies/service-proxies';
import { AppComponentBase } from '@shared/common/app-component-base';
import { CreateOrEditLocAlarmModalComponent } from './create-or-edit-locAlarm-modal.component';
import { ViewLocAlarmModalComponent } from './view-locAlarm-modal.component';
import { appModuleAnimation } from '@shared/animations/routerTransition';
import { Table } from 'primeng/components/table/table';
import { Paginator } from 'primeng/components/paginator/paginator';
import { LazyLoadEvent } from 'primeng/components/common/lazyloadevent';
import { FileDownloadService } from '@shared/utils/file-download.service';
// import * as _ from 'lodash';
import * as moment from 'moment';
import { ActivatedRoute } from '@angular/router';
import { SignalRHelper } from 'shared/helpers/SignalRHelper';
import { locAlarmSignalrService } from './locAlarms.services';
import { alarmTypes } from '@app/shared/dict/alarm';
import { SetSoundLightComponent } from './set-sound-light/set-sound-light/set-sound-light.component';
import { AppConsts } from '@shared/AppConsts';

@Component({
    templateUrl: './locAlarms.component.html',
    styleUrls: ['./locAlarms.component.less'],
    animations: [appModuleAnimation()],
})
export class LocAlarmsComponent
    extends AppComponentBase
    implements OnInit, AfterViewInit, OnDestroy {
    @ViewChild('createOrEditLocAlarmModal', { static: true })
    createOrEditLocAlarmModal: CreateOrEditLocAlarmModalComponent;
    @ViewChild('viewLocAlarmModalComponent', { static: true })
    viewLocAlarmModal: ViewLocAlarmModalComponent;
    @ViewChild('dataTable', { static: true }) dataTable: Table;
    @ViewChild('paginator', { static: true }) paginator: Paginator;
    @ViewChild('settingSoundLightModal', {static: true}) settingSoundLightModal: SetSoundLightComponent;
    currentTabIdx = 0;
    advancedFiltersAreShown = false;
    filterText = '';
    recordsHis: any[] = [];
    recordsHisTotal = 0;
    alarmTypeFilter = -1;
    maxBeginTimeFilter: moment.Moment;
    minBeginTimeFilter: moment.Moment;
    lMapNameFilter = '';
    alarmType = AlarmType;
    maxGenerateTimeFilter: moment.Moment = moment();
    //minGenerateTimeFilter: moment.Moment = moment().add(-1, 'days');
    minGenerateTimeFilter: moment.Moment = moment();
    skipCount = 0; // 页码，默认从0开始
    maxResultCount = 20; // 每页最多显示条数
    maxResultCount1=20;
    isLoading = true;
    isSearchList = false;
    isSearchList1 = false;
    editParams: UpdateAlarmContentDto = new UpdateAlarmContentDto();
    loadTimer: any; // 加载数据定时器
    MAX_LOAD_TIME: number = 60 * 1000; // 定时刷新间隔
    showBrounds: Boolean;
    maxDate: Date = new Date();
    light: Object;
    aAlarmType: any[] = alarmTypes;
    uploadLink: string = AppConsts.remoteServiceBaseUrl + '/File/DownAlarmExcel';
    PermissionView=false;//只查看权限
    DealAlarmShow=false;//处理报警是否显示
    DownPeopleMac='';
    constructor(
        injector: Injector,
        private _locAlarmsServiceProxy: LocAlarmsServiceProxy,
        private _alarmHistoriesServiceProxy: AlarmHistoriesServiceProxy,
        private _fileDownloadService: FileDownloadService,
        private activatedRoute: ActivatedRoute,
        private _locAlarmSignalrService: locAlarmSignalrService,
        private cd: ChangeDetectorRef,
        private _DataViewServiceProxy:DataViewServiceProxy
    ) {
        super(injector);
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
        console.log("DealAlarmShow:"+AppConsts.DealAlarmShow);
        if(AppConsts.DealAlarmShow==undefined)
        {
            AppConsts.DealAlarmShow==false;
        }
        if(AppConsts.DealAlarmShow==true)
        {
            this.DealAlarmShow=true;          
        } 
        else
        {
            this.DealAlarmShow=false;           
        }
        this.tabSelect(1);
        // 判断是否是从顶部统计进入
        this.activatedRoute.queryParams.subscribe((queryParam) => {
            const { f, type } = queryParam;
            // console.log(type);
            if (f || type) {
                if (type) {
                    this.alarmTypeFilter = type;
                }
                this.currentTabIdx = 1;
                this.getAlarmHistories();
            } else {
                this.getLocAlarms();
            }
        });
        this.showBrounds = abp.setting.get('AppConfig:CrossIsOpen') === 'true';
        let self = this;
        // 监听报警处理意见修改状态
        abp.event.on('abp.locationService.isUpdateState', (message) => {
            // console.log(message)
            if (message) {
                // 更新
                self.getAlarmHistories();
            }
        });
        SignalRHelper.initSignalR(() => {
            self._locAlarmSignalrService.init();
        });
    }

    ngAfterViewInit(): void {
        let self = this;
        // console.log('启动定时器')
        self.loadTimer = setInterval(function () {
            self.reloadPage();
        }, self.MAX_LOAD_TIME);
    }

    ngOnDestroy() {
        clearInterval(this.loadTimer);
        this.currentTabIdx = 0;
        this._locAlarmSignalrService.disconnect();
    }

    tabSelect(tabidx) {
        console.log(1111111111111);  
        this.currentTabIdx = tabidx;
        this.skipCount = 0;
        if (this.currentTabIdx === 0) {
            this.getLocAlarms(null);
        } else if (this.currentTabIdx === 1) {
            this.getAlarmHistories(null);
        }
    }
    UploadAlarm(flag:boolean){
        if(this.DownPeopleMac===''){
            this.pMessage.add({
                severity: 'warn',
                key: 'tc',
                summary: 'mac不能为空',
            });
            return;
        }
        this._DataViewServiceProxy.uplaodDataControlCard(this.DownPeopleMac,flag).subscribe((result) =>{
            this.pMessage.add({
                severity: 'success',
                key: 'tc',
                summary: '下发成功',
            });
        })
    }
    getLocAlarms(event?: LazyLoadEvent) {
        console.log(1111111111111);  
        this.maxResultCount1 = this.getTableViewMaxCount();
        if(this.maxResultCount<15)
        {
            this.maxResultCount1=20;           
        }        
        this.spinner.show();
        let self = this;
        this._locAlarmsServiceProxy
            .getAll(
                '',
                -1,
                null,
                null,
                '',
                '',
                self.skipCount,
                self.maxResultCount1
            )
            .subscribe((result) => {
                self.primengTableHelper.totalRecordsCount = result.totalCount;
                self.primengTableHelper.records = result.items;
                self.isSearchList1 = false;
                self.spinner.hide();
            });
    }
    // 报警查询
    getAlarmHistories(event?: LazyLoadEvent) {
        this.maxResultCount = this.getTableViewMaxCount();
        if(this.maxResultCount<15)
        {
            this.maxResultCount=20;           
        }
        this.spinner.show();
        let self = this;
        this._alarmHistoriesServiceProxy
            .getAll(
                self.filterText,
                self.maxGenerateTimeFilter.hour(23).minute(59).second(59),
                self.minGenerateTimeFilter.hour(0).minute(0).second(0),
                self.alarmTypeFilter,
                false,
                true,
                '',
                self.skipCount,
                self.maxResultCount
            )
            .subscribe((result) => {
                self.recordsHis = result.items.map((item) => item);
                self.recordsHisTotal = result.totalCount;
                self.spinner.hide();
                self.isSearchList = false;
                self.cd.detectChanges();
            });
    }

    reloadPage(): void {
        console.log(1111111111111);  
        if (this.currentTabIdx === 0) {
            this.getLocAlarms(); //.paginator.changePage(this.paginator.getPage());
        }
    }
    deleteLocAlarmsHis(alarmHistory?: AlarmHistoryDto): void {
        if (!alarmHistory) {
            this.message.confirm('', (isConfirmed) => {
                if (isConfirmed) {
                    this._alarmHistoriesServiceProxy
                        .deleteAll()
                        .subscribe(() => {
                            this.getAlarmHistories();
                            this.pMessage.add({
                                severity: 'success',
                                key: 'tc',
                                summary: '删除成功',
                            });
                        });
                }
            });
        } else {
            this.message.confirm('', (isConfirmed) => {
                if (isConfirmed) {
                    this._alarmHistoriesServiceProxy
                        .delete(alarmHistory.id)
                        .subscribe(() => {
                            this.getAlarmHistories();
                            this.pMessage.add({
                                severity: 'success',
                                key: 'tc',
                                summary: '删除成功',
                            });
                        });
                }
            });
        }
    }
    deleteLocAlarms(alarmHistory?: LocAlarmDto): void {
        this.message.confirm('', (isConfirmed) => {
            if (isConfirmed) {
                this._locAlarmsServiceProxy
                    .delete(alarmHistory.id)
                    .subscribe(() => {
                        this.reloadPage();
                        this.pMessage.add({
                            severity: 'success',
                            key: 'tc',
                            summary: '删除成功',
                        });
                        // this.notify.success(this.l('SuccessfullyDeleted'));
                    });
            }
        });
    }
    // 查询报警
    searchLocAlarm(): void {
        this.skipCount = 0;
        this.isSearchList = true;
        this.getAlarmHistories(null);
    }

    exportToExcel(): void {
        this._locAlarmsServiceProxy
            .getLocAlarmsToExcel(
                this.filterText,
                this.alarmTypeFilter,
                this.maxBeginTimeFilter,
                this.minBeginTimeFilter,
                this.lMapNameFilter
            )
            .subscribe((result) => {
                this._fileDownloadService.downloadTempFile(result);
            });
    }
    // 报警查询分页触发
    paginate(event: any): void {
        const { page } = event;
        this.skipCount = page;
        this.getAlarmHistories();
    }
    // 报警查询分页触发
    paginate1(event: any): void {
        const { page } = event;
        this.skipCount = page;
        this.getLocAlarms();
    }
    // 处理报警信息
    queryLocAlarmsHis(alarmHistory?: AlarmHistoryDto): void {
        alarmHistory.alarmContent = alarmHistory.alarmContent.replace(
            /^\s+|\s+$/g,
            ''
        );
        if (!alarmHistory.alarmContent) {
            this.pMessage.add({
                severity: 'warn',
                key: 'tc',
                summary: '处理建议不能为空',
            });
            // abp.message.error('处理建议不能为空!');
            return;
        }
        this.editParams.id = alarmHistory.id;
        this.editParams.alarmContent = alarmHistory.alarmContent;
        this._alarmHistoriesServiceProxy
            .editlarmContent(this.editParams)
            .subscribe(() => {
                this.getAlarmHistories();
                this.pMessage.add({
                    severity: 'success',
                    key: 'tc',
                    summary: '处理成功',
                });
                // this.notify.success('处理成功');
                abp.event.trigger('abp.alarm.query', true);
            });
    }
    getLight() {

    }
    // 导出报警
    importAlarm(): void {
        let min_date = this.minGenerateTimeFilter.format('YYYY-MM-DD');
        let max_date = this.maxGenerateTimeFilter.format('YYYY-MM-DD');
        let uploadLink = AppConsts.remoteServiceBaseUrl + '/File/DownAlarmExcel' + '?MinGenerateTimeFilter=' + min_date + '&MaxGenerateTimeFilter=' + max_date + '&AlarmTypeFilter=' + this.alarmTypeFilter;
        // console.log(uploadLink)
        let downloadA = document.createElement('a');
        downloadA.setAttribute('download', '');
        downloadA.setAttribute('href', uploadLink);
        downloadA.click();
    }

    formatTime(time: string): string {
        let dateTime = moment(time);
        let current = dateTime.format('YYYY/MM/DD HH:mm:ss');
        if (current === '0001/01/01 00:00:00') {
            return '--';
        }
        return current;
    }
}
