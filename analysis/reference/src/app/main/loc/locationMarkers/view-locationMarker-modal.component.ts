import { Component, ViewChild, Injector, Output, EventEmitter } from '@angular/core';
import { ModalDirective } from 'ngx-bootstrap/modal';
import { GetLocationMarkerForViewDto, LocationMarkerDto , Sex} from '@shared/service-proxies/service-proxies';
import { AppComponentBase } from '@shared/common/app-component-base';

@Component({
    selector: 'viewLocationMarkerModal',
    templateUrl: './view-locationMarker-modal.component.html'
})
export class ViewLocationMarkerModalComponent extends AppComponentBase {

    @ViewChild('createOrEditModal', { static: true }) modal: ModalDirective;
    @Output() modalSave: EventEmitter<any> = new EventEmitter<any>();

    active = false;
    saving = false;

    item: GetLocationMarkerForViewDto;
    sex = Sex;


    constructor(
        injector: Injector
    ) {
        super(injector);
        this.item = new GetLocationMarkerForViewDto();
        this.item.locationMarker = new LocationMarkerDto();
    }

    show(item: GetLocationMarkerForViewDto): void {
        this.item = item;
        this.active = true;
        this.modal.show();
    }

    close(): void {
        this.active = false;
        this.modal.hide();
    }
}
