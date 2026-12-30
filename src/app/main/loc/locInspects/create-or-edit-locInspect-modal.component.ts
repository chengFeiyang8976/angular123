import { Component, ViewChild, Injector, Output, EventEmitter, AfterViewInit, OnInit, ElementRef } from '@angular/core';
import { ModalDirective } from 'ngx-bootstrap/modal';
import { finalize } from 'rxjs/operators';
import { LocInspectsServiceProxy, CreateOrEditLocInspectDto, ListResultDtoOfMarkerOrganizationUnitViewDto, LMapsServiceProxy } from '@shared/service-proxies/service-proxies';
import { AppComponentBase } from '@shared/common/app-component-base';
import * as moment from 'moment';
import { StatisticInfoLMapLookupTableModalComponent } from '../statisticInfos/statisticInfo-lMap-lookup-table-modal.component';
import { TreeNode } from 'primeng/api';
import { ArrayToTreeConverterService } from '@shared/utils/array-to-tree-converter.service';
import Feature from 'ol/Feature';
import { Style, Fill, Stroke } from 'ol/style';
import VectorSource from 'ol/source/Vector';
import VectorLayer from 'ol/layer/Vector';
import GeoJSON from 'ol/format/GeoJSON';
import Map from 'ol/Map';
import View from 'ol/View';
import { getCenter, Extent } from 'ol/extent';
import ImageLayer from 'ol/layer/Image';
import Projection from 'ol/proj/Projection';
import Static from 'ol/source/ImageStatic';
import { TabsetComponent } from 'ngx-bootstrap/tabs';

import { Draw, Modify, Snap } from 'ol/interaction';
import GeometryType from 'ol/geom/GeometryType';
import { AppConsts } from '@shared/AppConsts';


