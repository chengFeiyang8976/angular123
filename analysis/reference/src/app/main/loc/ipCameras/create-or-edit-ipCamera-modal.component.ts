import { Component, ViewChild, Injector, Output, EventEmitter} from '@angular/core';
import { ModalDirective } from 'ngx-bootstrap/modal';
import { finalize } from 'rxjs/operators';
import { IpCamerasServiceProxy, CreateOrEditIpCameraDto } from '@shared/service-proxies/service-proxies';
import { AppComponentBase } from '@shared/common/app-component-base';
import * as moment from 'moment';
import { IpCameraLMapLookupTableModalComponent } from './ipCamera-lMap-lookup-table-modal.component';


@Component({
    selector: 'createOrEditIpCameraModal',
    templateUrl: './create-or-edit-ipCamera-modal.component.html'
})
export class CreateOrEditIpCameraModalComponent extends AppComponentBase {

    @ViewChild('createOrEditModal', { static: true }) modal: ModalDirective;
    @ViewChild('ipCameraLMapLookupTableModal', { static: true }) ipCameraLMapLookupTableModal: IpCameraLMapLookupTableModalComponent;


    @Output() modalSave: EventEmitter<any> = new EventEmitter<any>();

    active = false;
    saving = false;

    ipCamera: CreateOrEditIpCameraDto = new CreateOrEditIpCameraDto();

    lMapName = '';


    constructor(
        injector: Injector,
        private _ipCamerasServiceProxy: IpCamerasServiceProxy
    ) {
        super(injector);
    }

    show(ipCameraId?: number): void {

        if (!ipCameraId) {
            this.ipCamera = new CreateOrEditIpCameraDto();
            this.ipCamera.id = ipCameraId;
            this.lMapName = '';

            this.active = true;
            this.modal.show();
        } else {
            this._ipCamerasServiceProxy.getIpCameraForEdit(ipCameraId).subscribe(result => {
                this.ipCamera = result.ipCamera;

                this.lMapName = result.lMapName;

                this.active = true;
                this.modal.show();
            });
        }
    }

    save(): void {
            this.saving = true;

			
            this._ipCamerasServiceProxy.createOrEdit(this.ipCamera)
             .pipe(finalize(() => { this.saving = false;}))
             .subscribe(() => {
               this.pMessage.add({severity:'success', key: 'tc', summary: this.l('SavedSuccessfully')});
                // this.notify.info(this.l('SavedSuccessfully'));
                this.close();
                this.modalSave.emit(null);
             });
    }

        openSelectLMapModal() {
        this.ipCameraLMapLookupTableModal.id = this.ipCamera.lMapId;
        this.ipCameraLMapLookupTableModal.displayName = this.lMapName;
        this.ipCameraLMapLookupTableModal.show();
    }


        setLMapIdNull() {
        this.ipCamera.lMapId = null;
        this.lMapName = '';
    }


        getNewLMapId() {
        this.ipCamera.lMapId = this.ipCameraLMapLookupTableModal.id;
        this.lMapName = this.ipCameraLMapLookupTableModal.displayName;
    }


    close(): void {

        this.active = false;
        this.modal.hide();
    }
}
