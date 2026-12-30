import { Component, ViewChild, Injector, Output, EventEmitter, ViewEncapsulation } from '@angular/core';
import { ModalDirective } from 'ngx-bootstrap/modal';
import {
    OrganizationUnitServiceProxy
} from '@shared/service-proxies/service-proxies';
import { AppComponentBase } from '@shared/common/app-component-base';
import { ArrayToTreeConverterService } from '@shared/utils/array-to-tree-converter.service';
import { ServicesLightService } from '@shared/service-light/service-light';

@Component({
    selector: 'setSwitchModel',
    templateUrl: './set-switch.component.html',
    styleUrls: ['./set-switch.component.less'],
    encapsulation: ViewEncapsulation.None,
    styles: [`
        :host >>> .ui-slider-horizontal{
            position: absolute !important;
            top: 50%;
            transform: translateY(-50%);
        }
    `]
})

export class SetSwitchComponent extends AppComponentBase {
    @ViewChild('createOrEditModal', { static: true })
    modal: ModalDirective;

    @Output() modalSave: EventEmitter<any> = new EventEmitter<any>();
    active = false;
    saving = false;
    treeData: any;
    setId: number;
    canManageOrganizationUnits = false;
    lightPower = 0;
    switchStatus: boolean;
    ControlFlag=false;//是否为批量控制灯的状态
    AllLightrecords: any[];
    constructor(
        injector: Injector,
        private _organizationUnitService: OrganizationUnitServiceProxy,
        private _arrayToTreeConverterService: ArrayToTreeConverterService,
        private _lightService: ServicesLightService
    ) {
        super(injector);
    }

    show(record: any,flag:boolean): void {
        console.log(record);
        console.log(flag);
         if(flag==true){
             //批量控制灯的亮度
            console.log('批量控制灯的亮度');
            this.AllLightrecords=record;
            this.ControlFlag=flag;
            this.active = true;
            this.setId = -1;
            this.lightPower = 0;
            this.switchStatus = !!record.lightStatus;         
            this.modal.show();     
         }else{
             //单灯控制灯的亮度
             console.log('单灯控制灯的亮度');
             this.ControlFlag=flag;
             if (!record.lightStatus) {
                this.pMessage.add({ severity: 'warn', key: 'tc', summary: '当前灯具离线，不可绑定！' });
                return;
            }
            this.active = true;
            this.setId = record.id;
            this.lightPower = record.brightness;
            this.switchStatus = !!record.lightStatus;         
            this.modal.show();             
         }      
        
        
    }

    close(): void {
        this.active = false;
        this.modal.hide();
        this.modalSave.emit(null);
    }
    setAndSave() {
        if(this.ControlFlag==true){
            //批量控制
            const self = this;
            this.message.confirm(`确认给所选灯调整亮度吗?`, (isConfirmed) => {
                if (isConfirmed) {
                   
                    this.AllLightrecords.map((item) => {
                        console.log(item);            
                        if(item.checked===true)
                        {                           
                            console.log(item);
                            let params = {
                                'lightId': item.id,
                                'brighting': this.lightPower,
                                'type': 3
                            };
                            self._lightService.editControl(params).subscribe(() => {
                                // self.pMessage.add({ severity: 'success', key: 'tc', summary: '指令发送成功' });
                                // self.close();
                            });               
                        } 
                    });                     
                    this.pMessage.add({ severity: 'success', key: 'tc', summary: '指令发送成功' });
                    self.close();
                }
            });
        }else{
            //单灯控制
            const self = this;
            let params = {
                'lightId': this.setId,
                'brighting': this.lightPower,
                'type': 3
            };
            self._lightService.editControl(params).subscribe(() => {
                self.pMessage.add({ severity: 'success', key: 'tc', summary: '指令发送成功' });
                self.close();
            });
        }
       
    }
}
