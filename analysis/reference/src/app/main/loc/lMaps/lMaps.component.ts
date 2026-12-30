import { Component, Injector, ViewChild, OnInit, AfterViewInit, OnDestroy } from '@angular/core';
import { LMapsServiceProxy, LMapDto, CreateOrEditIpCameraDto, MapSplitType } from '@shared/service-proxies/service-proxies';
import { AppComponentBase } from '@shared/common/app-component-base';
import { IpCamerasServiceProxy } from '@shared/service-proxies/service-proxies';
import { CreateOrEditLMapModalComponent } from './create-or-edit-lMap-modal.component';
import { CreateOrEditVideoModalComponent } from './create-or-edit-video-modal.component';
import { ViewLMapModalComponent } from './view-lMap-modal.component';
import { appModuleAnimation } from '@shared/animations/routerTransition';
import { Table } from 'primeng/components/table/table';
import { Paginator } from 'primeng/components/paginator/paginator';
import { LazyLoadEvent } from 'primeng/components/common/lazyloadevent';
import * as _ from 'lodash';
import { AppConsts } from '@shared/AppConsts';
import { HttpClient } from '@angular/common/http';
import { finalize } from 'rxjs/operators';
import { FileUpload } from 'primeng/primeng';
import { SelectItem } from 'primeng/api';

@Component({
    templateUrl: './lMaps.component.html',
    styleUrls: ['./lMaps.component.less'],
    animations: [appModuleAnimation()]
})
export class LMapsComponent extends AppComponentBase implements OnInit, OnDestroy, AfterViewInit {

