import { Component, ViewChild, Injector, Output, EventEmitter, ViewEncapsulation} from '@angular/core';
import { ModalDirective } from 'ngx-bootstrap/modal';
import { AppComponentBase } from '@shared/common/app-component-base';
import { Table } from 'primeng/components/table/table';
import { Paginator } from 'primeng/components/paginator/paginator';
import { LazyLoadEvent } from 'primeng/components/common/lazyloadevent';
import { ServicesControlService } from '@shared/service-light/service-light';

@Component({
    selector: 'lightControlTableModel',
    templateUrl: './light-control-table.component.html',
    styleUrls: ['./light-control-table.component.less'],
    encapsulation: ViewEncapsulation.None,
})
export class LightControlTableComponent extends AppComponentBase {

    @ViewChild('createOrEditModal', { static: true }) modal: ModalDirective;
    @ViewChild('dataTable', { static: true }) dataTable: Table;
    @ViewChild('paginator', { static: true }) paginator: Paginator;

    filterText = '';
    id: number;
    displayName: string;
    code: number;
    @Output() modalSave: EventEmitter<any> = new EventEmitter<any>();
    active = false;
    saving = false;

    constructor(
        injector: Injector,
        private _controlService: ServicesControlService
    ) {
        super(injector);
    }

    show(): void {
        this.active = true;
        this.paginator.rows = 8;
        this.getAll();
        this.modal.show();
    }

    getAll(event?: LazyLoadEvent) {
        if (!this.active) {
            return;
        }
        if (this.primengTableHelper.shouldResetPaging(event)) {
            this.paginator.changePage(0);
            return;
        }
        this.primengTableHelper.showLoadingIndicator();

        this._controlService.getAll(
            2,
            this.primengTableHelper.getSkipCount(this.paginator, event),
            8
        ).subscribe(result => {
            // @ts-ignore
            const { totalCount, items } = result;
            this.primengTableHelper.totalRecordsCount = totalCount;
            this.primengTableHelper.records = items;
            this.primengTableHelper.hideLoadingIndicator();
        });
    }

    reloadPage(): void {
        this.paginator.changePage(this.paginator.getPage());
    }

    setAndSave(control: any) {
        this.id = control.id;
        this.displayName = control.controlTableAddress;
        this.active = false;
        this.modal.hide();
        this.modalSave.emit({id: control.id, displayName: control.controlTableAddress});
    }

    close(): void {
        this.active = false;
        this.modal.hide();
        this.modalSave.emit(null);
    }
}
