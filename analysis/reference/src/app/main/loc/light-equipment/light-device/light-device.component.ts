import { Component, ViewChild, Injector, Output, EventEmitter, ElementRef, OnInit, AfterViewInit } from '@angular/core';
import { ModalDirective } from 'ngx-bootstrap/modal';
import { TabsetComponent } from 'ngx-bootstrap/tabs';
import { finalize } from 'rxjs/operators';
import {
    LocAlarmsServiceProxy,
    LMapsServiceProxy
} from '@shared/service-proxies/service-proxies';
import { AppComponentBase } from '@shared/common/app-component-base';
import { LocAlarmLMapLookupTableModalComponent } from '../../locAlarms/locAlarm-lMap-lookup-table-modal.component';
import { ArrayToTreeConverterService } from '@shared/utils/array-to-tree-converter.service';
import Feature from 'ol/Feature';
import {Style, Fill, Stroke, Circle as CircleStyle, Icon} from 'ol/style';
import VectorSource from 'ol/source/Vector';
import VectorLayer from 'ol/layer/Vector';
import GeoJSON from 'ol/format/GeoJSON';
import Map from 'ol/Map';
import View from 'ol/View';
import { getCenter, Extent } from 'ol/extent';
import ImageLayer from 'ol/layer/Image';
import Projection from 'ol/proj/Projection';
import Static from 'ol/source/ImageStatic';
import { Draw } from 'ol/interaction';
import GeometryType from 'ol/geom/GeometryType';
import { AppConsts } from '@shared/AppConsts';
import { TreeNode } from 'primeng/api';
import IconAnchorUnits from 'ol/style/IconAnchorUnits';
import { ServicesLightService, CreateOrEditLightDto, ServicesControlService } from '@shared/service-light/service-light';
import { LightControlTableComponent } from '../light-control-table/light-control-table.component';

@Component({
    selector: 'createOrEditLightDeviceModal',
    templateUrl: './light-device.component.html',
    styleUrls: ['./light-device.component.less'],
    styles: [
        `
      :host >>> input:disabled {
        color: #ACA899;
        background: #00101a;
      }
    `
    ]
})

export class LightDeviceComponent extends AppComponentBase implements OnInit, AfterViewInit {
    @ViewChild('alarmRegionMapDiv', { static: false })
    alarmRegionMap: ElementRef;
    @ViewChild('bottomTabs', { static: false })
    staticTabs: TabsetComponent;
    @ViewChild('createOrEditModal', { static: true })
    modal: ModalDirective;
    @ViewChild('locAlarmLMapLookupTableModal', { static: true })
    locAlarmLMapLookupTableModal: LocAlarmLMapLookupTableModalComponent;
    @ViewChild('lightControlTableModel', { static: false }) lightControlTableModel: LightControlTableComponent;
    @Output() modalSave: EventEmitter<any> = new EventEmitter<any>();

    active = false;
    saving = false;
    markerTreeData: TreeNode[];
    selectedMarkers: TreeNode[];
    selctedParents: TreeNode[];
    // 控台
    form: CreateOrEditLightDto = new CreateOrEditLightDto();
    // 监控方式
    monitorStyle = [0, 1, 0, 0, 0];
    lMapName = '';
    public map: Map;
    layer: ImageLayer;
    labelDisabled = {
        OverPersionCountDisabled: true,
        OverSecondDisabled: true,
        GatherRadiusDisabled: true
    };
    drawEvent: Draw;
    drawType = GeometryType.POINT;
    extent: Extent = [0, 0, 1152, 328];
    disabledRegion: Boolean;
    // 监控输出选项'
    selectedCategories: number = 0;
    styleRegion = new Style({
        fill: new Fill({
            color: 'rgba(255, 128, 128, .2)'
        }),
        stroke: new Stroke({
            color: '#ff8080',
            width: 2
        }),
        image: new CircleStyle({
            radius: 7,
            fill: new Fill({
                color: '#ff8080',
            }),
        })
    });
    // 控制台图层
    controlFeatures: Feature[] = [];
    controlLayerSource = new VectorSource({
        features: this.controlFeatures,
        attributions: 'videoLayer'
    });
    controlMapLayer = new VectorLayer({
        source: this.controlLayerSource,
        style: new Style({
            image: new Icon(
                ({
                    anchor: [35, 65],
                    anchorXUnits: IconAnchorUnits.PIXELS,
                    anchorYUnits: IconAnchorUnits.PIXELS,
                    //图标缩放比例
                    scale: 0.5,
                    //透明度
                    opacity: .9,
                    //图标的url
                    src: './assets/images/light.png'
                })
            )
        })
    });
    loadingMap = '/assets/images/loading.png';
    MAX_INTERACTION = 10;
    principal: string;
    department: string;
    selectControlLabel: string;
    aLink: any[] = [{
        id: 1,
        label: '链路一',
        value: 1
    }, {
        id: 2,
        label: '链路二',
        value: 2
    }, {
        id: 3,
        label: '链路三',
        value: 3
    }];

