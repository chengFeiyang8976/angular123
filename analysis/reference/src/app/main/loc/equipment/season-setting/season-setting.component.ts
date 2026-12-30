import { Component, ViewChild, Injector, Output, EventEmitter, ViewEncapsulation } from '@angular/core';
import { ModalDirective } from 'ngx-bootstrap/modal';
import {
    OrganizationUnitServiceProxy
} from '@shared/service-proxies/service-proxies';
import { AppComponentBase } from '@shared/common/app-component-base';
import { ArrayToTreeConverterService } from '@shared/utils/array-to-tree-converter.service';
import { CreateOrEditSeasonSettingDto,ServicesSeasonSettingService } from '@shared/service-light/service-light';
import * as moment from 'moment';

@Component({
    selector: 'seasonSettingModel',
    templateUrl: './season-setting.component.html',
    styleUrls: ['./season-setting.component.less'],
    encapsulation: ViewEncapsulation.None,
    styles: [`
        :host >>> .ui-slider-horizontal{
            position: absolute !important;
            top: 50%;
            transform: translateY(-50%);
        }
    `]
})

export class SeasonSettingComponent extends AppComponentBase {
    @ViewChild('createOrEditModal', { static: true })
    modal: ModalDirective;

    @Output() modalSave: EventEmitter<any> = new EventEmitter<any>();
    active = false;
    saving = false;
    treeData: any;
    canManageOrganizationUnits = false;
    lightPower = 0;
    switchStatus: boolean;
    form: CreateOrEditSeasonSettingDto = new CreateOrEditSeasonSettingDto();   
    // 当前日期时间
    selectDate = moment().toDate();
    timeInput = {};

    constructor(
        injector: Injector,       
        private _seasonSettingService: ServicesSeasonSettingService
    ) {
        super(injector);
    }

    prepareTime(time) {
        if (time) { return moment(time).format('HH:mm'); }
        return null;
    }
    prepareDate(time) {
        if (time) { return moment(time).format('YYYY-MM-DD'); }
        return null;
    }

