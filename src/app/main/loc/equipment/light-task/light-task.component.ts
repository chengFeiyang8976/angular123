import { Component, ViewChild, Injector, Output, EventEmitter, ViewEncapsulation } from '@angular/core';
import { ModalDirective } from 'ngx-bootstrap/modal';
import {
    OrganizationUnitServiceProxy
} from '@shared/service-proxies/service-proxies';
import { AppComponentBase } from '@shared/common/app-component-base';
import { ArrayToTreeConverterService } from '@shared/utils/array-to-tree-converter.service';
import { ServicesLightService, CreateOrEditTimeDto, ServicesTimeControlService,ServicesSeasonSettingService } from '@shared/service-light/service-light';
import * as moment from 'moment';
import { AppConsts } from '@shared/AppConsts';

@Component({
    selector: 'lightTaskModel',
    templateUrl: './light-task.component.html',
    styleUrls: ['./light-task.component.less'],
    encapsulation: ViewEncapsulation.None,
    styles: [`
        :host >>> .ui-slider-horizontal{
            position: absolute !important;
            top: 50%;
            transform: translateY(-50%);
        }
    `]
})

export class LightTaskComponent extends AppComponentBase {
    @ViewChild('createOrEditModal', { static: true })
    modal: ModalDirective;

    @Output() modalSave: EventEmitter<any> = new EventEmitter<any>();
    active = false;
    saving = false;
    IsOpenSeasonSetting=false;//是否显示季节设置功能
    treeData: any;
    canManageOrganizationUnits = false;
    lightPower = 0;
    switchStatus: boolean;
    seasonFlag=false;
    seasonItem: any[] = [];
    form: CreateOrEditTimeDto = new CreateOrEditTimeDto();
    // 类型
    timeControlStatus: any[] = [{
        id: 0,
        type: '固定'
    }, {
        id: 1,
        type: '人来灯亮'
    }];
    // 当前日期时间
    selectDate = moment().toDate();
    timeInput = {};

    constructor(
        injector: Injector,
        private _organizationUnitService: OrganizationUnitServiceProxy,
        private _arrayToTreeConverterService: ArrayToTreeConverterService,
        private _lightService: ServicesLightService,
        private _timeControlService: ServicesTimeControlService,
        private _seasonService:ServicesSeasonSettingService
    ) {
        super(injector);
    }

    prepareTime(time) {
        if (time) { return moment(time).format('HH:mm'); }
        return null;
    }
    prepareTimeAddTime(time) {
        console.log(moment(time).add(1,'minute').format('HH:mm'));
        if (time) { return moment(time).add(1,'minute').format('HH:mm'); }
        return null;
    }
    show(id?: number): void {
        this.active = true;
        if (id) {
            this.form = new CreateOrEditTimeDto();
            this.form.id = id;
            this._timeControlService.getDetail(id).subscribe(res => {
                this.form = Object.assign(this.form, res);
                // console.log(this.form);
                this.form.timeControlOneStartTime = this.prepareTime(res['timeControlOneStartTime']);
                this.form.timeControlOneEndTime = this.prepareTime(res['timeControlOneEndTime']);
                this.form.timeControlTwoStartTime = this.prepareTime(res['timeControlTwoStartTime']);
                this.form.timeControlTwoEndTime = this.prepareTime(res['timeControlTwoEndTime']);
                this.form.timeControlThreeStartTime = this.prepareTime(res['timeControlThreeStartTime']);
                this.form.timeControlThreeEndTime = this.prepareTime(res['timeControlThreeEndTime']);
                this.form.timeControlFourStartTime = this.prepareTime(res['timeControlFourStartTime']);
                this.form.timeControlFourEndTime = this.prepareTime(res['timeControlFourEndTime']);
            });
        } else {
            this.form = new CreateOrEditTimeDto();
            this.form.timeControlName = '';
            this.form.timeControlFlagOne = false;
            this.form.timeControlFlagTwo = false;
            this.form.timeControlFlagThree = false;
            this.form.timeControlFlagFour = false;
            this.form.isOpenSeasonSetting=false;
            this.form.timeControlOneStartTime = '';
            this.form.timeControlOneEndTime = '';
            this.form.timeControlOneBrighting = 50;
            this.form.timeControlOneType = 0;
            this.form.timeControlTwoStartTime = '';
            this.form.timeControlTwoEndTime = '';
            this.form.timeControlTwoBrighting = 50;
            this.form.timeControlTwoType = 0;
            this.form.timeControlThreeStartTime = '';
            this.form.timeControlThreeEndTime = '';
            this.form.timeControlThreeBrighting = 50;
            this.form.timeControlThreeType = 0;
            this.form.timeControlFourStartTime = '';
            this.form.timeControlFourEndTime = '';
            this.form.timeControlFourBrighting = 50;
            this.form.timeControlFourType = 0;
        }
        this.modal.show();
    }

