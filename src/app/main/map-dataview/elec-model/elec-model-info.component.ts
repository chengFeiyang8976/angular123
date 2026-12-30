import { Component, OnInit, Injector, ViewChild } from '@angular/core';
import { AppComponentBase } from '@shared/common/app-component-base';
import { ModalDirective } from 'ngx-bootstrap/modal';

@Component({
    selector: 'appElecModel',
    templateUrl: './elec-model-info.component.html',
    styleUrls: ['./elec-model-info.component.less'],
    styles: [`
      :host >>> .ui-table .ui-table-tbody tr {
        background-color: #001118 !important;
        color: #fff;
      }
      :host >>> .ui-table .ui-table-tbody tr td {
        border-color: #001a23;
      }
      :host >>> .ui-table .ui-table-thead tr th {
        background-color: #012d3b;
        color: #fff;
        border: none;
      }
  `]
})
export class ElecModelInfoComponent extends AppComponentBase implements OnInit {

    public active: boolean;
    @ViewChild('createOrEditModal', { static: true })
    modal: ModalDirective;
    public table_data: any[] = [];
    constructor(
        injector: Injector,
    ) {
        super(injector);
    }

    ngOnInit() {
    }

    onShown() {

    }

    show(item: any[]) {
        // console.log(item);
        this.table_data = item;
        this.active = true;
        this.modal.show();
    }

    close() {
        this.active = false;
        this.modal.hide();
    }

    formatMac(mac: string): string {
        if (!mac) { return '--'; }
        return mac.substring(3);
    }
}
