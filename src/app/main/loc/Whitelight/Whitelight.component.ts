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
import { ServicesLightService, ServicesControlService, SignalLimitDto } from '@shared/service-light/service-light';
import {SelectItem} from '@node_modules/primeng/api';
//import {SelectItem} from '@node_modules/_primeng@7.1.3@primeng/api';
import { AppConsts } from '@shared/AppConsts';
import { HttpClient } from '@angular/common/http';
import { finalize } from 'rxjs/operators';
import { FileUpload } from 'primeng/primeng';

@Component({
    selector: 'app-Whitelight',
    templateUrl: './Whitelight.component.html',
    styleUrls: ['./Whitelight.component.less'],
    encapsulation: ViewEncapsulation.None,
    animations: [appModuleAnimation()]
})
export class WhitelightComponent
    extends AppComponentBase
    implements OnInit, AfterViewInit, OnDestroy {
    @ViewChild('dataTable', { static: true }) dataTable: Table;
    @ViewChild('paginator', { static: true }) paginator: Paginator;
    @ViewChild('ExcelFileUpload', { static: true })
    IniFileUpload: FileUpload;
    
    currentTabIdx = 0;
    uploadUrl: string;
    uploadUrlUWB: string;
    uploadUrlUWBAndLight: string;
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
    loadTimer: any; // 加载数据定时器
    MAX_LOAD_TIME: number = 60 * 1000; // 定时刷新间隔
    showBrounds: Boolean;
    light: Object;
    aAlarmType: any[] = alarmTypes;
    aContronl: SelectItem[] = [];
    aEquipment: SelectItem[] = [];
    aDistance:SelectItem[] = [];
    aTime:SelectItem[] = [];
    Distance:number;
    time:number;
    lightMac: string;
    uploadLink: string = AppConsts.lightServiceBaseUrl + '/File/DownWhiteLightExcel';
    isImport = false;
    // 控台选择过滤条件
    controlIDFilter = -1;
    visiblePwd: boolean;
    constructor(
        injector: Injector,
        private _locAlarmsServiceProxy: LocAlarmsServiceProxy,
        private _alarmHistoriesServiceProxy: AlarmHistoriesServiceProxy,
        private _fileDownloadService: FileDownloadService,
        private activatedRoute: ActivatedRoute,
        private cd: ChangeDetectorRef,
        private _httpClient: HttpClient,
        private _servicesLight: ServicesLightService,
        private _controlService: ServicesControlService
    ) {
        super(injector);
        this.uploadUrl =
            AppConsts.lightServiceBaseUrl + '/File/ImportWhiteListLight';
        this.uploadUrlUWB =
            AppConsts.lightServiceBaseUrl + '/File/ImportLightPosition';
        this.uploadUrlUWBAndLight =
            AppConsts.lightServiceBaseUrl + '/File/ImportUWBAndLightMac';
    }

    ngOnInit() {
        this.showBrounds = abp.setting.get('AppConfig:CrossIsOpen') === 'true';
        let thisComponent = this;
        thisComponent.getAllWhiteLight();
    }

    ngAfterViewInit(): void {
        
    }

    ngOnDestroy() {
       
    }
    



    tabSelect(index: number) {
        console.log(index);
        this.currentTabIdx = index;
        this.skipCount = 0;
        this.recordsHisTotal = 0;
        this.recordsHis = [];
        if (index === 0) {
            this.getControlTable();
        } 
    }
    // 全部删除
    displayPwd(): void {
        console.log(221312);
        this.message.confirm('确定要全部删除吗？', (isConfirmed) => {
            if (isConfirmed) {
                this._servicesLight
                                .DeleteAllByNoParamter()
                                .subscribe(() => {
                                        this.reloadPage();
                                        this.notify.success(this.l('SuccessfullyDeleted'));                                        
                                });
                }
        });
    }
    
    // 导入
    importLocationMarker(data: { files: File }): void {
        const formData: FormData = new FormData();
        const file = data.files[0];
        formData.append('file', file, file.name);        
        this.isImport = true;
        this._httpClient
            .post<any>(this.uploadUrl, formData)
            .pipe(finalize(() =>{
                this.IniFileUpload.clear();                
            } ))
            .subscribe((response) => {
                if (response.success) {
                    this.pMessage.add({
                        severity: 'success',
                        key: 'tc',
                        summary: response.result.returnValue,
                    });                    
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
    onUploadiniError(): void {
        this.pMessage.add({
            severity: 'error',
            key: 'tc',
            summary: '导入失败',
        });
        // this.notify.error(this.l('导入失败'));
    }
    //同步灯具位置
    UpdateLightPosition():void{
        this.message.confirm('确定要同步灯具位置吗？', (isConfirmed) => {
            if (isConfirmed) {
                this._servicesLight
                                .UpdateLightPosition()
                                .subscribe(() => {                                       
                                        this.notify.success('同步成功');                                        
                                });
                }
        });
    }
    // 导入基站和灯具关系表
    importUWBAndLight(data: { files: File }): void {
        const formData: FormData = new FormData();
        const file = data.files[0];
        formData.append('file', file, file.name);        
        this.isImport = true;
        this._httpClient
            .post<any>(this.uploadUrlUWBAndLight, formData)
            .pipe(finalize(() =>{
                this.IniFileUpload.clear();                
            } ))
            .subscribe((response) => {
                if (response.success) {
                    this.pMessage.add({
                        severity: 'success',
                        key: 'tc',
                        summary: response.result.returnValue,
                    });                    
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
    onUWBAndLightError(): void {
        this.pMessage.add({
            severity: 'error',
            key: 'tc',
            summary: '导入失败',
        });        
    }
    //导入基站位置
    importUWBPosition(data: { files: File }): void {
		// this.isImport = true;
		let self = this;
		this.spinner.show();
		const formData: FormData = new FormData();
		const file = data.files[0];
		formData.append('file', file, file.name);
		this._httpClient
			.post<any>(self.uploadUrlUWB, formData)
			.pipe(finalize(() => self.IniFileUpload.clear()))
			.subscribe((response) => {
				if (response.success) {
					self.notify.success('导入成功');					
				} else if (response.error != null) {
					self.pMessage.add({ severity: 'error', key: 'tc', summary: '导入失败' + response.error.message });
				}
				// this.isImport = false;
				self.spinner.hide();
			});
	}
	onUWBPositionError(): void {
		this.pMessage.add({ severity: 'error', key: 'tc', summary: '导入失败' });
		// this.notify.error('导入失败!');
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
            2,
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
    // 白名单
    getAllWhiteLight(event?: LazyLoadEvent) {       
        this.maxResultCount = this.getTableViewMaxCount();
        if(this.maxResultCount<15)
        {
            this.maxResultCount=20;           
        }
        this.spinner.show();
        let self = this;
        self._servicesLight.getAllWhiteLight(
            self.skipCount,           
            self.maxResultCount,           
        ).subscribe(res => {
            // @ts-ignore
           
            const { totalCount, items } = res;
            self.recordsHisTotal = totalCount;
            self.recordsHis = items;
            self.isSearchList = false; 
            console.log(items);        
            self.spinner.hide();
        });
    }
    importMarkers() {
        let downloadA = document.createElement('a');
        downloadA.setAttribute('download', '');
        downloadA.setAttribute('href', this.uploadLink);
        downloadA.click();
    }
    reloadPage(): void {
        if (this.currentTabIdx === 0) {
            this.getAllWhiteLight();
        } 
    }
    deleteLocAlarmsHis(alarmHistory?: AlarmHistoryDto): void {
        this.message.confirm('', (isConfirmed) => {
            if (isConfirmed) {

            }
        });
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
    getAllLights() {
        const _this = this;
        this.aEquipment = [];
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
       
    }

}