    constructor(
        injector: Injector,
        private elementRef: ElementRef,
        private _lMapsServiceProxy: LMapsServiceProxy,
        private _arrayToTreeConverterService: ArrayToTreeConverterService,
        private _locAlarmsServiceProxy: LocAlarmsServiceProxy,
        private _lightService: ServicesLightService,
        private _controlService: ServicesControlService
    ) {
        super(injector);
    }

    ngAfterViewInit() {
        this.getTreeDataFromServer();
    }

    ngOnInit() {
        let projection = new Projection({
            code: 'xkcd-image',
            units: 'pixels',
            extent: this.extent
        });
        let sourceConfig = {
            attributions: '',
            url: this.loadingMap,
            projection: projection,
            imageExtent: this.extent
        };
        let layerSource: Static = new Static(sourceConfig);
        this.layer = new ImageLayer({
            visible: true,
            source: layerSource
        });
        this.map = new Map({
            controls: [],
            layers: [this.layer, this.controlMapLayer],
            view: new View({
                projection: projection,
                center: getCenter(this.extent),
                zoom: 2,
                maxZoom: 8
            })
        });
        this.addInteractions();
    }
    // 添加绘图交互
    addInteractions() {
        this.controlLayerSource.clear(true);
        let self = this;
        let mapInteractionLength = this.map.getInteractions().getLength();
        if (mapInteractionLength < this.MAX_INTERACTION) {
            this.drawEvent = new Draw({
                source: self.controlLayerSource,
                type: self.drawType
            });
            this.drawEvent.on('drawstart', (evt) => {
                // tslint:disable-next-line:no-unused-expression
                (self.lMapName === '') && self.pMessage.add({ severity: 'warn', key: 'tc', summary: '请选择地图' });
                self.controlLayerSource.clear(true);
            });
            this.map.addInteraction(self.drawEvent);
        }
    }
    onShown() {
        this.map.setTarget(this.alarmRegionMap.nativeElement);
    }
    show(record?: any): void {
        this.setLMapIdNull();
        if (!record) {
            // 添加
            this.form = new CreateOrEditLightDto();
            this.form.lightAddress = '';
            this.form.controlTableId = -1;
            this.form.lightName = '';
            this.form.lightPosition = '';
            this.form.lMapId = -1;
            this.form.netWorkNumber = 0;
            this.form.linkNumber = 0;
            this.form.channelNumber = 0;
            this.form.transferMode = 0;
            this.form.lightHeight=0;
            this.lMapName = '';
            this.active = true;
            this.modal.show();
        } else {
            // 修改
            let self = this;
            // console.log(record);
            this.form = Object.assign({}, record);
            this.selectedCategories = this.form.linkNumber || 0;
            // console.log(this.form);
            this.getControl(record.controlTableId);
            this.lMapName = this.getMapInfo(record.lMapId);
            this.active = true;
            this.modal.show();
            this.changeLMap().then(() => {
                if (self.form.lightPosition) {
                    let geoJson = new GeoJSON();
                    let regionGeo = JSON.parse(self.form.lightPosition);
                    regionGeo['geometry']['coordinates'] = self.correctRegionY(regionGeo['geometry']['coordinates']);
                    let feature = geoJson.readFeature(JSON.stringify(regionGeo));
                    self.controlLayerSource.addFeature(feature);
                }
            });
        }
        this.addInteractions();
    }
    getMapInfo(id: number) {
        if (id === -1) {
            return '请选择';
        } else {
            let map = this.getMap(id);
            console.log('map：', map);
            return map ? map['name'] : '请选择';
        }
    }