    @ViewChild('createOrEditLMapModal', { static: true }) createOrEditLMapModal: CreateOrEditLMapModalComponent;
    @ViewChild('createOrEditVideoModal', {static: true}) createOrEditVideoModal: CreateOrEditVideoModalComponent;
    @ViewChild('viewLMapModalComponent', { static: true }) viewLMapModal: ViewLMapModalComponent;
    @ViewChild('dataTable', { static: true }) dataTable: Table;
    @ViewChild('paginator', { static: true }) paginator: Paginator;
    @ViewChild('ExcelFileUpload', { static: true }) IniFileUpload: FileUpload;
    uploadUrl: string;
    currentTabIdx = 0;
    advancedFiltersAreShown = false;
    filterText = '';
    skipCount = 0; // 页码，默认从0开始
    maxResultCount = 20; // 每页最多显示条数
    skipCount1 = 0; // 页码，默认从0开始
    maxResultCount1 = 20; // 每页最多显示条数
    maxCodeFilter: number;
    maxCodeFilterEmpty: number;
    minCodeFilter: number;
    minCodeFilterEmpty: number;
    nameFilter = '';
    maxTypeFilter: number;
    maxTypeFilterEmpty: number;
    minTypeFilter: number;
    minTypeFilterEmpty: number;
    filePathFilter = '';
    maxWidthFilter: number;
    maxWidthFilterEmpty: number;
    minWidthFilter: number;
    minWidthFilterEmpty: number;
    maxHeightFilter: number;
    maxHeightFilterEmpty: number;
    minHeightFilter: number;
    minHeightFilterEmpty: number;
    maxCurrentLeftTopYFilter: number;
    maxCurrentLeftTopYFilterEmpty: number;
    minCurrentLeftTopYFilter: number;
    minCurrentLeftTopYFilterEmpty: number;
    maxCurrentLeftTopXFilter: number;
    maxCurrentLeftTopXFilterEmpty: number;
    minCurrentLeftTopXFilter: number;
    minCurrentLeftTopXFilterEmpty: number;
    maxCurrentRigthBottomYFilter: number;
    maxCurrentRigthBottomYFilterEmpty: number;
    minCurrentRigthBottomYFilter: number;
    minCurrentRigthBottomYFilterEmpty: number;
    maxCurrentRigthBottomXFilter: number;
    maxCurrentRigthBottomXFilterEmpty: number;
    minCurrentRigthBottomXFilter: number;
    minCurrentRigthBottomXFilterEmpty: number;
    maxCankaoCurrentLeftTopYFilter: number;
    maxCankaoCurrentLeftTopYFilterEmpty: number;
    minCankaoCurrentLeftTopYFilter: number;
    minCankaoCurrentLeftTopYFilterEmpty: number;
    maxCankaoCurrentLeftTopXFilter: number;
    maxCankaoCurrentLeftTopXFilterEmpty: number;
    minCankaoCurrentLeftTopXFilter: number;
    minCankaoCurrentLeftTopXFilterEmpty: number;
    maxCankaoCurrentRigthBottomYFilter: number;
    maxCankaoCurrentRigthBottomYFilterEmpty: number;
    minCankaoCurrentRigthBottomYFilter: number;
    minCankaoCurrentRigthBottomYFilterEmpty: number;
    maxCankaoCurrentRigthBottomXFilter: number;
    maxCankaoCurrentRigthBottomXFilterEmpty: number;
    minCankaoCurrentRigthBottomXFilter: number;
    minCankaoCurrentRigthBottomXFilterEmpty: number;
    maxCankaoFullMapLeftTopYFilter: number;
    maxCankaoFullMapLeftTopYFilterEmpty: number;
    minCankaoFullMapLeftTopYFilter: number;
    minCankaoFullMapLeftTopYFilterEmpty: number;
    maxCankaoFullMapLeftTopXFilter: number;
    maxCankaoFullMapLeftTopXFilterEmpty: number;
    minCankaoFullMapLeftTopXFilter: number;
    minCankaoFullMapLeftTopXFilterEmpty: number;
    maxCankaoFullMapRigthBottomYFilter: number;
    maxCankaoFullMapRigthBottomYFilterEmpty: number;
    minCankaoFullMapRigthBottomYFilter: number;
    minCankaoFullMapRigthBottomYFilterEmpty: number;
    maxCankaoFullMapRigthBottomXFilter: number;
    maxCankaoFullMapRigthBottomXFilterEmpty: number;
    minCankaoFullMapRigthBottomXFilter: number;
    minCankaoFullMapRigthBottomXFilterEmpty: number;
    maxRelatedLeftTopXFilter: number;
    maxRelatedLeftTopXFilterEmpty: number;
    minRelatedLeftTopXFilter: number;
    minRelatedLeftTopXFilterEmpty: number;
    maxRelatedLeftTopYFilter: number;
    maxRelatedLeftTopYFilterEmpty: number;
    minRelatedLeftTopYFilter: number;
    minRelatedLeftTopYFilterEmpty: number;
    maxRelatedpRigthBottomXFilter: number;
    maxRelatedpRigthBottomXFilterEmpty: number;
    minRelatedpRigthBottomXFilter: number;
    minRelatedpRigthBottomXFilterEmpty: number;
    maxRelatedpRigthBottomYFilter: number;
    maxRelatedpRigthBottomYFilterEmpty: number;
    minRelatedpRigthBottomYFilter: number;
    minRelatedpRigthBottomYFilterEmpty: number;
    maxHorizontalSizeFilter: number;
    maxHorizontalSizeFilterEmpty: number;
    minHorizontalSizeFilter: number;
    minHorizontalSizeFilterEmpty: number;
    maxVerticalSizeFilter: number;
    maxVerticalSizeFilterEmpty: number;
    minVerticalSizeFilter: number;
    minVerticalSizeFilterEmpty: number;
    splitTypeFilter = -1;
    fileDisabled: boolean; // 禁用文件上传
    isSearchList: boolean;

    mapSplitType = MapSplitType;
    camerasInfo = {totalRecordsCount: 0, records: []};
    isLoading = true;
    loadTimer: any; // 加载数据定时器
    MAX_LOAD_TIME: number = 60 * 1000; // 定时刷新间隔
    PermissionView=false;//只查看权限
    cameraList: SelectItem[] = [];
    identifyIDFilter = '';
    constructor(
        injector: Injector,
        private _lMapsServiceProxy: LMapsServiceProxy,
        private _httpClient: HttpClient,
        private _ipCamerasServiceProxy: IpCamerasServiceProxy
    ) {
        super(injector);
        this.uploadUrl = AppConsts.remoteServiceBaseUrl + '/File/ImportMapInfoFromInt';
    }

