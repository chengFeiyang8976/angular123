import { Component, ViewChild, Injector, Output, EventEmitter, ViewEncapsulation } from '@angular/core';
import { ModalDirective } from 'ngx-bootstrap/modal';
import {
    OrganizationUnitServiceProxy
} from '@shared/service-proxies/service-proxies';
import { AppComponentBase } from '@shared/common/app-component-base';
import { ArrayToTreeConverterService } from '@shared/utils/array-to-tree-converter.service';
import { ServicesTimeControlService, ServicesLightService } from '@shared/service-light/service-light';

@Component({
    selector: 'setTimeControlModel',
    templateUrl: './set-time.component.html',
    styleUrls: ['./set-time.component.less'],
    encapsulation: ViewEncapsulation.None,
    styles: [`
        :host >>> .ui-slider-horizontal{
            position: absolute !important;
            top: 50%;
            transform: translateY(-50%);
        }
    `]
})

export class SetTimeComponent extends AppComponentBase {
    @ViewChild('createOrEditModal', { static: true })
    modal: ModalDirective;

    @Output() modalSave: EventEmitter<any> = new EventEmitter<any>();
    active = false;
    saving = false;
    setId: number;
    aChecks: any[] = [];
    selectTime: number;
    ControlFlag=false;//是否为批量设置时控
    AllLightrecords: any[];
    constructor(
        injector: Injector,
        private _organizationUnitService: OrganizationUnitServiceProxy,
        private _arrayToTreeConverterService: ArrayToTreeConverterService,
        private _timeControlService: ServicesTimeControlService,
        private _lightService: ServicesLightService
    ) {
        super(injector);
    }

    show(record: any,flag:boolean): void {    
        console.log(record);
        console.log(flag);
        if(flag==true){
            //批量设置灯的时控
            console.log('批量设置灯的时控');
            this.AllLightrecords=record;
            this.ControlFlag=flag;
            this.active = true;
            this._timeControlService.getAllByNoPage().subscribe(res => {
               this.aChecks = [].concat(res);
               this.selectTime = record.timeControlId;
            });                  
            this.modal.show();
        }else{
            //单灯时控设置
            console.log('单灯时控设置');
            this.ControlFlag=flag;
            if (!record.lightStatus) {
                this.pMessage.add({ severity: 'warn', key: 'tc', summary: '当前灯具离线，不可绑定！' });
                return;
            }
            this.active = true;
            this._timeControlService.getAllByNoPage().subscribe(res => {
               this.aChecks = [].concat(res);
               this.selectTime = record.timeControlId;
            });
            this.setId = record.id;           
            this.modal.show();
        }
        
       
    }

    close(is_refer?: boolean): void {
        this.active = false;
        this.modal.hide();
        this.modalSave.emit(is_refer);
    }
    setAndSave() {
        const self = this;
        if (!this.selectTime || this.selectTime === 0) {
            this.pMessage.add({ severity: 'warn', key: 'tc', summary: '请选择计划！' });
            return;
        }
        if(this.ControlFlag==true){
            //批量控制
            const self = this;
            this.message.confirm(`确认给所选灯设置时控计划吗?`, (isConfirmed) => {
                if (isConfirmed) {
                   
                    this.AllLightrecords.map((item) => {
                        console.log(item);            
                        if(item.checked===true)
                        {                           
                            console.log(item);
                            let params = {
                                'lightId': item.id,
                                'timeControlId': this.selectTime
                            };       
                            this._lightService.setTimeControl(params).subscribe(res => {
                                console.log(res);
                                // @ts-ignore
                                // if (res) {
                                //     self.pMessage.add({ severity: 'success', key: 'tc', summary: '绑定成功' });
                                // } else {
                                //     self.pMessage.add({ severity: 'warn', key: 'tc', summary: '绑定失败' });
                                // }
                                // self.close(true);
                            });            
                        } 
                    });                     
                    this.pMessage.add({ severity: 'success', key: 'tc', summary: '指令发送成功' });
                    self.close(true);
                }
            });
        }else{
            //单灯设置时控
            let params = {
                'lightId': this.setId,
                'timeControlId': this.selectTime
            };       
            this._lightService.setTimeControl(params).subscribe(res => {
                console.log(res);
                // @ts-ignore
                if (res) {
                    self.pMessage.add({ severity: 'success', key: 'tc', summary: '绑定成功' });
                } else {
                    self.pMessage.add({ severity: 'warn', key: 'tc', summary: '绑定失败' });
                }
                self.close(true);
            });
        }

       
    }
}

