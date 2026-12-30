import { Component, Injector, ViewEncapsulation, ViewChild } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { IpCamerasServiceProxy, IpCameraDto , CameraType } from '@shared/service-proxies/service-proxies';
import { NotifyService } from '@abp/notify/notify.service';
import { AppComponentBase } from '@shared/common/app-component-base';
import { TokenAuthServiceProxy } from '@shared/service-proxies/service-proxies';
import { CreateOrEditIpCameraModalComponent } from './create-or-edit-ipCamera-modal.component';
import { appModuleAnimation } from '@shared/animations/routerTransition';
import { Table } from 'primeng/components/table/table';
import { Paginator } from 'primeng/components/paginator/paginator';
import { LazyLoadEvent } from 'primeng/components/common/lazyloadevent';
import { FileDownloadService } from '@shared/utils/file-download.service';
import * as _ from 'lodash';
import * as moment from 'moment';

@Component({
    templateUrl: './ipCameras.component.html',
    encapsulation: ViewEncapsulation.None,
    animations: [appModuleAnimation()]
})
export class IpCamerasComponent extends AppComponentBase {

    @ViewChild('createOrEditIpCameraModal', { static: true }) createOrEditIpCameraModal: CreateOrEditIpCameraModalComponent;
    @ViewChild('dataTable', { static: true }) dataTable: Table;
    @ViewChild('paginator', { static: true }) paginator: Paginator;

    advancedFiltersAreShown = false;
    filterText = '';
        lMapNameFilter = '';

    cameraType = CameraType;



    constructor(
        injector: Injector,
        private _ipCamerasServiceProxy: IpCamerasServiceProxy,
        private _notifyService: NotifyService,
        private _tokenAuth: TokenAuthServiceProxy,
        private _activatedRoute: ActivatedRoute,
        private _fileDownloadService: FileDownloadService
    ) {
        super(injector);
    }

    getIpCameras(event?: LazyLoadEvent) {
        if (this.primengTableHelper.shouldResetPaging(event)) {
            this.paginator.changePage(0);
            return;
        }

        this.primengTableHelper.showLoadingIndicator();

        this._ipCamerasServiceProxy.getAll(
            this.filterText,
            this.lMapNameFilter,
            this.primengTableHelper.getSorting(this.dataTable),
            this.primengTableHelper.getSkipCount(this.paginator, event),
            this.primengTableHelper.getMaxResultCount(this.paginator, event)
        ).subscribe(result => {
            this.primengTableHelper.totalRecordsCount = result.totalCount;
            this.primengTableHelper.records = result.items;
            this.primengTableHelper.hideLoadingIndicator();
        });
    }

    reloadPage(): void {
        this.paginator.changePage(this.paginator.getPage());
    }

    createIpCamera(): void {
        this.createOrEditIpCameraModal.show();
    }

    deleteIpCamera(ipCamera: IpCameraDto): void {
        this.message.confirm(
            '',
            (isConfirmed) => {
                if (isConfirmed) {
                    this._ipCamerasServiceProxy.delete(ipCamera.id)
                        .subscribe(() => {
                            this.reloadPage();
                            this.pMessage.add({severity:'success', key: 'tc', summary: this.l('SuccessfullyDeleted')});
                            // this.notify.success(this.l('SuccessfullyDeleted'));
                        });
                }
            }
        );
    }
}
