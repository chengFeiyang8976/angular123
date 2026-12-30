import {
    Component,
    Injector,
    ViewEncapsulation,
    ViewChild,
    OnInit,
} from '@angular/core';
import {
    InspectInfoServiceProxy,
    LocInspectDto,
    InspectPointServiceProxy,
    InspectHistoryServiceProxy
} from '@shared/service-proxies/service-proxies';
import { AppComponentBase } from '@shared/common/app-component-base';
import { CreateOrEditLocInspectModalComponent } from './create-or-edit-locInspect-modal.component';
import { ViewLocInspectModalComponent } from './view-locInspect-modal.component';
import { appModuleAnimation } from '@shared/animations/routerTransition';
import { Table } from 'primeng/components/table/table';
import { Paginator } from 'primeng/components/paginator/paginator';
import * as _ from 'lodash';
import * as moment from 'moment';
import { BsDatepickerConfig } from 'ngx-bootstrap/datepicker';
import { InspectsRouteComponent } from './inspects-route/inspects-route.component';
import { SelectItem } from 'primeng/api';
import { AppConsts } from '@shared/AppConsts';
import { alarmShowTypes, weekShowTypes } from '@app/shared/dict/alarm';
import { ServiceModelComponent } from './service-model/service-model.component';

@Component({
    templateUrl: './locInspects.component.html',
    encapsulation: ViewEncapsulation.None,
    animations: [appModuleAnimation()],
})
export class LocInspectsComponent extends AppComponentBase implements OnInit {
    @ViewChild('createOrEditLocInspectModal', { static: true })
    createOrEditLocInspectModal: CreateOrEditLocInspectModalComponent;
    @ViewChild('viewLocInspectModalComponent', { static: true })
    viewLocInspectModal: ViewLocInspectModalComponent;
    @ViewChild('dataTable', { static: true }) dataTable: Table;
    @ViewChild('paginator', { static: true }) paginator: Paginator;
    @ViewChild('createOrEditLocInspectRouteModal', { static: true })
    @ViewChild('appServiceModel', {static: false})
    appServiceModel: ServiceModelComponent;
    createOrEditLocInspectRouteModal: InspectsRouteComponent;
    currentTabIdx = 0;
    nameFilter = '';
    endTimeFilter = '';
    recordsHis: any[] = [];
    recordsHisTotal = 0;
    selectMac = -1;
    selectR = -1;
    skipCount = 0; // 页码，默认从0开始
    maxResultCount = 20; // 每页最多显示条数
    selectedMarker: any;
    selectedRoute: any;
    isSearchList: boolean;
    maxDate = new Date();
    bsInlineRangeValue: Date[] = [];
    public bsRangeConfig: Partial<BsDatepickerConfig> = new BsDatepickerConfig();
    markers: SelectItem[] = [];
    routes: SelectItem[] = [];
    ariaFilterLabel: string;
    alarmTypes: any[] = alarmShowTypes.filter(item => item.value !== '4' && item.value !== '0');
    weekProps: Object[] = weekShowTypes;
    minGenerateTimeFilter: any = moment().add(-1, 'days').set({
        hour: 8,
        minute: 0,
    });
    maxGenerateTimeFilter: any = moment().add(-1, 'days').set({
        hour: 8,
        minute: 0,
    });
    allSelectItem: SelectItem = { label: '全部', value: -1 };