    close(is_ref?: boolean): void {
        this.active = false;
        this.modal.hide();
        this.modalSave.emit(is_ref);
    }
    setAndSave() {
        const self = this;
    }
    onShown() {
        console.log("IsOpenSeasonSetting:"+AppConsts.IsOpenSeasonSetting);
        if(AppConsts.IsOpenSeasonSetting==undefined)
        {
            AppConsts.IsOpenSeasonSetting==false;
        }
        if(AppConsts.IsOpenSeasonSetting==true)
        {
            this.IsOpenSeasonSetting=true;          
        } 
        else
        {
            this.IsOpenSeasonSetting=false;           
        }
        let _this=this;
        _this._seasonService.getAll(
            0,
            1
        ).subscribe((res: any) => {
            const { totalCount, items } = res;
            console.log(items);
            _this.seasonItem=items;  
            if(items.length>0){
                _this.seasonFlag=true;
            }          
        });

    }
    save() {
        if (!this.form.timeControlName || this.form.timeControlName.trim() === '') {
            this.pMessage.add({ severity: 'warn', key: 'tc', summary: '请输入任务名称' });
            return;
        }
        if (!this.validateLabel(this.form.timeControlName)) {
            this.pMessage.add({ severity: 'warn', key: 'tc', summary: '名称只支持大小写、汉字、数字和下划线' });
            return;
        }
        // 验证任务时间区间段的合法性
        let params = Object.assign(this.form);
        // console.log(params);
        let is_validate = this.validate_times(params);
        if (is_validate) {
            this.pMessage.add({ severity: 'warn', key: 'tc', summary: '时间段不能有重叠部分' });
            return;
        }
        let aTime = ['timeControlOneStartTime', 'timeControlOneEndTime', 'timeControlTwoStartTime', 'timeControlTwoEndTime',
        'timeControlThreeStartTime', 'timeControlThreeEndTime', 'timeControlFourStartTime', 'timeControlFourEndTime'];
        for (let [key] of Object.entries(params)) {
            if (aTime.includes(key) && params[key]) {
                params[key] = moment(this.selectDate).set({
                    hour: parseInt(params[key].split(':')[0]) + 8,
                    minute: parseInt(params[key].split(':')[1]),
                    second: 0,
                });
            }
        }
        let _this = this;
        this._timeControlService.createOrEdit(params).subscribe(res => {
            // console.log(res);
            _this.pMessage.add({ severity: 'success', key: 'tc', summary: '操作成功！' });
            _this.active = false;
            _this.modal.hide();
            _this.close(true);
        });
    }
    selectTimeType(event, label: string) {
        // console.log(event);
        this.form[label] = Number(event);
    }
    // 验证时间段的合法性-不能交集
    validate_times(form: any) {
        let currentDate = moment(this.selectDate).format('YYYY-MM-DD');
        let aTime = [];
        if (this.form['timeControlFlagOne']) {
            aTime.push({
                startTime: form['timeControlOneStartTime'] ? new Date(currentDate + ' ' + form['timeControlOneStartTime']) :  null,
                endTime: form['timeControlOneEndTime'] ? new Date(currentDate + ' ' + form['timeControlOneEndTime']) :  null
            });
        }
        if (this.form['timeControlFlagTwo']) {
            aTime.push({
                startTime: form['timeControlTwoStartTime'] ? new Date(currentDate + ' ' + form['timeControlTwoStartTime']) :  null,
                endTime: form['timeControlTwoEndTime'] ? new Date(currentDate + ' ' + form['timeControlTwoEndTime']) :  null
            });
        }
        if (this.form['timeControlFlagThree']) {
            aTime.push({
                startTime: form['timeControlThreeStartTime'] ? new Date(currentDate + ' ' + form['timeControlThreeStartTime']) :  null,
                endTime: form['timeControlThreeEndTime'] ? new Date(currentDate + ' ' + form['timeControlThreeEndTime']) :  null
            });
        }
        if (this.form['timeControlFlagFour']) {
            aTime.push({
                startTime: form['timeControlFourStartTime'] ? new Date(currentDate + ' ' + form['timeControlFourStartTime']) :  null,
                endTime: form['timeControlFourEndTime'] ? new Date(currentDate + ' ' + form['timeControlFourEndTime']) :  null
            });
        }
        aTime = aTime.filter(item => {
            if (item.startTime && item.endTime) {
                return item;
            }
        });
        // 对数组循环， 判断数据有效性；将时间转换为时间戳，并给同一时段打上相同标记， 不同时段的标记不同 
        let tempList = [];
        // 是否重叠标志
        let isOverLap = false;
        let isValid = aTime.every((item, index) => {
            // 转换为时间戳
            let startTimeStamp = item.startTime.getTime(),
                endTimeStamp = item.endTime.getTime();
            if (startTimeStamp >= endTimeStamp ) {
                return false;
            }
            // 将时段数据处理后存入数组
            tempList.push([
                {
                    'flag': index,
                    'value': startTimeStamp,
                }, {
                    'flag': index,
                    'value': endTimeStamp,
                }
            ]);
            return true;
        });
        // 对数组进行扁平处理后 从小到大排序
        let timeFiledList = [].concat(...tempList );
        // console.log(timeFiledList);
        if (isValid) {
            timeFiledList.sort((a, b) => a.value - b.value);
            isOverLap = false;
            // console.log(timeFiledList);
            for (let i = 0; i < timeFiledList.length; i += 2) {
                if (i > 0) {
                    // 存在相同值时(排序中三个连续值) => 时间重叠
                    if (timeFiledList[i].value === timeFiledList[i - 1].value ||
                        timeFiledList[i - 1].value === timeFiledList[i - 2].value) {
                        isOverLap = true;
                        break;
                    }
                }
                // 相邻两个标记不同，则为重叠
                if (timeFiledList[i].flag !== timeFiledList[i + 1].flag) {
                    isOverLap = true;
                    break;
                }
            }
        } else {
            return true;
        }
        return isOverLap;

    }

