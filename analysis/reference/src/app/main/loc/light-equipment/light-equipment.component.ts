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
} from '@shared/service-proxies/service-proxies';
import { AppComponentBase } from '@shared/common/app-component-base';
import { appModuleAnimation } from '@shared/animations/routerTransition';
import { Table } from 'primeng/components/table/table';
import { Paginator } from 'primeng/components/paginator/paginator';
import { LazyLoadEvent } from 'primeng/components/common/lazyloadevent';
import { FileDownloadService } from '@shared/utils/file-download.service';
import * as moment from 'moment';
import { ActivatedRoute } from '@angular/router';
import { alarmTypes } from '@app/shared/dict/alarm';
import { ServicesLightService, ServicesControlService, SignalLimitDto, SignalLimitByLightDto } from '@shared/service-light/service-light';
import { LightControlComponent } from './light-control/light-control.component';
import { LightDeviceComponent } from './light-device/light-device.component';
import { SetSwitchComponent } from './set-switch/set-switch.component';
import {SelectItem} from '@node_modules/primeng/api';
// import {SelectItem} from '@node_modules/_primeng@7.1.3@primeng/api';
import { AppConsts } from '@shared/AppConsts';

@Component({
    selector: 'app-light-equipment',
    templateUrl: './light-equipment.component.html',
    styleUrls: ['./light-equipment.component.less'],
    encapsulation: ViewEncapsulation.None,
    animations: [appModuleAnimation()]
})
export class LightEquipmentComponent
    extends AppComponentBase
    implements OnInit, AfterViewInit, OnDestroy {
    @ViewChild('dataTable', { static: true }) dataTable: Table;
    @ViewChild('paginator', { static: true }) paginator: Paginator;
    @ViewChild('createOrEditLightControlModal', { static: true }) createOrEditLightControlModal: LightControlComponent;
    @ViewChild('createOrEditLightDeviceModal', { static: true }) createOrEditLightDeviceModal: LightDeviceComponent;
    @ViewChild('setSwitchModel', { static: true }) setSwitchModel: SetSwitchComponent;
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
    minGenerateTimeFilter: moment.Moment = moment().add(-7, 'days');
    skipCount = 0; // 页码，默认从0开始
    maxResultCount = 20; // 每页最多显示条数
    isLoading = true;
    isSearchList = false;
    editParams: UpdateAlarmContentDto = new UpdateAlarmContentDto();
    signalLimit:SignalLimitDto=new SignalLimitDto();
    signalLimitByLight:SignalLimitByLightDto=new SignalLimitByLightDto();
    loadTimer: any; // 加载数据定时器
    MAX_LOAD_TIME: number = 60 * 1000; // 定时刷新间隔
    showBrounds: Boolean;
    light: Object;
    aAlarmType: any[] = alarmTypes;
    aContronl: SelectItem[] = [];
    aEquipment: SelectItem[] = [];
    aEquipment1: SelectItem[] = [];
    aDistance:SelectItem[] = [];
    aTime:SelectItem[] = [];
    classGroup:SelectItem[] = [];
    classGroupControlTable:SelectItem[] = [];
    Distance:number;
    time:number;
    lightMac: string;
    lightMac1: string;
    // 控台选择过滤条件
    controlIDFilter = -1;
    visiblePwd: boolean;
    visiblePwd1: boolean;
    PermissionView=false;//只查看权限
    AllLightState=2;//0离线灯具 1在线灯具 2 全部灯具
    AllLightStateInfo: any;
    AllControlTableState=2;//0离线控台 1在线控台 2 全部控台
    AllStateInfoControlTable: any;
    constructor(
        injector: Injector,
        private _locAlarmsServiceProxy: LocAlarmsServiceProxy,
        private _alarmHistoriesServiceProxy: AlarmHistoriesServiceProxy,
        private _fileDownloadService: FileDownloadService,
        private activatedRoute: ActivatedRoute,
        private cd: ChangeDetectorRef,
        private _servicesLight: ServicesLightService,
        private _controlService: ServicesControlService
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
        this.showBrounds = abp.setting.get('AppConfig:CrossIsOpen') === 'true';
        let thisComponent = this;
        this.activatedRoute.queryParams.subscribe((queryParam) => {
            if ('index' in queryParam) {
                let index = queryParam['index'] ? queryParam['index'] : 0;
                if(index==0){
                    thisComponent.AllControlTableState = queryParam['state'] ? queryParam['state'] : 0;  
                    console.log(thisComponent.AllControlTableState);   
                    thisComponent.tabSelect(Number(0));
                }else{
                    thisComponent.AllLightState = queryParam['state'] ? queryParam['state'] : 0;               
                    thisComponent.tabSelect(Number(index));
                }
                

            } else {
                thisComponent.getControlTable();
            }
        });
        
        let classes=['全部灯具','离线灯具','在线灯具'];
        if(thisComponent.AllLightState==2){
            classes=['全部灯具','离线灯具','在线灯具'];
        }
        if(thisComponent.AllLightState==0){
            classes=['离线灯具','在线灯具','全部灯具'];
        }
        if(thisComponent.AllLightState==1){
            classes=['在线灯具','全部灯具','离线灯具'];
        }
        let result = [].concat(classes);
        // @ts-ignore
        if (result) {
            result.forEach((item) => {
                thisComponent.classGroup = [
                    ...thisComponent.classGroup,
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
        
        let controlclasses=['全部控台','离线控台','在线控台'];
        if(thisComponent.AllControlTableState==2){
            controlclasses=['全部控台','离线控台','在线控台'];
        }
        if(thisComponent.AllControlTableState==0){
            controlclasses=['离线控台','在线控台','全部控台'];
        }
        if(thisComponent.AllControlTableState==1){
            controlclasses=['在线控台','全部控台','离线控台'];
        }
        let controlresult = [].concat(controlclasses);
        // @ts-ignore
        if (controlresult) {
            controlresult.forEach((item) => {
                thisComponent.classGroupControlTable = [
                    ...thisComponent.classGroupControlTable,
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
    onChangeClass(event: any)
    {
        if(this.AllLightStateInfo.id=='离线灯具'){
            this.AllLightState=0;
        }
        if(this.AllLightStateInfo.id=='在线灯具'){
            this.AllLightState=1;
        }
        if(this.AllLightStateInfo.id=='全部灯具'){
            this.AllLightState=2;
        }
        this.tabSelect(Number(1));
    }
    onChangeClassControlTable(event: any)
    {
        if(this.AllStateInfoControlTable.id=='离线控台'){
            this.AllControlTableState=0;
        }
        if(this.AllStateInfoControlTable.id=='在线控台'){
            this.AllControlTableState=1;
        }
        if(this.AllStateInfoControlTable.id=='全部控台'){
            this.AllControlTableState=2;
        }
        this.tabSelect(Number(0));
    }
    ngAfterViewInit(): void {
        // let self = this;
        // self.loadTimer = setInterval(function () {
        //     self.reloadPage();
        // }, self.MAX_LOAD_TIME);
    }

    ngOnDestroy() {
        clearInterval(this.loadTimer);
        this.currentTabIdx = 0;
        // this._locAlarmSignalrService.disconnect();
    }
    



    tabSelect(index: number) {
        console.log(index);
        this.currentTabIdx = index;
        this.skipCount = 0;
        this.recordsHisTotal = 0;
        this.recordsHis = [];
        if (index === 0) {
            this.getControlTable();
        } else if (index === 1) {
            this.getAllLights();
            this.getAllControls();
            this.getLightSystemHistories();
            this.getAllDistance();
        }
    }
    // 全部删除
    displayPwd(value: boolean): void {
        this.visiblePwd = value;
    }
     // 全部删除
     displayPwd1(value: boolean): void {
        this.visiblePwd1= value;
    }
    /**
     * TODO 查询控台
     * @param event
     */
    getControlTable(event?: LazyLoadEvent) {
        this.maxResultCount = this.getTableViewMaxCount();
        if(this.maxResultCount<15)
        {
            this.maxResultCount=20;           
        }
        this.spinner.show();
        let self = this;
        self._controlService.getAll(
            self.AllControlTableState,
            self.skipCount,
            self.maxResultCount
        ).subscribe((res: any) => {
            // console.log(res);
            const { totalCount, items } = res;
            self.recordsHisTotal = totalCount;
            self.recordsHis = items;
            self.isSearchList = false;
            self.spinner.hide();
        });
    }
    // 照明设备查询
    getLightSystemHistories(event?: LazyLoadEvent) {
        // this.maxResultCount = this.getTableViewMaxCount();
        // if(this.maxResultCount<15)
        // {
        //     this.maxResultCount=20;           
        // }
        this.maxResultCount=20; 
        this.spinner.show();
        let self = this;
        self._servicesLight.getAllLight(
            self.AllLightState,
            self.skipCount,
            self.lightMac,
            self.maxResultCount,
            self.controlIDFilter,
            -1
        ).subscribe(res => {
            // @ts-ignore
            const { totalCount, items } = res;
            self.recordsHisTotal = totalCount;
            self.recordsHis = items;
            self.isSearchList = false;           
            self.spinner.hide();
        });
    }

    reloadPage(): void {
        if (this.currentTabIdx === 0) {
            this.getControlTable();
        } else if (this.currentTabIdx === 1) {
            this.getLightSystemHistories();
        } else {
            this.recordsHisTotal = 0;
            this.recordsHis.length = 0;
        }
    }
    deleteLocAlarmsHis(alarmHistory?: AlarmHistoryDto): void {
        this.message.confirm('', (isConfirmed) => {
            if (isConfirmed) {

            }
        });
    }
    deleteLight(lightInfo?: any): void {
        this.message.confirm('', (isConfirmed) => {
            if (isConfirmed) {
                this._servicesLight
                    .delete(lightInfo.id)
                    .subscribe(() => {
                        this.reloadPage();
                        this.pMessage.add({
                            severity: 'success',
                            key: 'tc',
                            summary: '删除成功',
                        });                        
                    });
            }
        });
    }
    // 查询报警
    searchLocAlarm(): void {
        this.skipCount = 0;
        this.isSearchList = true;
        this.getLightSystemHistories(null);
    }

    // 报警查询分页触发
    paginate(event: any): void {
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
    // 开关灯具设备
    openLight(event, record) {
        let self = this;
        let params = {
            'lightId': record.id,
            'brighting': record.brightness
        };
        self._servicesLight.editControl(params).subscribe(res => {
            // console.log(res);
            self.pMessage.add({ severity: 'success', key: 'tc', summary: '指令发送成功' });
        });
    }
    brightnessChange(event, item) {
        const { target } = event;
        let value = target.value;
        // console.log(value);
        let self = this;
        let params = {
            'lightId': item.id,
            'brighting': value
        };
        self._servicesLight.editControl(params).subscribe(res => {
            // console.log(res);
            self.pMessage.add({ severity: 'success', key: 'tc', summary: '指令发送成功' });
        });
    }
    getControlLight(event?: LazyLoadEvent) {
        this.getControlTable();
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
    getMapLabel(mapId: number) {
        if (mapId === -1) {
            return '--';
        } else {
            let map = this.getMap(mapId);
            return map ? map['name'] : '--';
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
    getLight(event: any) {
        if (event === 1) {
            this.getLightSystemHistories();
        }
    }
    toSetDistance(): void {        
        this.spinner.show();
        let self = this;
       self.signalLimit.Distance=self.Distance;
       self.signalLimit.MinuteInfo=self.time;
        self._servicesLight.CreateSignalLimit(
            self.signalLimit
        ).subscribe(res => {   
            
            self.pMessage.add({ severity: 'success', key: 'tc', summary: '感应距离设置成功！！' });
            self.spinner.hide();
            this.visiblePwd=false;
        });
      }
      toSetDistance1(): void {        
        this.spinner.show();
        let self = this;
       self.signalLimitByLight.Distance=self.Distance;
       self.signalLimitByLight.MinuteInfo=self.time;
       self.signalLimitByLight.LightMac=self.lightMac1;
        self._servicesLight.CreateSignalLimitByLight(
            self.signalLimitByLight
        ).subscribe(res => {   
            
            self.pMessage.add({ severity: 'success', key: 'tc', summary: '单灯感应距离设置成功！！' });
            self.spinner.hide();
            this.visiblePwd1=false;
        });
      }  
    getAllLights() {
        const _this = this;
        this.aEquipment = [];
        this.aEquipment1 = [];
        this._servicesLight.getAllByLightName('').subscribe(res => {
            let result = [].concat(res);
            // @ts-ignore
            if (result) {
                result.forEach((item) => {
                    _this.aEquipment = [
                        ..._this.aEquipment,
                        {
                            label:
                                item.lightName + '(' + item.lightAddress + ')',
                            value: {
                                id: item.id,
                                lightAddress: item.lightAddress,
                                labelName: item.lightAddress,
                            },
                        },
                    ];
                    _this.aEquipment1 = [
                        ..._this.aEquipment1,
                        {
                            label:
                                item.lightName + '(' + item.lightAddress + ')',
                            value: {
                                id: item.id,
                                lightAddress: item.lightAddress,
                                labelName: item.lightAddress,
                            },
                        },
                    ];
                });
            }
        });
    }
    getAllDistance(){
        this.aDistance = [];
        this.aDistance.push({label:'0.001m',value:0.001});
        this.aDistance.push({label:'0.5m',value:0.5});
        this.aDistance.push({label:'2m',value:2});
        this.aDistance.push({label:'3m',value:3});
        this.aDistance.push({label:'4m',value:4});
        this.aDistance.push({label:'5m',value:5});
        this.aDistance.push({label:'6m',value:6});
        this.aDistance.push({label:'8m',value:8});
        this.aDistance.push({label:'10m',value:10});
        this.aDistance.push({label:'12m',value:12});
        this.aDistance.push({label:'14m',value:14});
        this.aDistance.push({label:'20m',value:20});
        this.aTime = [];
        this.aTime.push({label:'1min',value:1});
        this.aTime.push({label:'3min',value:3});
        this.aTime.push({label:'5min',value:5});
        this.aTime.push({label:'10min',value:10});
    }
    getAllControls() {
        const _this = this;
        this.aContronl = [];
        this._controlService.getAllNoType().subscribe(res => {
            // console.log(res);
            let result = [].concat(res);
            // @ts-ignore
            if (result) {
                result.forEach((item) => {
                    _this.aContronl = [
                        ..._this.aContronl,
                        {
                            label:
                                item.controlTableName + '(' + item.controlTableAddress + ')',
                            value: {
                                id: item.id,
                                controlTableAddress: item.controlTableAddress,
                                labelName: item.controlTableAddress,
                            },
                        },
                    ];
                });
            }
        });
    }
 //感应距离
 onSelectDistance(event: any): void {
    const { value } = event;   
    if (value) {
        this.Distance = value;
    } else {
        this.Distance = -1;
    }
    console.log("Distance:"+this.Distance);
} 
 //感应时间
 onSelectTime(event: any): void {
    const { value } = event;   
    if (value) {
        this.time = value;
    } else {
        this.time = -1;
    }
    console.log("time:"+this.time);
}
 // 筛选标签
 onSelectMarker(event: any): void {
    const { value } = event;
    // console.log(value);
    if (value) {
        this.controlIDFilter = value['id'];
    } else {
        this.controlIDFilter = -1;
    }
    this.skipCount = 0;
    // this.isSearchList = true;
    this.getLightSystemHistories(null);
}
    // 筛选标签
    onSelectLight(event: any): void {
        const { value } = event;
        if (value) {
            this.lightMac = value['lightAddress'];
        } else {
            this.lightMac = '';
        }
        this.skipCount = 0;
        this.getLightSystemHistories(null);
    }
    // 筛选标签
    onSelectLight1(event: any): void {
        const { value } = event;
        if (value) {
            this.lightMac1 = value['lightAddress'];
        } else {
            this.lightMac1 = '';
        }   
        console.log(this.lightMac1);    
    }
}
