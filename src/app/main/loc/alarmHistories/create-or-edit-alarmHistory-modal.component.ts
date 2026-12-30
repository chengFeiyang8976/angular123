import { Component, ViewChild, Injector, Output, EventEmitter} from '@angular/core';
import { ModalDirective } from 'ngx-bootstrap/modal';
import { finalize } from 'rxjs/operators';
import { AlarmHistoriesServiceProxy, CreateOrEditAlarmHistoryDto } from '@shared/service-proxies/service-proxies';
import { AppComponentBase } from '@shared/common/app-component-base';
import * as moment from 'moment';


@Component({
    selector: 'createOrEditAlarmHistoryModal',
    templateUrl: './create-or-edit-alarmHistory-modal.component.html'
})
export class CreateOrEditAlarmHistoryModalComponent extends AppComponentBase {

    @ViewChild('createOrEditModal', { static: true }) modal: ModalDirective;


    @Output() modalSave: EventEmitter<any> = new EventEmitter<any>();

    active = false;
    saving = false;

    alarmHistory: CreateOrEditAlarmHistoryDto = new CreateOrEditAlarmHistoryDto();



    constructor(
        injector: Injector,
        private _alarmHistoriesServiceProxy: AlarmHistoriesServiceProxy
    ) {
        super(injector);
    }

    show(alarmHistoryId?: number): void {

        if (!alarmHistoryId) {
            this.alarmHistory = new CreateOrEditAlarmHistoryDto();
            this.alarmHistory.id = alarmHistoryId;

            this.active = true;
            this.modal.show();
        } else {
            this._alarmHistoriesServiceProxy.getAlarmHistoryForEdit(alarmHistoryId).subscribe(result => {
                this.alarmHistory = result.alarmHistory;


                this.active = true;
                this.modal.show();
            });
        }
    }

    save(): void {
            this.saving = true;

			
            this._alarmHistoriesServiceProxy.createOrEdit(this.alarmHistory)
             .pipe(finalize(() => { this.saving = false;}))
             .subscribe(() => {
                this.pMessage.add({severity:'success', key: 'tc', summary: this.l('SavedSuccessfully')});
                // this.notify.info(this.l('SavedSuccessfully'));
                this.close();
                this.modalSave.emit(null);
             });
    }







    close(): void {

        this.active = false;
        this.modal.hide();
    }
}