    constructor(
        injector: Injector,
        private _inspectInfoService: InspectInfoServiceProxy,
        private _inspectPointService: InspectPointServiceProxy,
        private _inspectHistoryService: InspectHistoryServiceProxy
    ) {
        super(injector);
        this.bsRangeConfig['isAnimated'] = true;
        this.bsRangeConfig['useUtc'] = true;
        this.bsRangeConfig['ranges'] = [
            {
                value: [
                    new Date(new Date().setDate(new Date().getDate() - 1)),
                    new Date(new Date().setDate(new Date().getDate() - 1)),
                ],
                label: '昨天',
            },
            {
                value: [
                    new Date(new Date().setDate(new Date().getDate() - 7)),
                    new Date(new Date().setDate(new Date().getDate() - 1)),
                ],
                label: '近一周',
            },
            {
                value: [
                    new Date(new Date().setDate(new Date().getDate() - 30)),
                    new Date(new Date().setDate(new Date().getDate() - 1)),
                ],
                label: '近一月',
            },
        ];
    }
    ngOnInit() {
        this.bsInlineRangeValue = [
            new Date(this.minGenerateTimeFilter),
            new Date(this.maxGenerateTimeFilter),
        ];
        this.getTreeDataFromServer();
        this.getLocInspects();
    }
    // 获取巡检点列表
    getLocInspects() {
        let _this = this;
        _this.spinner.show();
        this.maxResultCount = this.getTableViewMaxCount();
        this._inspectPointService
            .getAll(_this.nameFilter, _this.skipCount, _this.maxResultCount)
            .subscribe((result) => {
                _this.recordsHis = result.items.map((item) => item);
                _this.recordsHisTotal = result.totalCount;
                _this.spinner.hide();
                _this.isSearchList = false;
            });
    }
    // 获取巡检路线
    getLocInspectsRoute() {
        let _this = this;
        _this.spinner.show();
        this.maxResultCount = this.getTableViewMaxCount();
        this._inspectInfoService
            .getAll('', _this.skipCount, _this.maxResultCount)
            .subscribe((result) => {
                _this.recordsHis = result.items.map((item) => item);
                _this.recordsHisTotal = result.totalCount;
                _this.spinner.hide();
                _this.isSearchList = false;
            });
    }
    // 获取巡检结果
    getLocInspectsResult() {
        let _this = this;
        _this.spinner.show();
        this.maxResultCount = this.getTableViewMaxCount();
        this._inspectHistoryService.getAll(
            _this.minGenerateTimeFilter,
            _this.maxGenerateTimeFilter,
            _this.selectMac,
            _this.selectR,
            '',
            _this.skipCount,
            _this.maxResultCount
        ).subscribe(result => {
            // console.log(result)
            _this.recordsHis = result.items.map((item) => item);
            _this.recordsHisTotal = result.totalCount;
            _this.spinner.hide();
            _this.isSearchList = false;
        });
    }
    // 获取巡检路线列表数据
    getInspectRouteList() {
        let _this = this;
        this._inspectInfoService.getAllByNoPage().subscribe(res => {
            // console.log(res)
            _this.routes = res.map(item => {
                let obj = Object.assign({}, {'label': item.name, 'value': item.id});
                return obj;
            });
            _this.routes = [_this.allSelectItem].concat(..._this.routes);
        });
    }
    tabSelect(tIndex: number) {
        this.currentTabIdx = tIndex;
        this.recordsHis = [];
        this.recordsHisTotal = 0;
        this.skipCount = 0;
        if (this.currentTabIdx === 0) {
            this.getLocInspects();
        } else if (this.currentTabIdx === 1) {
            this.getInspectRouteList();
            this.getLocInspectsResult();
        } else if (this.currentTabIdx === 2) {
            this.getLocInspectsRoute();
        }
    }
    reloadPage(): void {
        if (this.currentTabIdx === 0) {
            this.getLocInspects();
        } else if (this.currentTabIdx === 1) {
        }
        this.paginator.changePage(this.paginator.getPage());
    }
    createLocInspect(): void {
        this.createOrEditLocInspectModal.show();
    }
    // 删除巡检点
    deleteLocInspect(id: any): void {
        this.message.confirm('', (isConfirmed) => {
            if (isConfirmed) {
                this._inspectPointService
                    .deleteInspectPoint(id)
                    .subscribe(() => {
                        this.getLocInspects();
                        this.pMessage.add({
                            severity: 'success',
                            key: 'tc',
                            summary: this.l('SuccessfullyDeleted'),
                        });
                    });
            }
        });
    }
    // 删除巡检路线
    deleteLocInspectRoute(id: number) {
        this.message.confirm('', (isConfirmed) => {
            if (isConfirmed) {
                this._inspectInfoService
                    .delete(id)
                    .subscribe(() => {
                        this.getLocInspectsRoute();
                        this.pMessage.add({
                            severity: 'success',
                            key: 'tc',
                            summary: this.l('SuccessfullyDeleted'),
                        });
                    });
            }
        });
    }
    // 查询分页触发
    paginate(event: any): void {
        const { page } = event;
        this.skipCount = page;
        if (this.currentTabIdx === 0) {
            this.getLocInspects();
        } else if (this.currentTabIdx === 1) {
            // this.getInspectRouteList();
            this.getLocInspectsResult();
        } else if (this.currentTabIdx === 2) {
            this.getLocInspectsRoute();
        }
    }
    // 选择日期触发
    dateSelectChange(event: any) {
        if (event && event.length > 0) {
            let minGenerateTimeFilter: moment.Moment,
                maxGenerateTimeFilter: moment.Moment;
            [minGenerateTimeFilter, maxGenerateTimeFilter] = event;
            this.minGenerateTimeFilter = moment(minGenerateTimeFilter)
                .add(0, 'days')
                .set({
                    hour: 8,
                    minute: 0,
                });
            this.maxGenerateTimeFilter = moment(maxGenerateTimeFilter)
                .add(0, 'days')
                .set({
                    hour: 8,
                    minute: 0,
                });
        }
    }
    onChangeMember() {
        // console.log(this.selectedMarker)
        this.selectMac = this.selectedMarker === -1 ? -1 : this.selectedMarker.id;
    }
    onChangeRoute() {
        // console
        // .log(this.selectedRoute)
        this.selectR = this.selectedRoute === -1 ? -1 : this.selectedRoute;
    }
    // 获取人员列表信息-来自缓存
    private getTreeDataFromServer(): void {
        let self = this;
        let items = JSON.parse(window.localStorage.getItem('markerTreeData'));
        items.forEach((item) => {
            if (item.isMarker) {
                self.markers = [
                    ...self.markers,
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
        this.markers = [this.allSelectItem].concat(...this.markers);
    }
    /**
     *
     * @param isPage 是否分页触发查询
     */
    fetchArrend(isPage?: boolean) {
        if (!isPage) {
            this.isSearchList = true;
            this.skipCount = 0;
        }
        this.isSearchList = true;
        this.getLocInspectsResult();
    }
    // 导出巡检结果
    importReportHistories() {
        let url = this.perpareUpload();
        let downloadA = document.createElement('a');
        downloadA.setAttribute('download', '');
        downloadA.setAttribute('href', url);
        downloadA.click();
    }
    perpareUpload() {
        let minDate = this.minGenerateTimeFilter.format('YYYY-MM-DD');
        let maxDate = this.maxGenerateTimeFilter.format('YYYY-MM-DD');
        let uploadUrl =  AppConsts.remoteServiceBaseUrl;
        uploadUrl += '/File/DownExcelForInspect?StartTime=' +
        minDate +
        '&EndTime=' +
        maxDate +
        '&MarkId=' + this.selectMac +
        '&InspectLineId=' + this.selectR;
        return uploadUrl;
    }
    // 准备告警方式
    showAlarmTypeLabel(monitorStyle: string) {
        let aMonitorStyle = monitorStyle.split('');
        let str = '';
        this.alarmTypes.forEach((item, index) => {
            if (item.value && aMonitorStyle[item.value] == '1') {
                if (str === '') {
                    str += item.label;
                } else {
                    str += '｜' + item.label;
                }
            }
        });
        return str;
    }
    // 准备重复类别
    perpareWeekInfo(record: any) {
        // console.log(this.weekProps)
        let str = '';
        for (let key in record) {
            let is_exit = this.weekProps.find(item => item['prop'] === key);
            if (is_exit && record[key]) {
                if (str === '') {
                    str += is_exit['label'];
                } else {
                    str += '｜' + is_exit['label'];
                }
            }
        }
        return str;
    }
}
