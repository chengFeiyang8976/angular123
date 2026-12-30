import {
    Component,
    OnInit,
    Injector,
    OnDestroy,
    AfterViewInit,
} from '@angular/core';
import { AppComponentBase } from '@shared/common/app-component-base';
import { SelectItem } from 'primeng/api';
import {
    AttendanceServiceProxy,
    PagedResultDtoOfGetAttendanceForViewDto,
} from '@shared/service-proxies/service-proxies';
import * as moment from 'moment';
import { AppConsts } from '@shared/AppConsts';
// import * as _ from 'lodash';

@Component({
    selector: 'app-employee-attendance',
    templateUrl: './employee-attendance.component.html',
    styleUrls: ['./employee-attendance.component.less'],
    styles: [`
        :host >>> .ui-dialog .ui-dialog-content {
            height: 200px;
          }
    `]
})
export class EmployeeAttendanceComponent
    extends AppComponentBase
    implements OnInit, AfterViewInit, OnDestroy {
    // maxGenerateTimeFilter: any = moment();
    minGenerateTimeFilter: any = moment().add(-1, 'days').set({
        hour: 8,
        minute: 0,
    });
    alarmTypeFilter = -1;
    selectMac = '';
    uploadUrl: string;

    markers: SelectItem[] = [];
    selectedMarker: any;
    skipCount = 0;
    maxResultCount = 20;
    constructor(
        injector: Injector,
        private _attendanceServiceProxy: AttendanceServiceProxy
    ) {
        super(injector);
    }
    recordsHis: any[] = [];
    totalRecordsCount = 0;
    loadTimer: any; // 加载数据定时器
    MAX_LOAD_TIME: number = 60 * 1000; // 定时刷新间隔
    isSearchList: boolean;
    displayMoreDialog: boolean;
    titleDialog = '脱岗时间段';
    contentDialog: any;

    ngOnInit() {
        this.getTreeDataFromServer();
        this.getAttendanceHistories();
    }
    ngAfterViewInit() {
        let self = this;
        self.loadTimer = setInterval(function () {
            self.getAttendanceHistories();
        }, self.MAX_LOAD_TIME);
    }
    ngOnDestroy() {
        clearInterval(this.loadTimer);
    }
    getAttendanceHistories() {
        let self = this;
        self.spinner.show();
        this.maxResultCount = this.getTableViewMaxCount();
        this._attendanceServiceProxy
            .getAll(
                self.selectMac,
                self.minGenerateTimeFilter,
                self.minGenerateTimeFilter,
                '',
                self.skipCount,
                self.maxResultCount
            )
            .subscribe((result: PagedResultDtoOfGetAttendanceForViewDto) => {
                // console.log(result)
                self.totalRecordsCount = result.totalCount;
                self.recordsHis = result.items;
                self.spinner.hide();
                self.isSearchList = false;
            });
    }
    fetchArrend() {
        this.skipCount = 0;
        this.isSearchList = true;
        this.getAttendanceHistories();
    }
    formatDate(value: number) {
        return String(value).replace(/^(\d{4})(\d{2})(\d{2})$/, '$1-$2-$3');
    }
    onChange(event: any) {
        this.selectMac = this.selectedMarker.macaddr;
    }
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
        self.markers = [
            {
                label: '全部',
                value: { id: null, macaddr: '', labelName: '全部' },
            },
            ...self.markers,
        ];
        self.getAttendanceHistories();
    }
    // 分页查询
    paginate(event: any) {
        const { page } = event;
        this.skipCount = page;
        this.getAttendanceHistories();
    }

    importAttendHistories() {
        let importDate = this.minGenerateTimeFilter.format('YYYY-MM-DD');
        this.uploadUrl =
            AppConsts.remoteServiceBaseUrl +
            '/File/DownExcelForAttendance?MinGenerateTimeFilter=' +
            importDate +
            '&MaxGenerateTimeFilter=' +
            importDate;
        let downloadA = document.createElement('a');
        downloadA.setAttribute('download', '');
        downloadA.setAttribute('href', this.uploadUrl);
        downloadA.click();
    }
    // 显示更多信息窗口
    showMore(record: any) {
        if (!record.leaveInterval) {
            return;
        }
        // console.log(record.leaveInterval)
        let aLeaveInterval = record.leaveInterval.split(',');
        // console.log(aLeaveInterval)
        let result = [];
        let sTime = [];
        let aLen = aLeaveInterval.length;
        // console.log(aLen)
        if (aLen >= 2) {
            for (let i = 0; i < aLen; i++) {
                let item = aLeaveInterval[i];
                sTime.push(item);
                if (i === 0) {
                    continue;
                }
                // result.push([item, aLeaveInterval[i+1]])
                if (sTime.length === 2) {
                    result.push(sTime);
                    sTime = [];
                }
                if (i === aLen - 1 && sTime.length === 1) {
                    result.push(sTime);
                }
            }
        } else {
            result = [aLeaveInterval];
        }
        // console.log(result);
        this.contentDialog = result;
        this.displayMoreDialog = true;
    }
}
