import { Component, Injector, ViewEncapsulation, ViewChild } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { AlarmHistoriesServiceProxy, AlarmHistoryDto, AlarmType } from '@shared/service-proxies/service-proxies';
import { NotifyService } from '@abp/notify/notify.service';
import { AppComponentBase } from '@shared/common/app-component-base';
import { TokenAuthServiceProxy } from '@shared/service-proxies/service-proxies';
import { CreateOrEditAlarmHistoryModalComponent } from './create-or-edit-alarmHistory-modal.component';
import { appModuleAnimation } from '@shared/animations/routerTransition';
import { Table } from 'primeng/components/table/table';
import { Paginator } from 'primeng/components/paginator/paginator';
import { LazyLoadEvent } from 'primeng/components/common/lazyloadevent';
import { FileDownloadService } from '@shared/utils/file-download.service';
import * as _ from 'lodash';
import * as moment from 'moment';

@Component({
    templateUrl: './alarmHistories.component.html',
    encapsulation: ViewEncapsulation.None,
    animations: [appModuleAnimation()]
})
export class AlarmHistoriesComponent extends AppComponentBase {

    @ViewChild('createOrEditAlarmHistoryModal', { static: true }) createOrEditAlarmHistoryModal: CreateOrEditAlarmHistoryModalComponent;
    @ViewChild('dataTable', { static: true }) dataTable: Table;
    @ViewChild('paginator', { static: true }) paginator: Paginator;

    advancedFiltersAreShown = false;
    filterText = '';
    maxGenerateTimeFilter: moment.Moment;
    minGenerateTimeFilter: moment.Moment;
    alarmTypeFilter = -1;

    alarmType = AlarmType;



    constructor(
        injector: Injector,
        private _alarmHistoriesServiceProxy: AlarmHistoriesServiceProxy,
        private _notifyService: NotifyService,
        private _tokenAuth: TokenAuthServiceProxy,
        private _activatedRoute: ActivatedRoute,
        private _fileDownloadService: FileDownloadService
    ) {
        super(injector);
    }

    getAlarmHistories(event?: LazyLoadEvent) {
        if (this.primengTableHelper.shouldResetPaging(event)) {
            this.paginator.changePage(0);
            return;
        }

        this.primengTableHelper.showLoadingIndicator();

        this._alarmHistoriesServiceProxy.getAll(
            this.filterText,
            this.maxGenerateTimeFilter,
            this.minGenerateTimeFilter,
            this.alarmTypeFilter,
            false,
            true,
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

    createAlarmHistory(): void {
        this.createOrEditAlarmHistoryModal.show();
    }

    deleteAlarmHistory(alarmHistory: AlarmHistoryDto): void {
        this.message.confirm(
            '',
            (isConfirmed) => {
                if (isConfirmed) {
                    this._alarmHistoriesServiceProxy.delete(alarmHistory.id)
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
