import {
    Component,
    OnInit,
    Injector,
    OnDestroy,
    ViewChild,
    AfterViewInit,
} from '@angular/core';
import { AppComponentBase } from '@shared/common/app-component-base';
import { Router,ActivatedRoute } from '@angular/router';
import { SelectItem } from 'primeng/api';
import { HttpClient } from '@angular/common/http';
import { finalize } from 'rxjs/operators';
import { FileUpload } from 'primeng/primeng';
import {
    AttendanceServiceProxy,
    PagedResultDtoOfGetAttendanceForViewDto,
    CustomerManageServiceProxy,
    CustomerDto,
    PagedResultDtoOfCustomerDto
} from '@shared/service-proxies/service-proxies';
import * as moment from 'moment';
import { AppConsts } from '@shared/AppConsts';
import { List } from 'lodash';
// import * as _ from 'lodash';

@Component({
    selector: 'app-customerManager',
    templateUrl: './customerManager.component.html',
    styleUrls: ['./customerManager.component.less'],
    styles: [`
        :host >>> .ui-dialog .ui-dialog-content {
            height: 200px;
          }
    `]
})
export class customerManagerComponent
    extends AppComponentBase
    implements OnInit, AfterViewInit, OnDestroy {
    @ViewChild('ExcelFileUpload', { static: true })
    IniFileUpload: FileUpload;
    // maxGenerateTimeFilter: any = moment();
    minGenerateTimeFilter: any = moment().add(0, 'days').set({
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
        private _attendanceServiceProxy: AttendanceServiceProxy,
        public router: Router,
        private _httpClient: HttpClient,
        private _CustomerManageServiceProxy:CustomerManageServiceProxy
    ) {
       
        super(injector);
        this.uploadUrl =
        AppConsts.remoteServiceBaseUrl + '/File/ImportMacAndRFID';
    }
    recordsHis: any[] = [];
    totalRecordsCount = 0;
    loadTimer: any; // 加载数据定时器
    MAX_LOAD_TIME: number = 60 * 1000; // 定时刷新间隔
    isSearchList: boolean;
    displayMoreDialog: boolean;
    titleDialog = '脱岗时间段';
    contentDialog: any;
    isImport = false;

    ngOnInit() {   
        this.getAllCustomers();   
        this.getCustomerHistories();       
    }
    ngAfterViewInit() {
        let self = this;
        self.loadTimer = setInterval(function () {
            self.getCustomerHistories();
        }, self.MAX_LOAD_TIME);
    }
    ngOnDestroy() {
        clearInterval(this.loadTimer);
    }
    onUploadiniError(): void {
        this.pMessage.add({
            severity: 'error',
            key: 'tc',
            summary: '导入失败',
        });
        // this.notify.error(this.l('导入失败'));
    }
    getCustomerHistories() {
        let self = this;
        self.spinner.show();
        this.maxResultCount = this.getTableViewMaxCount();       
        if(this.maxResultCount<15)
        {
            this.maxResultCount=20;           
        }
        this._CustomerManageServiceProxy
            .getAll(
                self.selectMac,
                self.minGenerateTimeFilter,               
                '',
                self.skipCount,
                self.maxResultCount
            )
            .subscribe((result: PagedResultDtoOfCustomerDto) => {
                console.log(result);
                self.totalRecordsCount = result.totalCount;
                self.recordsHis = result.items;
                self.spinner.hide();
                self.isSearchList = false;
            });
    }
    //查看轨迹
    checkTrace(data:any){
        console.log(data.mac);
        console.log(data.bindTime);
        console.log(data.leaveTime);
        if(data.mac==undefined){
            alert('暂无轨迹');
        }else{
            let bindTime=new Date();
            let leaveTime=new Date();
            if(data.leaveTime==null){
                // 将字符串转换为Date对象
                const bindTimeDate = new Date(data.bindTime);
                bindTime=new Date(bindTimeDate.getTime());
                // 获取小时数
                const hours = bindTimeDate.getHours();               
                // 判断小时数是否小于12
                if (hours < 12) {
                     // 如果小于12，设置leaveTime为当天的12点
                    const leaveTimeDate = new Date(bindTimeDate);
                    leaveTimeDate.setHours(12, 0, 0, 0); // 设置为12点，分钟、秒和毫秒都设置为0
                    // 将时间转换为UTC+8
                    leaveTime = new Date(leaveTimeDate.getTime());
                }else{
                    // 如果大于12，设置leaveTime为当天的12点
                    const leaveTimeDate = new Date(bindTimeDate);
                    leaveTimeDate.setHours(23, 0, 0, 0); // 设置为18点，分钟、秒和
                    // 将时间转换为UTC+8
                    leaveTime = new Date(leaveTimeDate.getTime());
                }
            }else{
                bindTime=new Date(data.bindTime);
                leaveTime=new Date(data.leaveTime);
                // 添加5分钟
                leaveTime.setMinutes(leaveTime.getMinutes() + 5);
            }
            console.log(moment(bindTime));
            console.log(moment(leaveTime));         
            this.router.navigate(['/app/main/loc/history'], {
                queryParams: {
                    mac: data.mac,
                    markName:data.personName,
                    startTime:moment(bindTime),
                    endTime:moment(leaveTime),
                    identityCardId:data.identityCardId,
                    personName:data.personName,
                    bindTime:data.bindTime
                },
            });
        }
    }
    // 导入前判断是否已经导入过组织机构，否则提示阻止
    importMacAndRFID(data: { files: File }): void {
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
   
    fetchArrend() {
        this.skipCount = 0;
        this.isSearchList = true;
        this.getCustomerHistories();
    }
    formatDate(value: number) {
        return String(value).replace(/^(\d{4})(\d{2})(\d{2})$/, '$1-$2-$3');
    }
    onChange(event: any) {
        this.selectMac = this.selectedMarker.macaddr;
    }
    private getAllCustomers(): void {
        let self = this; 
        self.markers=[]; 
        console.log(self.minGenerateTimeFilter); 
        this._CustomerManageServiceProxy
            .getAll(
                '',
                self.minGenerateTimeFilter,               
                '',
                0,
                10000
            )
            .subscribe((result: PagedResultDtoOfCustomerDto) => {
                result.items.forEach((item) => {
                    self.markers = [
                        ...self.markers,
                        {
                            label:
                                item.personName +
                                '(' +
                                item.bindTime +
                                ')',
                            value: {
                                id: item.rfidId,
                                macaddr: item.bindTime,
                                labelName: item.personName,
                            },
                        },
                    ];
                });
            });   
        
        self.markers = [
            {
                label: '全部',
                value: { id: null, macaddr: '', labelName: '全部' },
            },
            ...self.markers,
        ];
        console.log(self.markers);
        self.getCustomerHistories();
    }
    onChangeTime(){
        console.log('1111111111111111111111111');
        setTimeout(() => {
            this.getAllCustomers();
        }, 1500); 
       
    }
    // 分页查询
    paginate(event: any) {
        const { page } = event;
        this.skipCount = page;
        this.getCustomerHistories();
    }

    
   
}