    save(): void {
        if (!this.form.lightName || this.form.lightName.trim() === '') {
            this.pMessage.add({ severity: 'warn', key: 'tc', summary: '请输入控台名称' });
            return;
        }
        if (!this.validateLabel(this.form.lightName)) {
            this.pMessage.add({ severity: 'warn', key: 'tc', summary: '名称只支持大小写、汉字、数字和下划线' });
            return;
        }
        if (this.lMapName === '') {
            this.pMessage.add({ severity: 'warn', key: 'tc', summary: '请选择地图' });
            return;
        }
        if (!this.form.lightAddress) {
            this.pMessage.add({ severity: 'warn', key: 'tc', summary: '请输入Mac地址' });
            return;
        }
        if (this.form.lightAddress && this.getBetaLength(this.form.lightAddress) < 12) {
            this.pMessage.add({ severity: 'warn', key: 'tc', summary: 'Mac地址长度不足12位' });
            return;
        }
        // console.log(this.form.controlTableId);
        if (!this.form.controlTableId || this.form.controlTableId === -1) {
            this.pMessage.add({ severity: 'warn', key: 'tc', summary: '请选择控台' });
            return;
        }
        if (this.selectedCategories !== 0) {
            this.form.linkNumber = this.selectedCategories;
            if (!this.form.netWorkNumber || this.form.controlTableId === 0) {
                this.pMessage.add({ severity: 'warn', key: 'tc', summary: '请输入网络号' });
                return;
            }
            if (!this.form.channelNumber || this.form.channelNumber === 0) {
                this.pMessage.add({ severity: 'warn', key: 'tc', summary: '请输入通道号' });
                return;
            }
            if (!this.form.transferMode || this.form.transferMode === 0) {
                this.pMessage.add({ severity: 'warn', key: 'tc', summary: '请输入传输模式' });
                return;
            }
        }
        this.form.lightPosition = '{type: "Point", coordinates: []}';
        let feat = this.controlLayerSource.getFeatures();
        if (feat && feat.length > 0) {
            let convertor = new GeoJSON();
            let res = convertor.writeFeature(feat[0]);
            res = JSON.parse(res);
            // console.log(res);
            // 修正Y坐标
            res['geometry']['coordinates'] = this.correctRegionY(res['geometry']['coordinates']);
            this.form.lightPosition = JSON.stringify(res);
        }
        // console.log(this.form.lMapId);
        this.saving = true;
        this._lightService
            .createOrEdit(this.form)
            .pipe(
                finalize(() => {
                    this.saving = false;
                })
            )
            .subscribe(() => {
                this.controlLayerSource.clear(true);
                this.pMessage.add({ severity: 'success', key: 'tc', summary: '操作成功' });
                this.close();
                this.modalSave.emit(1);
            });
    }
    openSelectLMapModal() {
        this.locAlarmLMapLookupTableModal.id = this.form.lMapId;
        this.locAlarmLMapLookupTableModal.displayName = this.lMapName;
        this.locAlarmLMapLookupTableModal.show();
    }
    // 修正Y坐标
    correctRegionY(coordinates: any[]) {
        if (Object.prototype.toString.call(coordinates) === '[object Array]') {
            let aCoordinates = coordinates;
            aCoordinates[1] = this.extent[3] - aCoordinates[1];
            return aCoordinates;
        }
        return [];
    }
    setLMapIdNull() {
        this.form.lMapId = null;
        this.lMapName = '';
        this.map.removeInteraction(this.drawEvent); // 清楚绘制围栏操作
        this.setMap(this.loadingMap, this.extent);
    }

    getNewLMapId() {
        this.form.lMapId = this.locAlarmLMapLookupTableModal.id;
        // console.log(this.locAlarmLMapLookupTableModal);
        this.lMapName = this.locAlarmLMapLookupTableModal.displayName;
        let self = this;
        this.changeLMap().then(() => {
            self.controlLayerSource.clear(true);
        });
    }