    ngModelChange(value: string, label: string) {
        // let time = value;
        // this.timeInput[label] = '';
        // this.timeInput[label] = moment(this.selectDate).set({
        //     hour: parseInt(value.split(':')[0]) + 8,
        //     minute: parseInt(value.split(':')[1]),
        //     second: 0,
        // });
        // console.log(this.timeInput);
    }
    switchChangeFlag(value, label) {
        console.log('chen         '+value);
        this.form[label] = !!value;
        if(label=='isOpenSeasonSetting'){
            if(value==false){
                this.form.currentSeason='';
                return;
            }
            if(this.seasonItem.length>0){
                console.log(this.seasonItem[0].springStartDate);
                console.log(this.seasonItem[0].springEndDate);
                let currentDate=new Date();
                let springStartDate=new Date(this.seasonItem[0].springStartDate);
                let springEndDate=new Date(this.seasonItem[0].springEndDate);
                let summerStartDate=new Date(this.seasonItem[0].summerStartDate);
                let summerEndDate=new Date(this.seasonItem[0].summerEndDate);
                let autumnStartDate=new Date(this.seasonItem[0].autumnStartDate);
                let autumnEndDate=new Date(this.seasonItem[0].autumnEndDate);
                let winterStartDate=new Date(this.seasonItem[0].winterStartDate);
                let winterEndDate=new Date(this.seasonItem[0].winterEndDate);
                this.form.timeControlFlagOne = true;
                this.form.timeControlFlagTwo = true;
                this.form.timeControlFlagThree = true;
                this.form.timeControlFlagFour = false;
                this.form.isOpenSeasonSetting=true;
                this.form.timeControlOneStartTime = '00:00';
                if(currentDate>springStartDate&&currentDate<springEndDate){
                    //春天
                    console.log('春天');
                    console.log(this.seasonItem[0].springStartDayTime);
                    console.log(this.seasonItem[0].springEndDayTime);
                    this.form.currentSeason='春天';
                    this.form.timeControlOneEndTime = this.prepareTime(this.seasonItem[0].springStartDayTime);
                    this.form.timeControlOneBrighting = 99;
                    this.form.timeControlOneType = 0;
                    this.form.timeControlStaticOneStatus=1;

                    this.form.timeControlTwoStartTime = this.prepareTimeAddTime(this.seasonItem[0].springStartDayTime);
                    this.form.timeControlTwoEndTime = this.prepareTime(this.seasonItem[0].springEndDayTime);
                    this.form.timeControlTwoBrighting = 99;
                    this.form.timeControlTwoType = 1;

                    this.form.timeControlThreeStartTime = this.prepareTimeAddTime(this.seasonItem[0].springEndDayTime);
                    this.form.timeControlThreeEndTime = '23:59';
                }
                if(currentDate>summerStartDate&&currentDate<summerEndDate){
                    //夏天
                    console.log('夏天');
                    this.form.currentSeason='夏天';
                    console.log(this.seasonItem[0].summerStartDayTime);
                    console.log(this.seasonItem[0].summerEndDayTime);
                    this.form.timeControlOneEndTime = this.prepareTime(this.seasonItem[0].summerStartDayTime);
                    this.form.timeControlOneBrighting = 99;
                    this.form.timeControlOneType = 0;
                    this.form.timeControlStaticOneStatus=1;
                    
                    this.form.timeControlTwoStartTime = this.prepareTimeAddTime(this.seasonItem[0].summerStartDayTime);
                    this.form.timeControlTwoEndTime = this.prepareTime(this.seasonItem[0].summerEndDayTime);
                    this.form.timeControlTwoBrighting = 99;
                    this.form.timeControlTwoType = 1;

                    this.form.timeControlThreeStartTime = this.prepareTimeAddTime(this.seasonItem[0].summerEndDayTime);
                    this.form.timeControlThreeEndTime = '23:59';
                }
                if(currentDate>autumnStartDate&&currentDate<autumnEndDate){
                    //秋天
                    console.log('秋天');
                    this.form.currentSeason='秋天';
                    console.log(this.seasonItem[0].autumnStartDayTime);
                    console.log(this.seasonItem[0].autumnEndDayTime);
                    this.form.timeControlOneEndTime = this.prepareTime(this.seasonItem[0].autumnStartDayTime);
                    this.form.timeControlOneBrighting = 99;
                    this.form.timeControlOneType = 0;
                    this.form.timeControlStaticOneStatus=1;
                    
                    this.form.timeControlTwoStartTime = this.prepareTimeAddTime(this.seasonItem[0].autumnStartDayTime);
                    this.form.timeControlTwoEndTime = this.prepareTime(this.seasonItem[0].autumnEndDayTime);
                    this.form.timeControlTwoBrighting = 99;
                    this.form.timeControlTwoType = 1;

                    this.form.timeControlThreeStartTime = this.prepareTimeAddTime(this.seasonItem[0].autumnEndDayTime);
                    this.form.timeControlThreeEndTime = '23:59';
                }
                if(currentDate>winterStartDate&&currentDate<winterEndDate){
                    //冬天
                    console.log('冬天');
                    this.form.currentSeason='冬天';
                    console.log(this.seasonItem[0].winterStartDayTime);
                    console.log(this.seasonItem[0].winterEndDayTime);
                    this.form.timeControlOneEndTime = this.prepareTime(this.seasonItem[0].winterStartDayTime);
                    this.form.timeControlOneBrighting = 99;
                    this.form.timeControlOneType = 0;
                    this.form.timeControlStaticOneStatus=1;
                    
                    this.form.timeControlTwoStartTime = this.prepareTimeAddTime(this.seasonItem[0].winterStartDayTime);
                    this.form.timeControlTwoEndTime = this.prepareTime(this.seasonItem[0].winterEndDayTime);
                    this.form.timeControlTwoBrighting = 99;
                    this.form.timeControlTwoType = 1;

                    this.form.timeControlThreeStartTime = this.prepareTimeAddTime(this.seasonItem[0].winterEndDayTime);
                    this.form.timeControlThreeEndTime = '23:59';
                }
                this.form.timeControlThreeBrighting = 99;
                this.form.timeControlThreeType = 0;
                this.form.timeControlStaticThreeStatus=1;
                this.form.timeControlFourStartTime = '';
                this.form.timeControlFourEndTime = '';
                this.form.timeControlFourBrighting = 50;
                this.form.timeControlFourType = 0;
            }
        }
        
    }
    
    briChange(event, label) {
        if (Number(event.target.value) <= 0 || Number(event.target.value) > 99) {
            event.target.value = 50;
            this.form[label] = event.target.value;
        } else {
            return;
        }
    }
}