    getLMaps(event?: LazyLoadEvent) {
        this.spinner.show();
        this.maxResultCount = this.getTableViewMaxCount();
        if(this.maxResultCount<15)
        {
            this.maxResultCount=20;           
        }
        const _this = this;
        this._lMapsServiceProxy.getAll(
            this.filterText,
            this.maxCodeFilter == null ? this.maxCodeFilterEmpty : this.maxCodeFilter,
            this.minCodeFilter == null ? this.minCodeFilterEmpty : this.minCodeFilter,
            this.nameFilter,
            this.maxTypeFilter == null ? this.maxTypeFilterEmpty : this.maxTypeFilter,
            this.minTypeFilter == null ? this.minTypeFilterEmpty : this.minTypeFilter,
            this.filePathFilter,
            this.maxWidthFilter == null ? this.maxWidthFilterEmpty : this.maxWidthFilter,
            this.minWidthFilter == null ? this.minWidthFilterEmpty : this.minWidthFilter,
            this.maxHeightFilter == null ? this.maxHeightFilterEmpty : this.maxHeightFilter,
            this.minHeightFilter == null ? this.minHeightFilterEmpty : this.minHeightFilter,
            this.maxCurrentLeftTopYFilter == null ? this.maxCurrentLeftTopYFilterEmpty : this.maxCurrentLeftTopYFilter,
            this.minCurrentLeftTopYFilter == null ? this.minCurrentLeftTopYFilterEmpty : this.minCurrentLeftTopYFilter,
            this.maxCurrentLeftTopXFilter == null ? this.maxCurrentLeftTopXFilterEmpty : this.maxCurrentLeftTopXFilter,
            this.minCurrentLeftTopXFilter == null ? this.minCurrentLeftTopXFilterEmpty : this.minCurrentLeftTopXFilter,
            this.maxCurrentRigthBottomYFilter == null ? this.maxCurrentRigthBottomYFilterEmpty : this.maxCurrentRigthBottomYFilter,
            this.minCurrentRigthBottomYFilter == null ? this.minCurrentRigthBottomYFilterEmpty : this.minCurrentRigthBottomYFilter,
            this.maxCurrentRigthBottomXFilter == null ? this.maxCurrentRigthBottomXFilterEmpty : this.maxCurrentRigthBottomXFilter,
            this.minCurrentRigthBottomXFilter == null ? this.minCurrentRigthBottomXFilterEmpty : this.minCurrentRigthBottomXFilter,
            this.maxCankaoCurrentLeftTopYFilter == null ? this.maxCankaoCurrentLeftTopYFilterEmpty : this.maxCankaoCurrentLeftTopYFilter,
            this.minCankaoCurrentLeftTopYFilter == null ? this.minCankaoCurrentLeftTopYFilterEmpty : this.minCankaoCurrentLeftTopYFilter,
            this.maxCankaoCurrentLeftTopXFilter == null ? this.maxCankaoCurrentLeftTopXFilterEmpty : this.maxCankaoCurrentLeftTopXFilter,
            this.minCankaoCurrentLeftTopXFilter == null ? this.minCankaoCurrentLeftTopXFilterEmpty : this.minCankaoCurrentLeftTopXFilter,
            this.maxCankaoCurrentRigthBottomYFilter == null ? this.maxCankaoCurrentRigthBottomYFilterEmpty : this.maxCankaoCurrentRigthBottomYFilter,
            this.minCankaoCurrentRigthBottomYFilter == null ? this.minCankaoCurrentRigthBottomYFilterEmpty : this.minCankaoCurrentRigthBottomYFilter,
            this.maxCankaoCurrentRigthBottomXFilter == null ? this.maxCankaoCurrentRigthBottomXFilterEmpty : this.maxCankaoCurrentRigthBottomXFilter,
            this.minCankaoCurrentRigthBottomXFilter == null ? this.minCankaoCurrentRigthBottomXFilterEmpty : this.minCankaoCurrentRigthBottomXFilter,
            this.maxCankaoFullMapLeftTopYFilter == null ? this.maxCankaoFullMapLeftTopYFilterEmpty : this.maxCankaoFullMapLeftTopYFilter,
            this.minCankaoFullMapLeftTopYFilter == null ? this.minCankaoFullMapLeftTopYFilterEmpty : this.minCankaoFullMapLeftTopYFilter,
            this.maxCankaoFullMapLeftTopXFilter == null ? this.maxCankaoFullMapLeftTopXFilterEmpty : this.maxCankaoFullMapLeftTopXFilter,
            this.minCankaoFullMapLeftTopXFilter == null ? this.minCankaoFullMapLeftTopXFilterEmpty : this.minCankaoFullMapLeftTopXFilter,
            this.maxCankaoFullMapRigthBottomYFilter == null ? this.maxCankaoFullMapRigthBottomYFilterEmpty : this.maxCankaoFullMapRigthBottomYFilter,
            this.minCankaoFullMapRigthBottomYFilter == null ? this.minCankaoFullMapRigthBottomYFilterEmpty : this.minCankaoFullMapRigthBottomYFilter,
            this.maxCankaoFullMapRigthBottomXFilter == null ? this.maxCankaoFullMapRigthBottomXFilterEmpty : this.maxCankaoFullMapRigthBottomXFilter,
            this.minCankaoFullMapRigthBottomXFilter == null ? this.minCankaoFullMapRigthBottomXFilterEmpty : this.minCankaoFullMapRigthBottomXFilter,
            this.maxRelatedLeftTopXFilter == null ? this.maxRelatedLeftTopXFilterEmpty : this.maxRelatedLeftTopXFilter,
            this.minRelatedLeftTopXFilter == null ? this.minRelatedLeftTopXFilterEmpty : this.minRelatedLeftTopXFilter,
            this.maxRelatedLeftTopYFilter == null ? this.maxRelatedLeftTopYFilterEmpty : this.maxRelatedLeftTopYFilter,
            this.minRelatedLeftTopYFilter == null ? this.minRelatedLeftTopYFilterEmpty : this.minRelatedLeftTopYFilter,
            this.maxRelatedpRigthBottomXFilter == null ? this.maxRelatedpRigthBottomXFilterEmpty : this.maxRelatedpRigthBottomXFilter,
            this.minRelatedpRigthBottomXFilter == null ? this.minRelatedpRigthBottomXFilterEmpty : this.minRelatedpRigthBottomXFilter,
            this.maxRelatedpRigthBottomYFilter == null ? this.maxRelatedpRigthBottomYFilterEmpty : this.maxRelatedpRigthBottomYFilter,
            this.minRelatedpRigthBottomYFilter == null ? this.minRelatedpRigthBottomYFilterEmpty : this.minRelatedpRigthBottomYFilter,
            this.maxHorizontalSizeFilter == null ? this.maxHorizontalSizeFilterEmpty : this.maxHorizontalSizeFilter,
            this.minHorizontalSizeFilter == null ? this.minHorizontalSizeFilterEmpty : this.minHorizontalSizeFilter,
            this.maxVerticalSizeFilter == null ? this.maxVerticalSizeFilterEmpty : this.maxVerticalSizeFilter,
            this.minVerticalSizeFilter == null ? this.minVerticalSizeFilterEmpty : this.minVerticalSizeFilter,
            this.splitTypeFilter,
            '',
            _this.skipCount, _this.maxResultCount
        ).subscribe(result => {
            _this.primengTableHelper.totalRecordsCount = result.totalCount;
            _this.primengTableHelper.records = result.items;
            _this.spinner.hide();
            _this.getLayers();
            
        });
    }
 // 分页查询
 paginate(event: any) {
    const { page } = event;
    this.skipCount = page;
    this.getLMaps();
}
 // 分页查询
 paginate1(event: any) {
    const { page } = event;
    this.skipCount1 = page;
    this.getIpCameras();
}
    ngOnInit(): void {
        console.log("PermissionView:"+AppConsts.PermissionView);
        if(AppConsts.PermissionView==undefined)
        {
            AppConsts.PermissionView=false;
        }
        if(AppConsts.PermissionView==true)
        {
            this.PermissionView=true;          
        } 
        else
        {
            this.PermissionView=false;           
        }
        this.getLMaps();
    }