    close(): void {
        this.active = false;
        this.modal.hide();
        this.controlLayerSource.clear(true);
        this.disabledRegion = false;
        // // 清除图层
        this.setLMapIdNull();
        // this.modalSave.emit(2);
    }
    // 改变地图
    changeLMap() {
        return new Promise((resolve, reject) => {
            if (!this.form.lMapId || this.form.lMapId === -1) {
                reject();
            } else {
                this._lMapsServiceProxy.getLMapForView(this.form.lMapId).subscribe((lyrmap) => {
                    let lyrExtent: ol.Extent = [0, 0, lyrmap.lMap.width, lyrmap.lMap.height];
                    this.extent = lyrExtent || this.extent;
                    this.setMap(AppConsts.remoteServiceBaseUrl + lyrmap.lMap.filePath, this.extent);
                    resolve(lyrmap);
                });
            }
        });
    }
    // 设置地图
    setMap(url: string, extent: any) {
        let po: olx.ProjectionOptions = {
            code: 'xkcd-image',
            units: 'pixels',
            extent: this.extent
        };
        let lyrProjection = new Projection(po);
        this.layer.setSource(
            new Static({
                attributions: '',
                url,
                projection: lyrProjection,
                imageExtent: this.extent
            })
        );
        this.map.setView(
            new View({
                projection: lyrProjection,
                center: getCenter(this.extent),
                zoom: 1.5,
                maxZoom: 4,
                minZoom: 0.5
            })
        );
        this.controlLayerSource.clear(true);
    }

    private getTreeDataFromServer(): void {
        let items = JSON.parse(window.localStorage.getItem('markerTreeData'));
        this.markerTreeData = this._arrayToTreeConverterService.createTree(
            items,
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
            ]
        );
        if (this.markerTreeData.length > 0) {
            this.markerTreeData[0].expanded = true;
        }
        console.log(this.markerTreeData);
    }
    initAlarmParams() {
    }
    // 取消选择时出发
    onNodeUnselect(event: any) {
        const { parent } = event.node;
        if (parent) {
            let parentId = parent['data']['id'];
            this.spliceMarkers(parentId);
        }
    }

    onChangeNumber(event: any, label: string) {
        const { value } = event.target;
        let reg = /^[0-9]+$/;
        if (reg.test(value)) {
            this.form[label] = value;
        } else {
            this.form[label] = '0';
        }
    }

    spliceMarkers(parentId: number) {
        for (let i = 0; i < this.selectedMarkers.length; i++) {
            let item = this.selectedMarkers[i];
            if (item['data']['id'] === parentId) {
                this.selectedMarkers.splice(i, 1);
                let id = item['data']['parentId'];
                if (!id) {
                    return;
                } else {
                    this.spliceMarkers(id);
                }
            }
        }
    }
    // 获取选择的组织/人员
    getSelectNode(result) {
        const { id, displayName } = result;
        this.selectControlLabel = displayName;
        this.form.controlTableId = id;
    }
    // 限制输入框【16进制】,最长4字节
    setIdentify(event) {
        const pattern = /^[a-fA-F0-9]*$/;
        const MAX_LENGTH = 12;
        if (this.getBetaLength(event.target.value) <= MAX_LENGTH) {
            if (pattern.test(event.target.value)) {
                event.target.value = event.target.value.toUpperCase();
            } else {
                event.target.value = event.target.value.replace(/[^a-fA-F0-9]/g, '');
            }
            this.form.lightAddress = event.target.value;
        } else {
            return;
        }
    }

    getBetaLength(str: string) {
        let bytesCount = 0;
        for (let i = 0; i < str.length; i++) {
            let c = str.charAt(i);
            if (/^[\u0000-\u00ff]$/.test(c)) {
                bytesCount += 1;
            } else {
                bytesCount += 2;
            }
        }
        return bytesCount;
    }

    getControl(id: number) {
        this._controlService.getControlById(id).subscribe(result => {
            // console.log(result);
            // @ts-ignore
            const { controlTableName } = result;
            this.selectControlLabel = controlTableName;
        });
    }

    checkLinkNumber(e, v) {
        this.selectedCategories = v;
        // console.log(this.selectedCategories);
    }
}
