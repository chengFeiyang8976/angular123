import { ChangeDetectorRef, Component, ElementRef, EventEmitter, Injector, Output, ViewChild } from '@angular/core';
import { AppComponentBase } from '@shared/common/app-component-base';
import { CreateOrganizationUnitInput, OrganizationUnitDto, OrganizationUnitServiceProxy, UpdateOrganizationUnitInput, ListResultDtoOfMarkerOrganizationUnitViewDto } from '@shared/service-proxies/service-proxies';
import { ModalDirective } from 'ngx-bootstrap/modal';
import { finalize } from 'rxjs/operators';

export interface IOrganizationUnitOnEdit {
    id?: number;
    parentId?: number;
    displayName?: string;
    imgContent?: number;
    imgColor?: number;
}

@Component({
    selector: 'createOrEditOrganizationUnitModal',
    templateUrl: './create-or-edit-unit-modal.component.html',
    styleUrls: ['./create-or-edit-unit-modal.component.scss'],
})
export class CreateOrEditUnitModalComponent extends AppComponentBase {

    @ViewChild('createOrEditModal', {static: true}) modal: ModalDirective;
    @ViewChild('organizationUnitDisplayName', {static: true}) organizationUnitDisplayNameInput: ElementRef;

    @Output() unitCreated: EventEmitter<OrganizationUnitDto> = new EventEmitter<OrganizationUnitDto>();
    @Output() unitUpdated: EventEmitter<OrganizationUnitDto> = new EventEmitter<OrganizationUnitDto>();

    active = false;
    saving = false;
    markerImageUrl = './assets/images/R0.png';
    // 默认颜色配置
    aColor = [
      {value: 1, class: 'r1'},
      {value: 2, class: 'r2'},
      {value: 3, class: 'r3'},
      {value: 4, class: 'r4'},
      {value: 5, class: 'r5'}
    ];

    organizationUnit: IOrganizationUnitOnEdit = {};

    constructor(
        injector: Injector,
        private _organizationUnitService: OrganizationUnitServiceProxy,
        private _changeDetector: ChangeDetectorRef
    ) {
        super(injector);
    }

    onShown(): void {
        document.getElementById('OrganizationUnitDisplayName').focus();
    }

    show(organizationUnit: IOrganizationUnitOnEdit): void {
      // console.log(organizationUnit)
        this.organizationUnit = organizationUnit;
        this.organizationUnit.imgContent = (organizationUnit.imgContent === 0 ? 1 : organizationUnit.imgContent) || 1;
        this.organizationUnit.imgColor = (organizationUnit.imgColor === 0 ? 2 : organizationUnit.imgColor) || 2;
        this.active = true;
        this.modal.show();
        this._changeDetector.detectChanges();
    }

    save(): void {
        if (!this.validateLabel(this.organizationUnit.displayName)) {
            this.pMessage.add({ severity: 'warn', key: 'tc', summary: '名称只支持大小写、汉字、数字和下划线' });
            this.saving = false;
            return;
        }
        if (!this.organizationUnit.id) {
            this.createUnit();
        } else {
            this.updateUnit();
        }
    }

    createUnit() {
        const createInput = new CreateOrganizationUnitInput();
        createInput.parentId = this.organizationUnit.parentId;
        createInput.displayName = this.organizationUnit.displayName;
        createInput.imgContent = this.organizationUnit.imgContent;
        createInput.imgColor = this.organizationUnit.imgColor;
        this.saving = true;
        this._organizationUnitService
            .createOrganizationUnit(createInput)
            .pipe(finalize(() => this.saving = false))
            .subscribe((result: OrganizationUnitDto) => {
              this.pMessage.add({severity: 'success', key: 'tc', summary: this.l('SavedSuccessfully')});
                this.close();
                this.unitCreated.emit(result);
                abp.event.trigger('abp.originUnit.update', true);
                abp.event.trigger('abp.origin.update', true);
            });
    }

    updateUnit() {
        const updateInput = new UpdateOrganizationUnitInput();
        updateInput.id = this.organizationUnit.id;
        updateInput.displayName = this.organizationUnit.displayName;
        updateInput.imgContent = this.organizationUnit.imgContent;
        updateInput.imgColor = this.organizationUnit.imgColor;
        this.saving = true;
        this._organizationUnitService
            .updateOrganizationUnit(updateInput)
            .pipe(finalize(() => this.saving = false))
            .subscribe((result: OrganizationUnitDto) => {
              this.pMessage.add({severity: 'success', key: 'tc', summary: this.l('SavedSuccessfully')});
                // this.notify.info(this.l('SavedSuccessfully'));
                this.close();
                this.unitUpdated.emit(result);
                abp.event.trigger('abp.originUnit.update', true);
                abp.event.trigger('abp.origin.update', true);
            });
    }

    close(): void {
        this.modal.hide();
        this.active = false;
    }
}