    ngAfterViewInit() {
        let self = this;
        self.loadTimer = setInterval(function() {
            self.reloadPage();
        }, self.MAX_LOAD_TIME);
    }

    reloadPage(): void {
      if (this.currentTabIdx === 0) {
        this.getLMaps();
      } else if (this.currentTabIdx === 1) {
        this.getIpCameras(null);
      }
    }

    createLMap(): void {
        this.createOrEditLMapModal.show();
    }
    importLMap(data: { files: File }): void {
        const formData: FormData = new FormData();
        const file = data.files[0];
        const self = this;
        formData.append('file', file, file.name);
        this.isLoading = true;
        this.fileDisabled = true;
        this._httpClient
            .post<any>(self.uploadUrl, formData)
            .pipe(finalize(() => self.IniFileUpload.clear()))
            .subscribe(response => {
                if (response.success) {
                    self.pMessage.add({severity: 'success', key: 'tc', summary: '导入成功'});
                    self.reloadPage();
                } else if (response.error != null) {
                    self.pMessage.add({severity: 'error', key: 'tc', summary: '导入失败', detail: response.error.message});
                }
                self.fileDisabled = false;
                self.isLoading = false;
            });
    }
    onUploadiniError(): void {
      this.pMessage.add({severity: 'error', key: 'tc', summary: '导入失败'});
    }
    deleteLMap(lMap: LMapDto): void {
        this.message.confirm(
            '请确保首先删除与地图关联的报警、考核和摄像头信息，然后再删除地图，否则地图无法删除，提示服务器错误！',
            (isConfirmed) => {
                if (isConfirmed) {
                    this._lMapsServiceProxy.delete(lMap.id)
                        .subscribe(() => {
                            this.reloadPage();
                            this.pMessage.add({severity: 'success', key: 'tc', summary: this.l('SuccessfullyDeleted')});
                            // this.notify.success(this.l('SuccessfullyDeleted'));
                        });
                }
            }
        );
    }
    // 删除摄像头
    deleteCamera(lVideo: CreateOrEditIpCameraDto): void {
        this.message.confirm(
            '确定要删除该摄像头？',
            (isConfirmed) => {
                if (isConfirmed) {
                    this._ipCamerasServiceProxy.delete(lVideo.id)
                        .subscribe(() => {
                            this.reloadPage();
                            this.pMessage.add({severity: 'success', key: 'tc', summary: this.l('SuccessfullyDeleted')});
                            // this.notify.success(this.l('SuccessfullyDeleted'));
                        });
                }
            }
        );
    }
    getAllIpCameras(){
        let that=this;
        that.cameraList =[];
        this._ipCamerasServiceProxy.getAll(
            '',
            '',
            '',
            0, 10000
        ).subscribe(result => {
            console.log(result.items);
            result.items.forEach((item) => {
                that.cameraList = [
                    ...that.cameraList,
                    {
                        label:
                            item.ipCamera.name +
                            '(' +
                            item.ipCamera.urlAddress +
                            ')',
                        value: {
                            id: item.ipCamera.id,
                            macaddr: item.ipCamera.urlAddress,
                            labelName: item.ipCamera.name,
                        },
                    },
                ];
            });
        });
        
    }
    getIpCameras(event?: LazyLoadEvent) {
        this.spinner.show();
        this.maxResultCount1 = this.getTableViewMaxCount();
        if(this.maxResultCount1<15)
        {
            this.maxResultCount1=20;           
        }
        this._ipCamerasServiceProxy.getAll(
            this.identifyIDFilter,
            '',
            '',
            this.skipCount1, this.maxResultCount1
        ).subscribe(result => {
            this.spinner.hide();
            this.camerasInfo.totalRecordsCount = result.totalCount;
            this.camerasInfo.records = result.items;
        });
    }
    // 筛选标签
    onSelectCamera(event: any): void {
        const { value } = event;
        if (value) {
            this.identifyIDFilter = value['macaddr'];
        } else {
            this.identifyIDFilter = '';
        }
        this.skipCount = 0;
        this.isSearchList = true;
        this.getIpCameras(null);
    }
    //  切换栏目
    tabSelect(tabidx: number): void {
      this.currentTabIdx = tabidx;
      this.skipCount=0;
      this.skipCount1=0;
      if (this.currentTabIdx === 0) {
          this.getLMaps(null);
      } else if (this.currentTabIdx === 1) {
          this.getIpCameras(null);
          this.getAllIpCameras();
      }
    }
    createVideo(id: number): void {
      this.createOrEditVideoModal.show(id);
    }

    ngOnDestroy() {
        clearInterval(this.loadTimer);
    }

    private getLayers(): void {
        let layerTreeData = [
            {
                label: '总图',
                data: null,
                expandedIcon: 'fa fa-folder-open',
                collapsedIcon: 'fa fa-folder',
                children: [],
            },
        ];
        let self = this;
        this._lMapsServiceProxy.getMapList().subscribe((res) => {
            self.spinner.hide();
            if (res.length < 1) {
                return;
            }
            let bigMapHeight = 0;
            let biglyr = res.find((p) => p.lMap.type === 0);
            bigMapHeight = biglyr.lMap.height;
            res.sort((a, b) => a.lMap.code - b.lMap.code).forEach((lyr) => {
                if (lyr.lMap.type !== 0) {
                    layerTreeData[0].children.push({
                        label: lyr.lMap.name,
                        data: lyr,
                        expandedIcon: 'fa fa-folder-open',
                        collapsedIcon: 'fa fa-folder',
                    });
                } else {
                    layerTreeData[0].label = lyr.lMap.name;
                    layerTreeData[0].data = lyr;
                }
            });
            window.localStorage.setItem(
                'layerTreeData',
                JSON.stringify(layerTreeData)
            );
        });
    }
}
