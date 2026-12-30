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
  Device4GControlServiceProxy,
  Device4GControlBindServiceProxy,
  SendBindMesDto,
  Device4GControlDto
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
    selector: 'app-Device4GControlRealData',
    templateUrl: './Device4GControlRealData.component.html',
    styleUrls: ['./Device4GControlRealData.component.less'],
    encapsulation: ViewEncapsulation.None,
    animations: [appModuleAnimation()],
})
export class Device4GControlRealDataComponent
    extends AppComponentBase
    implements OnInit, AfterViewInit, OnDestroy {
    @ViewChild('dataTable', { static: true }) dataTable: Table;
    @ViewChild('paginator', { static: true }) paginator: Paginator;
    currentTabIdx = 4;
    advancedFiltersAreShown = false;
    filterText = '';
    recordsHis: any[] = [];
    recordsHisTotal = 0;
     recordsHis1: any[] = [];
    recordsHisTotal1 = 0;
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
     isSearchList1 = false;  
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
     skipCount1 = 0; // 页码，默认从0开始
    maxResultCount1 = 20; // 每页最多显示条数
    Device4GControlRealDataList:SelectItem[] = [];
    allCardState=2;
    deviceMac='';
     deviceMac1='';
    // 全选标签
    markerCondition = {
        checkedAccountAll: false,
        checked: []
    };   
    constructor(
        injector: Injector,      
        private activatedRoute: ActivatedRoute,
        private cd: ChangeDetectorRef,     
        private _device4GControlService: Device4GControlServiceProxy,
        private _device4GControlBindService:Device4GControlBindServiceProxy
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
         if (this.currentTabIdx === 0) {
            let _this = this;
            _this.loadTimer = setInterval(function () {
                _this.reloadPage();
            }, _this.MAX_LOAD_TIME);
         }   
      
    }

    ngOnDestroy() {
        if (this.currentTabIdx === 0) {
          clearInterval(this.loadTimer);      
         }  
            
    }

    tabSelect(index: number) {
        this.currentTabIdx = index;
        this.skipCount = 0;
        this.recordsHisTotal = 0;
        this.recordsHis = [];
        this.initSearchParams();
        this.reloadPage();
    }   
    // 电焊机实时列表
    getDevice4GControlRealData(event?: LazyLoadEvent) { 
        let self = this;      
        self.maxResultCount = self.getTableViewMaxCount();
        if(self.maxResultCount<15)
        {
            self.maxResultCount=20;           
        }              
        this.spinner.show();
       
        self._device4GControlService.getAll(
            self.deviceMac,           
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
   
   // 电焊机历史绑定数据
    getDevice4GControlHistoryData(event?: LazyLoadEvent) { 
        let self = this;      
        self.maxResultCount = self.getTableViewMaxCount();
        if(self.maxResultCount<15)
        {
            self.maxResultCount=20;           
        }              
        this.spinner.show();
       
        self._device4GControlService.getAllByHistory(           
            self.minGenerateTimeFilter.hour(0).minute(0).second(0),
             self.maxGenerateTimeFilter.hour(23).minute(59).second(59),
            self.deviceMac1,           
            '',
            self.skipCount1,           
            self.maxResultCount1           
        ).subscribe(res => {
             console.log(res);
            // @ts-ignore
            const { totalCount, items } = res;
            self.recordsHisTotal1 = totalCount;
            self.recordsHis1 = items;
            self.isSearchList1 = false;           
             self.spinner.hide();
        });
    }
// 查询
    searchHis4GControl(): void {
        this.skipCount1 = 0;
        this.isSearchList1 = true;
        this.getDevice4GControlHistoryData(null);
    }
   // 导出
    importDevice4GControl(): void {
        let min_date = this.minGenerateTimeFilter.format('YYYY-MM-DD');
        let max_date = this.maxGenerateTimeFilter.format('YYYY-MM-DD');
        let uploadLink = AppConsts.remoteServiceBaseUrl + '/File/DownDeviceBindHistoryExcel' + '?MinGenerateTimeFilter=' + min_date + '&MaxGenerateTimeFilter=' + max_date;
        // console.log(uploadLink)
        let downloadA = document.createElement('a');
        downloadA.setAttribute('download', '');
        downloadA.setAttribute('href', uploadLink);
        downloadA.click();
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
            this.getAllDevice4GControl();  
            this.getDevice4GControlRealData();
        } 
         if (this.currentTabIdx === 1) {         
            this.getAllDevice4GControl();  
            this.getDevice4GControlHistoryData();
        } 
    }   
   

    // 查询分页触发
    paginate(event: any): void {
        console.log(event);       
        const { page } = event;
        this.skipCount = page;
        this.reloadPage();
    }
    paginate1(event: any): void {
        console.log(event);       
        const { page } = event;
        this.skipCount1 = page;
        this.reloadPage();
    }
    //查询绑定状态
   SearchState(device4GControlDto: Device4GControlDto): void { 
        var dto=new SendBindMesDto();
        dto.cardSN1=device4GControlDto.cardSN;
        dto.flag=8;
         this._device4GControlBindService.sendMes(dto)                                
            .subscribe(() => {                                      
                    this.notify.success('查询绑定状态指令下发成功！');											
            });        
    }
     //解除绑定状态
    RemoveDeviceCard(device4GControlDto: Device4GControlDto): void {   
            let name = device4GControlDto['deviceName'];
            this.message.confirm('确定要解除-' + name + '的绑定吗？', (isConfirmed) => {
                if (isConfirmed) {
                    var dto=new SendBindMesDto();
                    dto.cardSN1=device4GControlDto.cardSN;
                    dto.flag=7;
                    this._device4GControlBindService.sendMes(dto)                                
                        .subscribe(() => {                                      
                                this.notify.success('解除绑定成功！');											
                        });
                }
            });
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
        this.deviceMac = '';  
        this.deviceMac1 = '';      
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
   
    onSelectDevice(event: any): void {      
        if (this.currentTabIdx === 0){
            console.log(event);
            const { value } = event;
            if (value) {
                this.deviceMac = value['beasonSN'];
            } else {
                this.deviceMac = '';
            }
            this.skipCount = 0;
            this.getDevice4GControlRealData(null);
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
        this.getDevice4GControlRealData(null);
    }
    toFixed(electricityConsumption: any) {
        if (electricityConsumption) {
            return electricityConsumption.toFixed(3);
        }
        return electricityConsumption;
    }
    getAllDevice4GControl() {
        const _this = this;
        this.Device4GControlRealDataList = [];
        this._device4GControlService.getAll('','',0,10000).subscribe(res => {
        console.log(res.items);
            let result = [].concat(res.items);
            // @ts-ignore
            if (result) {
                result.forEach((item) => {
                    _this.Device4GControlRealDataList = [
                        ..._this.Device4GControlRealDataList,
                        {
                            label:
                                item.deviceName + '(' +item.beasonSN + ')',
                            value: {
                                id: item.id,
                                beasonSN: item.beasonSN,
                                deviceName: item.deviceName,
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

