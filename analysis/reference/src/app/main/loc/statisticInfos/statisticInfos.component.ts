import { Component, Injector, ViewEncapsulation, ViewChild, OnInit, AfterViewInit, OnDestroy } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { StatisticInfosServiceProxy, StatisticInfoDto } from '@shared/service-proxies/service-proxies';
import { NotifyService } from '@abp/notify/notify.service';
import { AppComponentBase } from '@shared/common/app-component-base';
import { TokenAuthServiceProxy } from '@shared/service-proxies/service-proxies';
import { CreateOrEditStatisticInfoModalComponent } from './create-or-edit-statisticInfo-modal.component';
import { ViewStatisticInfoModalComponent } from './view-statisticInfo-modal.component';
import { appModuleAnimation } from '@shared/animations/routerTransition';
import { Table } from 'primeng/components/table/table';
import { Paginator } from 'primeng/components/paginator/paginator';
import { LazyLoadEvent } from 'primeng/components/common/lazyloadevent';
import { FileDownloadService } from '@shared/utils/file-download.service';
import * as _ from 'lodash';
import * as moment from 'moment';

@Component({
    templateUrl: './statisticInfos.component.html',
    encapsulation: ViewEncapsulation.None,
    animations: [appModuleAnimation()]
})
export class StatisticInfosComponent extends AppComponentBase implements OnInit, AfterViewInit, OnDestroy {

    @ViewChild('createOrEditStatisticInfoModal', { static: true }) createOrEditStatisticInfoModal: CreateOrEditStatisticInfoModalComponent;
    @ViewChild('viewStatisticInfoModalComponent', { static: true }) viewStatisticInfoModal: ViewStatisticInfoModalComponent;
    @ViewChild('dataTable', { static: true }) dataTable: Table;
    @ViewChild('paginator', { static: true }) paginator: Paginator;

    advancedFiltersAreShown = false;
    filterText = '';
    nameFilter = '';
    maxBeginTimeFilter: moment.Moment;
    minBeginTimeFilter: moment.Moment;
    maxEndTimeFilter: moment.Moment;
    minEndTimeFilter: moment.Moment;
    lMapNameFilter = '';
    isLoading = true;
    loadTimer: any; // 加载数据定时器
    MAX_LOAD_TIME: number = 60 * 1000; // 定时刷新间隔


    constructor(
        injector: Injector,
        private _statisticInfosServiceProxy: StatisticInfosServiceProxy,
        private _fileDownloadService: FileDownloadService
    ) {
        super(injector);
    }

    ngOnInit() {
        this.getStatisticInfos();
    }

    ngAfterViewInit(): void {
        let self = this;
        self.loadTimer = setInterval(function() {
            self.getStatisticInfos();
        },self.MAX_LOAD_TIME);
    }

    ngOnDestroy() {
        clearInterval(this.loadTimer);
    }

    getStatisticInfos(event?: LazyLoadEvent) {
        this.spinner.show();
        this._statisticInfosServiceProxy.getAll(
            this.filterText,
            this.nameFilter,
            this.maxBeginTimeFilter,
            this.minBeginTimeFilter,
            this.maxEndTimeFilter,
            this.minEndTimeFilter,
            this.lMapNameFilter,
            '',
            0, 9999//            this.primengTableHelper.getMaxResultCount(this.paginator, event)
        ).subscribe(result => {
            this.primengTableHelper.totalRecordsCount = result.totalCount;
            this.primengTableHelper.records = result.items;
            // this.isLoading = false;
            this.spinner.hide();
        });
    }

    reloadPage(): void {
        this.getStatisticInfos(); //.changePage(this.paginator.getPage());
    }

    createStatisticInfo(): void {
        this.createOrEditStatisticInfoModal.show();
    }

    deleteStatisticInfo(statisticInfo: StatisticInfoDto): void {
        this.message.confirm(
            '',
            (isConfirmed) => {
                if (isConfirmed) {
                    this._statisticInfosServiceProxy.delete(statisticInfo.id)
                        .subscribe(() => {
                            this.reloadPage();
                            this.pMessage.add({severity:'success', key: 'tc', summary: this.l('SuccessfullyDeleted')});
                            // this.notify.success(this.l('SuccessfullyDeleted'));
                        });
                }
            }
        );
    }

    exportToExcel(): void {
        this._statisticInfosServiceProxy.getStatisticInfosToExcel(
            this.filterText,
            this.nameFilter,
            this.maxBeginTimeFilter,
            this.minBeginTimeFilter,
            this.maxEndTimeFilter,
            this.minEndTimeFilter,
            this.lMapNameFilter,
        )
            .subscribe(result => {
                this._fileDownloadService.downloadTempFile(result);
            });
    }
}
