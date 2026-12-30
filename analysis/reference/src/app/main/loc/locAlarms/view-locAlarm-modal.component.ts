import { Component, ViewChild, Injector, Output, EventEmitter } from '@angular/core';
import { ModalDirective } from 'ngx-bootstrap/modal';
import { GetLocAlarmForViewDto, LocAlarmDto , AlarmType} from '@shared/service-proxies/service-proxies';
import { AppComponentBase } from '@shared/common/app-component-base';

@Component({
    selector: 'viewLocAlarmModal',
    templateUrl: './view-locAlarm-modal.component.html'
})
export class ViewLocAlarmModalComponent extends AppComponentBase {

    @ViewChild('createOrEditModal', { static: true }) modal: ModalDirective;
    @Output() modalSave: EventEmitter<any> = new EventEmitter<any>();

    active = false;
    saving = false;

    item: GetLocAlarmForViewDto;
    alarmType = AlarmType;


    constructor(
        injector: Injector
    ) {
        super(injector);
        this.item = new GetLocAlarmForViewDto();
        this.item.locAlarm = new LocAlarmDto();
    }

    show(item: GetLocAlarmForViewDto): void {
        this.item = item;
        this.active = true;
        this.modal.show();
    }

    close(): void {
        this.active = false;
        this.modal.hide();
    }
}