@Component({
    selector: 'createOrEditLocInspectModal',
    templateUrl: './create-or-edit-locInspect-modal.component.html'
})
export class CreateOrEditLocInspectModalComponent extends AppComponentBase
    implements OnInit, AfterViewInit {
    @ViewChild('regionMapDiv', { static: false }) mapDivView: ElementRef;
    @ViewChild('bottomTabs', { static: false }) staticTabs: TabsetComponent;

    @ViewChild('createOrEditModal', { static: true }) modal: ModalDirective;
    @ViewChild('statisticInfoLMapLookupTableModal', { static: true }) statisticInfoLMapLookupTableModal: StatisticInfoLMapLookupTableModalComponent;


    @Output() modalSave: EventEmitter<any> = new EventEmitter<any>();

    active = false;
    saving = false;
    markerTreeData: TreeNode[];
    selectedMarkers: TreeNode[];
    startTime = '';
    endTime = '';

    locInspect: CreateOrEditLocInspectDto = new CreateOrEditLocInspectDto();
    lMapName = '';
    public map: Map;
    layer: ImageLayer;
    regionFeatures: Feature[] = [];
    styleRegion = new Style({
        fill: new Fill({
            color: 'rgba(255,255,255,0.2)'
        }),
        stroke: new Stroke({
            color: '#ff0000',
            width: 2
        })
    });
    childrenLayerSource = new VectorSource({
        features: this.regionFeatures,
        attributions: 'childenLayer'
    });
    childrenMapLayer = new VectorLayer({
        source: this.childrenLayerSource
    });

    constructor(
        injector: Injector,
        private _lMapsServiceProxy: LMapsServiceProxy,
        private _arrayToTreeConverterService: ArrayToTreeConverterService,
        private _locInspectsServiceProxy: LocInspectsServiceProxy
    ) {
        super(injector);
    } 
    ngOnInit() {
        let extent: Extent = [0, 0, 1200, 800];
        let projection = new Projection({
            code: 'xkcd-image',
            units: 'pixels',
            extent: extent
        });

        let sourceConfig = {
            attributions: '',
            url: '/assets/images/loading.png',
            projection: projection,
            imageExtent: extent
        };
        let layerSource: Static = new Static(sourceConfig);
        this.layer = new ImageLayer({
            visible: true,
            source: layerSource
        });

        this.map = new Map({
            controls: [],
            layers: [
                this.layer, this.childrenMapLayer
            ],
            view: new View({
                projection: projection,
                center: getCenter(extent),
                zoom: 2,
                maxZoom: 8
            })
        });

        let draw = new Draw({
            source: this.childrenLayerSource,
            type: GeometryType.LINE_STRING
        });
        draw.on('drawstart', evt => {
            this.childrenLayerSource.clear(true);
        });
        this.map.addInteraction(draw);
        let snap = new Snap({ source: this.childrenLayerSource });
        this.map.addInteraction(snap);
    }
    onShown() {
        this.map.setTarget(this.mapDivView.nativeElement);
    }

    ngAfterViewInit() {
        this.getTreeDataFromServer();
    }

    show(locInspectId?: number): void {

        if (!locInspectId) {
            this.locInspect = new CreateOrEditLocInspectDto();
            this.locInspect.id = locInspectId;
            this.locInspect.beginTime = moment("HH:mm");//.startOf('minute');
            this.startTime = moment().format('HH:mm');
            this.locInspect.endTime = moment("HH:mm");//.startOf('minute');
            this.endTime = moment().format('HH:mm');//.startOf('minute');
            this.lMapName = '';
            this.selectedMarkers = [];
            this.active = true;
            this.modal.show();
        } else {
            this._locInspectsServiceProxy.getLocInspectForEdit(locInspectId).subscribe(result => {
                this.locInspect = result.locInspect;
                this.startTime = this.locInspect.beginTime.format('HH:mm');//.startOf('minute');
                this.endTime = this.locInspect.endTime.format('HH:mm');//.startOf('minute');

                this.active = true;
                this.modal.show();
            });
        }
    }

    save(): void {

        if (this.lMapName === '') {
            abp.message.error('请选择地图');
            return;
        }
        if (!this.selectedMarkers.find(p => p.data.isMarker)) {
            abp.message.error('请选择标签');
            return;
        }
        if (this.childrenLayerSource.getFeatures().length === 0) {
            abp.message.error('请规划巡检路线');
            return;
        }
        this.saving = true;


        let st = this.startTime.split(':');
        let et = this.endTime.split(':');
        this.locInspect.beginTime = moment().set('hour', Number(st[0])).set('minute', Number(st[1]));
        this.locInspect.endTime = moment().set('hour', Number(et[0])).set('minute', Number(et[1]));

        let feat = this.childrenLayerSource.getFeatures();
        if (feat && feat.length > 0) {
            let convertor = new GeoJSON();
            let res = convertor.writeFeature(feat[0]);
            this.locInspect.regionGeojsonStr = res;
        }
        this.locInspect.markerIds = [];
        this.selectedMarkers.forEach(p => {
            if (p.data.isMarker) {
                this.locInspect.markerIds.push(p.data.markerId);
            }
        });
        // 暂时注释
        // this._locInspectsServiceProxy.createOrEdit(this.locInspect)
        //     .pipe(finalize(() => { this.saving = false; }))
        //     .subscribe(() => {
        //         this.notify.info(this.l('SavedSuccessfully'));
        //         this.close();
        //         this.modalSave.emit(null);
        //     });
        this.close();
    }

    close(): void {

        this.active = false;
        this.modal.hide();
    }
    openSelectLMapModal() {
        this.statisticInfoLMapLookupTableModal.id = this.locInspect.lMapId;
        this.statisticInfoLMapLookupTableModal.displayName = this.lMapName;
        this.statisticInfoLMapLookupTableModal.show();
    }


    setLMapIdNull() {
        this.locInspect.lMapId = null;
        this.lMapName = '';
    }


    getNewLMapId() {
        this.locInspect.lMapId = this.statisticInfoLMapLookupTableModal.id;
        this.lMapName = this.statisticInfoLMapLookupTableModal.displayName;
        this.changeLMap();
    }
    changeLMap() {
        if (!this.locInspect.lMapId) {
            return;
        }
        this._lMapsServiceProxy.getLMapForView(this.locInspect.lMapId).subscribe(lyrmap => {

            let lyrExtent: ol.Extent = [0, 0, lyrmap.lMap.width, lyrmap.lMap.height];
            let po: olx.ProjectionOptions = {
                code: 'xkcd-image',
                units: 'pixels',
                extent: [0, 0, lyrmap.lMap.width, lyrmap.lMap.height]
            };
            let lyrProjection = new Projection(po);
            this.layer.setSource(
                new Static({
                            attributions: '',
                            url: AppConsts.remoteServiceBaseUrl +
                                // '/File/DownloadBinaryFile?id=' +
                                lyrmap.lMap.filePath, // + '&contentType=application/x-png&fileName=' + lyr.lMap.name,
                            projection: lyrProjection,
                            imageExtent: lyrExtent
                })
            );
            this.map.setView(new View({
                projection: lyrProjection,
                center: getCenter(lyrExtent),
                zoom: 1.5,
                maxZoom: 4,
                minZoom: 0.5
            }));
        });

    }


    private getTreeDataFromServer(): void {
        let self = this;
        let items = JSON.parse(window.localStorage.getItem('markerTreeData'));
        this.markerTreeData = this._arrayToTreeConverterService.createTree(items,
            'parentId',
            'id',
            null,
            'children',
            [
                {
                    target: 'label',
                    targetFunction(item) {
                        return item.displayName;
                    }
                },
                {
                    target: 'expandedIcon',
                    value: 'fa fa-folder-open m--font-warning'
                },
                {
                    target: 'collapsedIcon',
                    value: 'fa fa-folder m--font-warning'
                },
                {
                    target: 'leaf',
                    targetFunction(item) {
                        return item.isMarker;
                    }
                },
                {
                    target: 'selectable',
                    value: true
                },
                {
                    target: 'icon',
                    targetFunction(item) {
                        if (item.isMarker) {
                            return 'fa fa-user m--font-warning';
                        } else {
                            return 'fa fa-folder m--font-warning';
                        }
                    }
                },
                {
                    target: 'memberCount',
                    targetFunction(item) {
                        return item.memberCount;
                    }
                },
                {
                    target: 'roleCount',
                    targetFunction(item) {
                        return item.roleCount;
                    }
                }
            ]);
        this.markerTreeData[0].expanded = true;
    }

    private findRecursive(node: TreeNode, markerid): TreeNode {
        if (node.data.markerId === markerid) {
            return node;
        }
        if (node.children) {
            for (let n of node.children) {
                let res = this.findRecursive(n, markerid);
                if (res) {
                    return res;
                }
            }
        }
    }


}
