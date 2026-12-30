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
    PagedResultDtoOfGetJinJieReportForViewDto,
    PagedResultDtoOfGetJinJieStaticForViewDto
} from '@shared/service-proxies/service-proxies';
import * as moment from 'moment';
import { AppConsts } from '@shared/AppConsts';
// import * as _ from 'lodash';

@Component({
    selector: 'app-reportInfo',
    templateUrl: './reportInfo.component.html',
    styleUrls: ['./reportInfo.component.less'],
    styles: [`
        :host >>> .ui-dialog .ui-dialog-content {
            height: 200px;
          }
    `]
})
export class ReportInfoComponent
    extends AppComponentBase
    implements OnInit, AfterViewInit, OnDestroy {     
     minGenerateTimeFilter: any = moment().set({
        hour: 0,
        minute: 0,
    }); 
    maxGenerateTimeFilter: any = moment().set({
        hour: 0,
        minute: 0,
    });
    startTime: any = moment().add(-1, 'days').set({
        hour: 0,
        minute: 0,
    }).format('HH:mm'); 
    endTime: any = moment().add(-1, 'days').set({
        hour: 23,
        minute: 59,
    }).format('HH:mm');    

    // momentTime: any = moment().add(-1, 'days').set({
    //     hour: 0,
    //     minute: 0,
    // }).format('HH:00');   
    alarmTypeFilter = -1;
    selectMac = '';
    selectClassInfo='';
    uploadUrl: string;
    currentTabIdx = 1;
    markers: SelectItem[] = [];
    classGroup: SelectItem[] = [];
    selectedMarker: any;
    selectedClass: any;
    skipCount = 0;
    maxResultCount = 20;
    department='';
    departmentId=-1;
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
    titleDialog = '经过区域';
    contentDialog: any;

    ngOnInit() {      
        this.getTreeDataFromServer();
        //this.getAttendanceHistories();
        this.getStaticByJinJie();
        let _this=this;

        let classes=['全天','早(8:00到16:00)','中(16:00到24:00)','晚(0:00到8:00)'];
        let result = [].concat(classes);
        // @ts-ignore
        if (result) {
            result.forEach((item) => {
                _this.classGroup = [
                    ..._this.classGroup,
                    {
                        label:
                            item,
                        value: {
                            id: item                           
                        },
                    },
                ];
            });
        }
    }
    ngAfterViewInit() {        
    }
    ngOnDestroy() {
      
    }
    getAttendanceHistories() {
        let self = this;
        self.spinner.show();
        this.maxResultCount = this.getTableViewMaxCount();
        if( this.maxResultCount<20)
        {
            this.maxResultCount=20;            
        }
        let queryBeginTime = moment(self.minGenerateTimeFilter).set({
            hour: parseInt(self.startTime.split(':')[0]),
            minute: parseInt(self.startTime.split(':')[1]),
            second: 0,
        });
        let queryEndTime = moment(self.minGenerateTimeFilter).set({
            hour: parseInt(self.endTime.split(':')[0]),
            minute: parseInt(self.endTime.split(':')[1]),
            second: 0,
        });
        console.log(queryBeginTime);
        console.log(queryEndTime);
        this._attendanceServiceProxy
            .getAllByJinJie(
                self.selectMac,
                queryEndTime,
                queryBeginTime,
                this.departmentId,
                '',
                self.skipCount,
                self.maxResultCount
            )
            .subscribe((result: PagedResultDtoOfGetJinJieReportForViewDto) => {
                // console.log(result)
                self.totalRecordsCount = result.totalCount;
                self.recordsHis = result.items;
                self.spinner.hide();
                self.isSearchList = false;
            });
    }
    getStaticByJinJie() {
        let self = this;
        self.spinner.show();
        this.maxResultCount = this.getTableViewMaxCount();
        if( this.maxResultCount<20)
        {
            this.maxResultCount=20;            
        }  
        let queryBeginTime = moment(self.minGenerateTimeFilter).set({
            hour: parseInt(self.startTime.split(':')[0]),
            minute: parseInt(self.startTime.split(':')[1]),
            second: 0,
        });
        let queryEndTime = moment(self.minGenerateTimeFilter).set({
            hour: parseInt(self.endTime.split(':')[0]),
            minute: parseInt(self.endTime.split(':')[1]),
            second: 0,
        });       
        this._attendanceServiceProxy
            .getAllStaticByJinJie(
                self.selectMac,
                queryEndTime,
                queryBeginTime,
                this.departmentId,
                '',
                self.skipCount,
                self.maxResultCount
            )
            .subscribe((result: PagedResultDtoOfGetJinJieStaticForViewDto) => {
                // console.log(result)
                self.totalRecordsCount = result.totalCount;
                self.recordsHis = result.items;
                self.spinner.hide();
                self.isSearchList = false;
            });
    }
    UpdateData(result){
        return parseInt((result/60).toString());
    }
     // 获取选择的组织/人员
     getSelectNode(result) {
        console.log(result);
        console.log(result.data.id);
        console.log(result.data.displayName);
        this.department = result.data.displayName;
        this.departmentId = result.data.id;
    }
    fetchArrend() {
        this.skipCount = 0;
        this.isSearchList = true;
        if (this.currentTabIdx === 1) {
            this.getStaticByJinJie(); 
        } else if (this.currentTabIdx === 2) {
            this.getAttendanceHistories();
        }
    }
    formatDate(value: number) {
        return String(value).replace(/^(\d{4})(\d{2})(\d{2})$/, '$1-$2-$3');
    }
    onChange(event: any) {
        this.selectMac = this.selectedMarker.macaddr;
    }
    onChangeClass(event: any) {
        // console.log(event);
        // console.log(this.selectedClass.id);
        if(this.selectedClass.id=='早(8:00到16:00)'){
            this.startTime=moment().add(-1, 'days').set({
                hour: 8,
                minute: 1,
            }).format('HH:mm'); 
            this.endTime=moment().add(-1, 'days').set({
                hour: 16,
                minute: 0,
            }).format('HH:mm'); 
        }else if(this.selectedClass.id=='中(16:00到24:00)'){
            this.startTime=moment().add(-1, 'days').set({
                hour: 16,
                minute: 1,
            }).format('HH:mm'); 
            this.endTime=moment().add(-1, 'days').set({
                hour: 23,
                minute: 59,
            }).format('HH:mm'); 

        }else if(this.selectedClass.id=='晚(0:00到8:00)'){
            this.startTime=moment().add(-1, 'days').set({
                hour: 0,
                minute: 0,
            }).format('HH:mm'); 
            this.endTime=moment().add(-1, 'days').set({
                hour: 8,
                minute: 0,
            }).format('HH:mm'); 
        }
        this.selectClassInfo = this.selectedClass;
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
       // self.getAttendanceHistories();
    }
    // 分页查询
    paginate(event: any) {
        const { page } = event;
        this.skipCount = page;
        this.getAttendanceHistories();
        
    }

    importAttendHistories() {
        let self = this;
        let queryBeginTime = moment(self.minGenerateTimeFilter).set({
            hour: parseInt(self.startTime.split(':')[0]),
            minute: parseInt(self.startTime.split(':')[1]),
            second: 0,
        }).format('YYYY-MM-DD HH:mm:ss');
        let queryEndTime = moment(self.minGenerateTimeFilter).set({
            hour: parseInt(self.endTime.split(':')[0]),
            minute: parseInt(self.endTime.split(':')[1]),
            second: 0,
        }).format('YYYY-MM-DD HH:mm:ss');
        this.uploadUrl =
            AppConsts.remoteServiceBaseUrl +
            '/File/DownExcelForJinJieReport?MinGenerateTimeFilter=' +
            queryBeginTime +
            '&MaxGenerateTimeFilter=' +
            queryEndTime+'&Filter='+self.selectMac+'&DepartmentId='+self.departmentId;
        let downloadA = document.createElement('a');
        downloadA.setAttribute('download', '');
        downloadA.setAttribute('href', this.uploadUrl);
        downloadA.click();
    }
    importStaticForJinJieReport() {
        let self = this;
        let queryBeginTime = moment(self.minGenerateTimeFilter).set({
            hour: parseInt(self.startTime.split(':')[0]),
            minute: parseInt(self.startTime.split(':')[1]),
            second: 0,
        }).format('YYYY-MM-DD HH:mm:ss');
        let queryEndTime = moment(self.minGenerateTimeFilter).set({
            hour: parseInt(self.endTime.split(':')[0]),
            minute: parseInt(self.endTime.split(':')[1]),
            second: 0,
        }).format('YYYY-MM-DD HH:mm:ss');
        this.uploadUrl =
            AppConsts.remoteServiceBaseUrl +
            '/File/DownExcelStaticForJinJieReport?MinGenerateTimeFilter=' +
            queryBeginTime +
            '&MaxGenerateTimeFilter=' +
            queryEndTime+'&Filter='+self.selectMac+'&DepartmentId='+self.departmentId;
        let downloadA = document.createElement('a');
        downloadA.setAttribute('download', '');
        downloadA.setAttribute('href', this.uploadUrl);
        downloadA.click();
    }
    tabSelect(index: number) {
        this.currentTabIdx = index;
        this.skipCount = 0;       
        this.initSearchParams();
        this.reloadPage();
    }
    reloadPage(): void {
        
        //初始化页面   
        if (this.currentTabIdx === 1) {
            this.getStaticByJinJie(); 
        } else if (this.currentTabIdx === 2) {
            this.getAttendanceHistories();
        }
    }
    initSearchParams() {
       //初始化页面       
    //    if (this.currentTabIdx === 1) {
           
    //     } else if (this.currentTabIdx === 2) {
        
    //     }       
        this.recordsHis = [];
        this.totalRecordsCount = 0;
        this.spinner.hide();
        this.isSearchList = false;

    }
    // 显示更多信息窗口
    showMore(record: any) {
        if (!record.anyWhereInfo) {
            return;
        }
        // console.log(record.leaveInterval);
        let aLeaveInterval = record.anyWhereInfo.split('|');
        // console.log(aLeaveInterval);
        let result = [];
        let sTime = [];
        let aLen = aLeaveInterval.length;
         //console.log(aLen);
        if (aLen >= 2) {
            for (let i = 0; i < aLen; i++) {
                sTime = [];
                let item = aLeaveInterval[i];
                sTime.push(item);
                result.push(sTime);
                // if (i === 0) {
                //     continue;
                // }
                // // result.push([item, aLeaveInterval[i+1]])
                // if (sTime.length === 2) {
                //     result.push(sTime);
                //     sTime = [];
                // }
                // if (i === aLen - 1 && sTime.length === 1) {
                //     result.push(sTime);
                // }
            }
        } else {
            result = [aLeaveInterval];
        }
        // console.log(result);
        this.contentDialog = result;
        this.displayMoreDialog = true;
    }
}