    show(id?: number): void {
        console.log('show');
        this.active = true;
        if (id) {
            this.form = new CreateOrEditSeasonSettingDto();
            this.form.id = id;
            this._seasonSettingService.getDetail(id).subscribe(res => {
                this.form = Object.assign(this.form, res);
                console.log(res['springStartDate']);
                console.log(this.prepareDate(res['springStartDate']));
                this.form.springStartDate =  this.prepareDate(res['springStartDate']);
                this.form.springEndDate = this.prepareDate(res['springEndDate']);
                this.form.springStartDayTime = this.prepareTime(res['springStartDayTime']);
                this.form.springEndDayTime = this.prepareTime(res['springEndDayTime']);
                
                this.form.summerStartDate = this.prepareDate(res['summerStartDate']);
                this.form.summerEndDate = this.prepareDate(res['summerEndDate']);
                this.form.summerStartDayTime = this.prepareTime(res['summerStartDayTime']);
                this.form.summerEndDayTime = this.prepareTime(res['summerEndDayTime']);

                this.form.autumnStartDate = this.prepareDate(res['autumnStartDate']);
                this.form.autumnEndDate = this.prepareDate(res['autumnEndDate']);
                this.form.autumnStartDayTime = this.prepareTime(res['autumnStartDayTime']);
                this.form.autumnEndDayTime = this.prepareTime(res['autumnEndDayTime']);

                this.form.winterStartDate = this.prepareDate(res['winterStartDate']);
                this.form.winterEndDate = this.prepareDate(res['winterEndDate']);
                this.form.winterStartDayTime = this.prepareTime(res['winterStartDayTime']);
                this.form.winterEndDayTime = this.prepareTime(res['winterEndDayTime']);
            });
        } else {
            this.form = new CreateOrEditSeasonSettingDto();          
            this.form.springStartDate = '';
            this.form.springEndDate = '';
            this.form.springStartDayTime = '';
            this.form.springEndDayTime = '';
            
            this.form.summerStartDate = '';
            this.form.summerEndDate = '';
            this.form.summerStartDayTime = '';
            this.form.summerEndDayTime = '';

            this.form.autumnStartDate = '';
            this.form.autumnEndDate = '';
            this.form.autumnStartDayTime = '';
            this.form.autumnEndDayTime = '';

            this.form.winterStartDate = '';
            this.form.winterEndDate = '';
            this.form.winterStartDayTime = '';
            this.form.winterEndDayTime = '';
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

    }
    
    save() {       
        // 验证任务时间区间段的合法性
         let params = Object.assign(this.form);       
        // let is_validate = this.validate_times(params);
        // if (is_validate) {
        //     this.pMessage.add({ severity: 'warn', key: 'tc', summary: '时间段不能有重叠部分' });
        //     return;
        // }        
        if (!this.form.springStartDate || this.form.springStartDate.trim() === '') {
            this.pMessage.add({ severity: 'warn', key: 'tc', summary: '春天开始时间不能为空' });
            return;
        }
        if (!this.form.springEndDate || this.form.springEndDate.trim() === '') {
            this.pMessage.add({ severity: 'warn', key: 'tc', summary: '春天结束时间不能为空' });
            return;
        }
        if (!this.form.springStartDayTime || this.form.springStartDayTime.trim() === '') {
            this.pMessage.add({ severity: 'warn', key: 'tc', summary: '白天开始时间不能为空' });
            return;
        }
        if (!this.form.springEndDayTime || this.form.springEndDayTime.trim() === '') {
            this.pMessage.add({ severity: 'warn', key: 'tc', summary: '白天结束时间不能为空' });
            return;
        }
        if (!this.form.summerStartDate || this.form.summerStartDate.trim() === '') {
            this.pMessage.add({ severity: 'warn', key: 'tc', summary: '夏天开始时间不能为空' });
            return;
        }
        if (!this.form.summerEndDate || this.form.summerEndDate.trim() === '') {
            this.pMessage.add({ severity: 'warn', key: 'tc', summary: '夏天结束时间不能为空' });
            return;
        }
        if (!this.form.summerStartDayTime || this.form.summerStartDayTime.trim() === '') {
            this.pMessage.add({ severity: 'warn', key: 'tc', summary: '白天开始时间不能为空' });
            return;
        }
        if (!this.form.summerEndDayTime || this.form.summerEndDayTime.trim() === '') {
            this.pMessage.add({ severity: 'warn', key: 'tc', summary: '白天结束时间不能为空' });
            return;
        }
        if (!this.form.autumnStartDate || this.form.autumnStartDate.trim() === '') {
            this.pMessage.add({ severity: 'warn', key: 'tc', summary: '秋天开始时间不能为空' });
            return;
        }
        if (!this.form.autumnEndDate || this.form.autumnEndDate.trim() === '') {
            this.pMessage.add({ severity: 'warn', key: 'tc', summary: '秋天结束时间不能为空' });
            return;
        }
        if (!this.form.autumnStartDayTime || this.form.autumnStartDayTime.trim() === '') {
            this.pMessage.add({ severity: 'warn', key: 'tc', summary: '白天开始时间不能为空' });
            return;
        }
        if (!this.form.autumnEndDayTime || this.form.autumnEndDayTime.trim() === '') {
            this.pMessage.add({ severity: 'warn', key: 'tc', summary: '白天结束时间不能为空' });
            return;
        }
        if (!this.form.winterStartDate || this.form.winterStartDate.trim() === '') {
            this.pMessage.add({ severity: 'warn', key: 'tc', summary: '冬天开始时间不能为空' });
            return;
        }
        if (!this.form.winterEndDate || this.form.winterEndDate.trim() === '') {
            this.pMessage.add({ severity: 'warn', key: 'tc', summary: '冬天结束时间不能为空' });
            return;
        }
        if (!this.form.winterStartDayTime || this.form.winterStartDayTime.trim() === '') {
            this.pMessage.add({ severity: 'warn', key: 'tc', summary: '白天开始时间不能为空' });
            return;
        }
        if (!this.form.winterEndDayTime || this.form.winterEndDayTime.trim() === '') {
            this.pMessage.add({ severity: 'warn', key: 'tc', summary: '白天结束时间不能为空' });
            return;
        }
        let aTime = ['springStartDayTime', 'springEndDayTime', 'summerStartDayTime', 'summerEndDayTime',
        'autumnStartDayTime', 'autumnEndDayTime', 'winterStartDayTime', 'winterEndDayTime'];
        for (let [key] of Object.entries(params)) {
            if (aTime.includes(key) && params[key]) {
                params[key] = moment(this.selectDate).set({
                    hour: parseInt(params[key].split(':')[0]) + 8,
                    minute: parseInt(params[key].split(':')[1]),
                    second: 0,
                });
            }
        }
        let aDate = ['springStartDate','springEndDate',
        'summerStartDate','summerEndDate','autumnStartDate','autumnEndDate','winterStartDate','winterEndDate'];
        for (let [key] of Object.entries(params)) {
            if (aDate.includes(key) && params[key]) {
                console.log(params[key]);
                params[key]=moment(params[key]).set({
                    hour: 0,
                    minute: 0,
                    second: 0,
                });               
            }
        }
        let _this = this;
        this._seasonSettingService.createOrEdit(params).subscribe(res => {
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
                    'value': startTimeStamp ,
                }, {
                    'flag': index,
                    'value': endTimeStamp ,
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
        this.form[label] = !!value;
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
