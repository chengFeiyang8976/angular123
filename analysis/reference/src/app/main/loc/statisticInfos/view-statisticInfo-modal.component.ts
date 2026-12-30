import { Component, ViewChild, Injector, Output, EventEmitter } from '@angular/core';
import { ModalDirective } from 'ngx-bootstrap/modal';
import { GetStatisticInfoForViewDto, StatisticInfoDto } from '@shared/service-proxies/service-proxies';
import { AppComponentBase } from '@shared/common/app-component-base';

@Component({
    selector: 'viewStatisticInfoModal',
    templateUrl: './view-statisticInfo-modal.component.html'
})
export class ViewStatisticInfoModalComponent extends AppComponentBase {

    @ViewChild('createOrEditModal', { static: true }) modal: ModalDirective;
    @Output() modalSave: EventEmitter<any> = new EventEmitter<any>();

    active = false;
    saving = false;

    item: GetStatisticInfoForViewDto;


    constructor(
        injector: Injector
    ) {
        super(injector);
        this.item = new GetStatisticInfoForViewDto();
        this.item.statisticInfo = new StatisticInfoDto();
    }

    show(item: GetStatisticInfoForViewDto): void {
        this.item = item;
        this.active = true;
        this.modal.show();
    }

    close(): void {
        this.active = false;
        this.modal.hide();
    }
}
