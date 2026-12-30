import { Component, ViewChild, Injector, Output, EventEmitter, ViewEncapsulation } from '@angular/core';
import { ModalDirective } from 'ngx-bootstrap/modal';
import {
    OrganizationUnitServiceProxy
} from '@shared/service-proxies/service-proxies';
import { AppComponentBase } from '@shared/common/app-component-base';
import { ArrayToTreeConverterService } from '@shared/utils/array-to-tree-converter.service';
import { ServicesLightService, ServicesAlarmControlService } from '@shared/service-light/service-light';

@Component({
    selector: 'alarmEditModel',
    templateUrl: './alarm-edit.component.html',
    styleUrls: ['./alarm-edit.component.less'],
    encapsulation: ViewEncapsulation.None
})

export class AlarmEditComponent extends AppComponentBase {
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
    form = {
        0: 0,
        1: 0,
        2: 0,
        3: 0,
        label_0: 'string',
        label_1: 'string',
        label_2: 'string',
        label_3: 'string'
    };
    regionParams: any[] = [];

    constructor(
        injector: Injector,
        private _organizationUnitService: OrganizationUnitServiceProxy,
        private _arrayToTreeConverterService: ArrayToTreeConverterService,
        private _lightService: ServicesLightService,
        private _alarmControlService: ServicesAlarmControlService
    ) {
        super(injector);
    }

    show(): void {
        this.active = true;
        this.getFormLabels();
        this.modal.show();
    }

    close(is_refer?: boolean): void {
        this.active = false;
        this.modal.hide();
        this.modalSave.emit(is_refer);
    }
    setAndSave() {
        const _this = this;
        // console.log(this.regionParams);
        // console.log(this.form);
        let params = this.regionParams.map(item => {
            item.lightAlarmValue = this.form[item.lightAlarmKey];
            return item;
        });
        // console.log(params);
        _this._alarmControlService.createOrEdit(params).subscribe(res => {
            _this.pMessage.add({ severity: 'success', key: 'tc', summary: '设置成功！' });
            _this.close(true);
        });
    }
    // 获取表单元素
    getFormLabels() {
        const _this = this;
        // @ts-ignore
        _this._alarmControlService.getAll().subscribe((res: any[]) => {
            _this.regionParams = res;
            res.forEach(item => {
                _this.form[item.lightAlarmKey] = item.lightAlarmValue;
                _this.form['label_' + item.lightAlarmKey] = item.lightAlarmStr;
            });
            // console.log(_this.form);
        });
    }
}
