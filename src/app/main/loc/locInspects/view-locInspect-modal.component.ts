import { Component, ViewChild, Injector, Output, EventEmitter } from '@angular/core';
import { ModalDirective } from 'ngx-bootstrap/modal';
import { GetLocInspectForViewDto, LocInspectDto } from '@shared/service-proxies/service-proxies';
import { AppComponentBase } from '@shared/common/app-component-base';

@Component({
    selector: 'viewLocInspectModal',
    templateUrl: './view-locInspect-modal.component.html'
})
export class ViewLocInspectModalComponent extends AppComponentBase {

    @ViewChild('createOrEditModal', { static: true }) modal: ModalDirective;
    @Output() modalSave: EventEmitter<any> = new EventEmitter<any>();

    active = false;
    saving = false;

    item: GetLocInspectForViewDto;


    constructor(
        injector: Injector
    ) {
        super(injector);
        this.item = new GetLocInspectForViewDto();
        this.item.locInspect = new LocInspectDto();
    }

    show(item: GetLocInspectForViewDto): void {
        this.item = item;
        this.active = true;
        this.modal.show();
    }

    close(): void {
        this.active = false;
        this.modal.hide();
    }
}
