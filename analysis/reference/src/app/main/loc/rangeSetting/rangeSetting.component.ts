import {
    Component,
    OnInit,
    Injector,
    OnDestroy,
    ViewChild,
    AfterViewInit,
} from '@angular/core';
import { AppComponentBase } from '@shared/common/app-component-base';
import { SelectItem } from 'primeng/api';
import { CreateOrEditrangeSettingModalComponent } from './create-or-edit-rangeSetting-modal.component';
import {
    ExamineAreaSettingDto,RangeSettingServiceProxy,PagedResultDtoOfRangeSettingForViewDto,ExamineAreaSettingServiceProxy,PagedResultDtoOfExamineAreaSettingDto
} from '@shared/service-proxies/service-proxies';
import { LazyLoadEvent } from 'primeng/components/common/lazyloadevent';
import * as moment from 'moment';
import { AppConsts } from '@shared/AppConsts';
// import * as _ from 'lodash';

@Component({
    selector: 'app-rangeSetting',
    templateUrl: './rangeSetting.component.html',
    styleUrls: ['./rangeSetting.component.less'],
    styles: [`
        :host >>> .ui-dialog .ui-dialog-content {
            height: 200px;
          }
    `]
})
export class RangeSettingComponent
    extends AppComponentBase
    implements OnInit, AfterViewInit, OnDestroy {     
    @ViewChild('createOrEditrangeSettingModal', { static: true })
    createOrEditrangeSettingModal: CreateOrEditrangeSettingModalComponent;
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
        private _rangeSettingServiceProxy: RangeSettingServiceProxy,
        private _ExamineAreaSettingServiceProxy: ExamineAreaSettingServiceProxy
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
        this.getRangeSetting();
       
    }
    ngAfterViewInit() {  
        
        this.reloadPage();    
    }
    ngOnDestroy() {
        
    }
    
    getRangeSetting() {
        let self = this;
        self.spinner.show();
        this.maxResultCount = this.getTableViewMaxCount();
        if( this.maxResultCount<20)
        {
            this.maxResultCount=20;            
        }        
        this._ExamineAreaSettingServiceProxy
            .getAll(                
                '',
                self.skipCount,
                self.maxResultCount
            )
            .subscribe((result: PagedResultDtoOfExamineAreaSettingDto) => {
                // console.log(result)
                self.totalRecordsCount = result.totalCount;
                self.recordsHis = result.items;
                self.spinner.hide();
                self.isSearchList = false;
            });
    }
    getRangeSettingByOptimization() {
        let self = this;
        self.spinner.show();
        this.maxResultCount = this.getTableViewMaxCount();
        if( this.maxResultCount<20)
        {
            this.maxResultCount=20;            
        }        
        this._rangeSettingServiceProxy
            .getAllByOptimization(                
                '',
                self.skipCount,
                self.maxResultCount
            )
            .subscribe((result: PagedResultDtoOfRangeSettingForViewDto) => {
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
    deleteLocAlarms(examineAreaSettingDto: ExamineAreaSettingDto): void {
        this.message.confirm('', (isConfirmed) => {
            if (isConfirmed) {
                this._ExamineAreaSettingServiceProxy
                    .delete(examineAreaSettingDto.id)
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
    deleteRangeSetting(name?: string): void {
        this.message.confirm('', (isConfirmed) => {
            if (isConfirmed) {
                this._rangeSettingServiceProxy
                    .deleteRangeSettingByName(name)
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
            this.getRangeSetting(); 
        }
    }
    formatDate(value: number) {
        return String(value).replace(/^(\d{4})(\d{2})(\d{2})$/, '$1-$2-$3');
    }
   
    getLocAlarms(event?: LazyLoadEvent) {
        this.maxResultCount = this.getTableViewMaxCount();     
        if( this.maxResultCount<20)
        {
            this.maxResultCount=20;            
        }    
        this.spinner.show();
        let self = this;
        this._ExamineAreaSettingServiceProxy
            .getAll(               
                '',
                self.skipCount,
                self.maxResultCount
            )
            .subscribe((result) => {
                self.totalRecordsCount = result.totalCount;
                self.recordsHis = result.items;
                self.spinner.hide();
                self.isSearchList = false;
            });
    }
    getOptimizationModal(event?: LazyLoadEvent) {
        this.maxResultCount = this.getTableViewMaxCount();
        this.spinner.show();
        let self = this;
        this._rangeSettingServiceProxy
            .getAllByOptimization(               
                '',
                self.skipCount,
                self.maxResultCount
            )
            .subscribe((result) => {
                self.totalRecordsCount = result.totalCount;
                self.recordsHis = result.items;
                self.spinner.hide();
                self.isSearchList = false;
            });
    }
    
    // 分页查询
    paginate(event: any) {
        const { page } = event;
        this.skipCount = page;
        this.getRangeSetting();
        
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
            this.getRangeSetting(); 
        }
        if (this.currentTabIdx === 2) {
            this.getRangeSettingByOptimization(); 
        }
    }
    initSearchParams() {
       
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
