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
    DeviceCardServiceProxy,
    DeviceCardRealDataDto,
    DeviceRealDataServiceProxy
} from '@shared/service-proxies/service-proxies';
import { AppComponentBase } from '@shared/common/app-component-base';
import { appModuleAnimation } from '@shared/animations/routerTransition';
import { Table } from 'primeng/components/table/table';
import { Paginator } from 'primeng/components/paginator/paginator';
import { LazyLoadEvent } from 'primeng/components/common/lazyloadevent';
import { FileDownloadService } from '@shared/utils/file-download.service';
import * as moment from 'moment';
import { ActivatedRoute } from '@angular/router';




import {BsDatepickerConfig } from 'ngx-bootstrap/datepicker';

import { lightAlarmType } from '@app/shared/dict/alarm';
import * as echarts  from 'echarts';

import { AppConsts } from '@shared/AppConsts';
import { PrimengTableHelper } from 'shared/helpers/PrimengTableHelper';
import { isNgTemplate } from '@angular/compiler';
import {SelectItem} from 'primeng/api';
@Component({
    selector: 'app-DeviceCardRealData',
    templateUrl: './DeviceCardRealData.component.html',
    styleUrls: ['./DeviceCardRealData.component.less'],
    encapsulation: ViewEncapsulation.None,
    animations: [appModuleAnimation()],
})
export class DeviceCardRealDataComponent
    extends AppComponentBase
    implements OnInit, AfterViewInit, OnDestroy {
    @ViewChild('dataTable', { static: true }) dataTable: Table;
    @ViewChild('paginator', { static: true }) paginator: Paginator;
    currentTabIdx = 4;
    advancedFiltersAreShown = false;
    filterText = '';
    recordsHis: any[] = [];
    recordsHisTotal = 0;
    alarmTypeFilter = -1;
    maxBeginTimeFilter: moment.Moment;
    minBeginTimeFilter: moment.Moment;
    minGenerateTimeFilter: any = moment().add(-1, 'days').set({
        hour: 8,
        minute: 0,
    });
    maxGenerateTimeFilter: any = moment().add(0, 'days').set({
        hour: 8,
        minute: 0,
    });
   
    lightMaxResultCount = 20; // 灯具监控界面每页最多显示条数
    predefinedRecordsCountPerPage = [20, 25, 50, 100, 250, 500];
    primengTableHelperEquipment = new PrimengTableHelper();
    isLoading = true;
    isSearchList = false;    
    loadTimer: any; // 加载数据定时器
    MAX_LOAD_TIME: number = 10 * 1000; // 定时刷新间隔
    showBrounds: Boolean;
    light: Object;
    maxDate: Date = new Date();
    public bsRangeConfig: Partial<BsDatepickerConfig> = new BsDatepickerConfig();
    bsInlineRangeValue: Date[];
    lightName: string;
    aAlarmType: any[] = lightAlarmType;     
    IsOpenControlAuthority=false;//是否拥有控制权限   
    PermissionView=false;//只查看权限


    skipCount = 0; // 页码，默认从0开始
    maxResultCount = 20; // 每页最多显示条数
    CardRealDataList:SelectItem[] = [];
    allCardState=2;
    cardMac='';
    // 全选标签
    markerCondition = {
        checkedAccountAll: false,
        checked: []
    };   
    constructor(
        injector: Injector,      
        private activatedRoute: ActivatedRoute,
        private cd: ChangeDetectorRef,
        private _deviceCardService: DeviceCardServiceProxy,
        private _deviceRealDataService: DeviceRealDataServiceProxy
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
        this.tabSelect(0); 
        const _this = this;       
        //首页跳转    
        this.activatedRoute.queryParams.subscribe((queryParam) => {
           
        });       
    }

    ngAfterViewInit(): void {       
        let _this = this;
        _this.loadTimer = setInterval(function () {
            _this.reloadPage();
        }, _this.MAX_LOAD_TIME);
    }

    ngOnDestroy() {
        clearInterval(this.loadTimer);          
    }

    tabSelect(index: number) {
        this.currentTabIdx = index;
        this.skipCount = 0;
        this.recordsHisTotal = 0;
        this.recordsHis = [];
        this.initSearchParams();
        this.reloadPage();
    }
    getCurrentState(index: number){
        if(index==1){
            return '入网申请';
        }else if(index==2){
            return '静止休眠预告';
        }else if(index==3){
            return '低电休眠预警';
        }else if(index==4){
            return '退网预告';
        }else if(index==5){
            return '按键报警';
        }else if(index==6){
            return '下行报警';
        }else if(index==7){
            return '超距报警';
        }else if(index==8){
            return '距离过近';
        }else if(index==9){
            return '测距失败';
        }else if(index==10){
            return '测距正常';
        }else{
            return '未知';
        }
    }
    // 照明设备查询
    getCardRealData(event?: LazyLoadEvent) { 
        let self = this;      
        self.maxResultCount = self.getTableViewMaxCount();
        if(self.maxResultCount<15)
        {
            self.maxResultCount=20;           
        }              
        this.spinner.show();
       
        self._deviceRealDataService.getAllList(
            self.cardMac,
            self.allCardState,
            '',
            self.skipCount,           
            self.maxResultCount           
        ).subscribe(res => {
             console.log(res);
            // @ts-ignore
            const { totalCount, items } = res;
            self.recordsHisTotal = totalCount;
            self.recordsHis = items;
            self.isSearchList = false;           
             self.spinner.hide();
        });
    }
   
   

    
    reloadPage(): void {        
        //初始化页面
        this.markerCondition.checkedAccountAll=false;
        this.markerCondition.checked=[];
        this.spinner.show();
        this.maxResultCount = this.getTableViewMaxCount();
        if(this.maxResultCount<15)
        {
            this.maxResultCount=20;           
        }
        if (this.currentTabIdx === 0) {         
            this.getAllCardList();  
            this.getCardRealData();
        } 
    }   
   

    // 查询分页触发
    paginate(event: any): void {
        console.log(event);       
        const { page } = event;
        this.skipCount = page;
        this.reloadPage();
    }

    formatTime(time: string): string {
        let dateTime = moment(time);
        let current = dateTime.format('YYYY/MM/DD HH:mm:ss');
        if (current === '0001/01/01 00:00:00') {
            return '--';
        }
        return current;
    }
    // 刷新
    toReplay() {
        this.initSearchParams();     
        this.tabSelect(this.currentTabIdx);
    }
    initSearchParams() {      
        this.cardMac = '';       
    }
   
    // 根据id查询组织名称
    getDepartmentLabel(pid: number) {
        if (pid === -1) {
            return '--';
        } else {
            let department = this.getDepartment(pid);
            return department ? department['displayName'] : '--';
        }
    }   
    getMarkerLabel(mid: number) {
        mid = Number(mid);
        if (!mid || mid === -1) {
            return '--';
        } else {
            let marker = this.getMarker(mid);
            return marker ? marker['displayName'] : '--';
        }
    }
    
  
    saveSwitch() {
        this.reloadPage();
    }
  
    
    search() {
        this.reloadPage();
    }
   
    //行选触发事件 
    checkedBoxChanged(event: any) {      
        
        const { checkedAccountAll } = this.markerCondition;      
        if (event['number']===undefined) {
            let aChecked = this.primengTableHelper.records.map((item) => {
                item.checked = checkedAccountAll;
                return item.id;
            });           
            this.markerCondition.checked = checkedAccountAll ? aChecked : [];
        } else {
            let mid = event.id;
            let exit = this.markerCondition.checked.indexOf(mid);
            if (exit === -1) {
                this.markerCondition.checked.push(mid);
            } else {
                this.markerCondition.checked.splice(exit, 1);
            }
        }
        console.log(this.markerCondition.checked)
    }

   
  
   
    formatDay(date: string) {
        if (!date) { return '--'; }
        return moment(String(date)).format('YYYY-MM-DD');
    }
   
    onSelectCard(event: any): void {
        //灯具监控
        if (this.currentTabIdx === 0){
            console.log(event);
            const { value } = event;
            if (value) {
                this.cardMac = value['cardSN'];
            } else {
                this.cardMac = '';
            }
            this.skipCount = 0;
            this.getCardRealData(null);
        }
    }
    onPageInfo(event: any): void {
        console.log(event);
        const { value } = event;
        if (value) {
            this.lightMaxResultCount = value['id'];
        } else {
            this.lightMaxResultCount=20;
        }
        this.getCardRealData(null);
    }
    toFixed(electricityConsumption: any) {
        if (electricityConsumption) {
            return electricityConsumption.toFixed(3);
        }
        return electricityConsumption;
    }
    getAllCardList() {
        const _this = this;
        this.CardRealDataList = [];
        this._deviceCardService.getAll('','',0,10000).subscribe(res => {
        console.log(res.items);
            let result = [].concat(res.items);
            // @ts-ignore
            if (result) {
                result.forEach((item) => {
                    _this.CardRealDataList = [
                        ..._this.CardRealDataList,
                        {
                            label:
                                item.deviceCardDto.cardName + '(' +item.deviceCardDto.cardSN + ')',
                            value: {
                                id: item.deviceCardDto.id,
                                cardSN: item.deviceCardDto.cardSN,
                                cardName: item.deviceCardDto.cardName,
                            },
                        },
                    ];
                });
            }
        });
    }
    flex(value: any) {
        if (value) {
            return value.toFixed(2);
        } else {
            return '--';
        }
    }
}

