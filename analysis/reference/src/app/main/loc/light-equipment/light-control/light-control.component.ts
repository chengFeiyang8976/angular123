import { Component, ViewChild, ChangeDetectorRef, Injector, Output, EventEmitter, ElementRef, OnInit, AfterViewInit } from '@angular/core';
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
import { OriganizationPersonComponent } from '../origanization-person/origanization-person.component';
import { CreateOrEditControlDto, ServicesControlService } from '@shared/service-light/service-light';

@Component({
    selector: 'createOrEditLightControlModal',
    templateUrl: './light-control.component.html',
    styleUrls: ['./light-control.component.less'],
    styles: [
        `
      :host >>> input:disabled {
        color: #ACA899;
        background: #00101a;
      }
    `
    ]
})

export class LightControlComponent extends AppComponentBase implements OnInit, AfterViewInit {
    @ViewChild('alarmRegionMapDiv', { static: false })
    alarmRegionMap: ElementRef;
    @ViewChild('bottomTabs', { static: false })
    staticTabs: TabsetComponent;
    @ViewChild('createOrEditModal', { static: true })
    modal: ModalDirective;
    @ViewChild('locAlarmLMapLookupTableModal', { static: true })
    locAlarmLMapLookupTableModal: LocAlarmLMapLookupTableModalComponent;
    @ViewChild('reportOriganzationModel', { static: false})
    reportOriganzationModel: OriganizationPersonComponent;
    @Output() modalSave: EventEmitter<any> = new EventEmitter<any>();

    active = false;
    saving = false;
    markerTreeData: TreeNode[];
    selectedMarkers: TreeNode[];
    selctedParents: TreeNode[];
    // 控台
    control: CreateOrEditControlDto = new CreateOrEditControlDto();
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
                    src: './assets/images/control.png'
                })
            )
        })
    });
    loadingMap = '/assets/images/loading.png';
    MAX_INTERACTION = 10;
    principal: string;
    department: string;
    selectControlLink = ['val1'];

    constructor(
        injector: Injector,
        private elementRef: ElementRef,
        private _lMapsServiceProxy: LMapsServiceProxy,
        private _arrayToTreeConverterService: ArrayToTreeConverterService,
        private _locAlarmsServiceProxy: LocAlarmsServiceProxy,
        private _controlService: ServicesControlService,
        private cd: ChangeDetectorRef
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
    // 弹框关闭触发
    initMonitorStyle() {
        // 关闭触发清空内存
    }
    show(record?: CreateOrEditControlDto): void {
        this.setLMapIdNull();
        if (!record) {
            // 添加
            this.control = new CreateOrEditControlDto();
            this.control.controlTableName = '';
            this.control.controlTableAddress = '';
            this.control.iP1 = '';
            this.control.port1 = '';
            this.control.iP2 = '';
            this.control.port2 = '';
            this.control.principal = '';
            this.control.ip = '';
            this.control.firmwareVersion = '';
            this.control.networkNumber = '';
            this.control.lMapId = -1;
            this.control.departMentId = -1;

            this.control.controlTablePosition = '';
            this.lMapName = '';
            this.selectControlLink = [];
          
            this.principal = '';
            this.department = '';
        } else {
            // 修改
            let _this = this;
            this._controlService.getControlById(record.id).subscribe(res => {
                _this.control = res;
                let map = this.getMap(res.lMapId);
                _this.selectControlLink = [];
                _this.lMapName = map['name'] || '';
                let marker = this.getMarker(Number(res.principal));
                let department = this.getDepartment(res.departMentId);
                _this.principal = marker ? marker.displayName : '';
                _this.department = department ? department.displayName : '';
                if (res.isOpenLinkNum) {
                    _this.selectControlLink.push('isOpenLinkNum');
                }
                if (res.isOpenLinkNum2) {
                    _this.selectControlLink.push('isOpenLinkNum2');
                }
                if (res.isOpenLinkNum3) {
                    _this.selectControlLink.push('isOpenLinkNum3');
                }
                _this.changeLMap().then(() => {
                    if (_this.control.controlTablePosition) {
                        let geojson = new GeoJSON();
                        let regionGeo = JSON.parse(_this.control.controlTablePosition);
                        regionGeo['geometry']['coordinates'] = _this.correctRegionY(regionGeo['geometry']['coordinates']);
                        let feature = geojson.readFeature(JSON.stringify(regionGeo));
                        _this.controlLayerSource.addFeature(feature);
                    }
                });
                _this.cd.detectChanges(); // 变更检测
            });
        }
        this.addInteractions();
        this.active = true;
        this.modal.show();
    }

    save(): void {
        if (!this.control.controlTableName || this.control.controlTableName.trim() === '') {
            this.pMessage.add({ severity: 'warn', key: 'tc', summary: '请输入控台名称' });
            return;
        }
        if (!this.validateLabel(this.control.controlTableName)) {
            this.pMessage.add({ severity: 'warn', key: 'tc', summary: '名称只支持大小写、汉字、数字和下划线' });
            return;
        }
        if (this.lMapName === '') {
            this.pMessage.add({ severity: 'warn', key: 'tc', summary: '请选择地图' });
            return;
        }
        if (!this.control.controlTableAddress || this.control.controlTableAddress.length !== 8) {
            this.pMessage.add({ severity: 'warn', key: 'tc', summary: 'mac地址长度错误' });
            return;
        }
        if (this.control.departMentId === -1) {
            this.pMessage.add({ severity: 'warn', key: 'tc', summary: '请选择组织机构' });
            return;
        }
        // if (this.control.principal === '') {
        //     this.pMessage.add({ severity: 'warn', key: 'tc', summary: '请选择负责人' });
        //     return;
        // }
        if (this.controlLayerSource.getFeatures().length === 0) {
            this.pMessage.add({ severity: 'warn', key: 'tc', summary: '请标记控台位置' });
            return;
        }
        if (this.control.iP1 === '') {
            this.pMessage.add({ severity: 'warn', key: 'tc', summary: 'iP不能为空' });
            return;
        }
        if (this.control.port1 === '') {
            this.pMessage.add({ severity: 'warn', key: 'tc', summary: '端口不能为空' });
            return;
        }
        if (this.control.iP2 === '') {
            this.pMessage.add({ severity: 'warn', key: 'tc', summary: 'iP不能为空' });
            return;
        }
        if (this.control.port2 === '') {
            this.pMessage.add({ severity: 'warn', key: 'tc', summary: '端口不能为空' });
            return;
        }
        if (this.control.ip === '') {
            this.pMessage.add({ severity: 'warn', key: 'tc', summary: 'iP不能为空' });
            return;
        }
        if (this.control.firmwareVersion === '') {
            this.pMessage.add({ severity: 'warn', key: 'tc', summary: '固件版本不能为空' });
            return;
        }
        if (this.control.networkNumber === ''||!this.control.networkNumber) {
            this.pMessage.add({ severity: 'warn', key: 'tc', summary: '网络号不能为空' });
            return;
        }       
        if (this.control.channelNumber === ''||!this.control.channelNumber) {
            this.pMessage.add({ severity: 'warn', key: 'tc', summary: '通道号不能为空' });
            return;
        }
        if (this.control.transferMode === ''||!this.control.transferMode) {
            this.pMessage.add({ severity: 'warn', key: 'tc', summary: '传送模式不能为空' });
            return;
        }
        if (this.control.networkNumber2 === ''||!this.control.networkNumber2) {
            this.pMessage.add({ severity: 'warn', key: 'tc', summary: '网络号不能为空' });
            return;
        }
        if (this.control.channelNumber2 === ''||!this.control.channelNumber2) {
            this.pMessage.add({ severity: 'warn', key: 'tc', summary: '通道号不能为空' });
            return;
        }
        if (this.control.transferMode2 === ''||!this.control.transferMode2) {
            this.pMessage.add({ severity: 'warn', key: 'tc', summary: '传送模式不能为空' });
            return;
        }
        if (this.control.networkNumber3 === ''||!this.control.networkNumber3) {
            this.pMessage.add({ severity: 'warn', key: 'tc', summary: '网络号不能为空' });
            return;
        }
        if (this.control.channelNumber3 === ''||!this.control.channelNumber3) {
            this.pMessage.add({ severity: 'warn', key: 'tc', summary: '通道号不能为空' });
            return;
        }
        if (this.control.transferMode3 === ''||!this.control.transferMode3) {
            this.pMessage.add({ severity: 'warn', key: 'tc', summary: '传送模式不能为空' });
            return;
        }
        this.saving = true;
        this.control.controlTablePosition = '{type: "Point", coordinates: []}';
        let feat = this.controlLayerSource.getFeatures();
        if (feat && feat.length > 0) {
            let convertor = new GeoJSON();
            let res = convertor.writeFeature(feat[0]);
            res = JSON.parse(res);
            // console.log(res);
            // 修正Y坐标
            res['geometry']['coordinates'] = this.correctRegionY(res['geometry']['coordinates']);
            this.control.controlTablePosition = JSON.stringify(res);
        }
        // console.log(this.control);
        this._controlService
            .createOrEdit(this.control)
            .pipe(
                finalize(() => {
                    this.saving = false;
                })
            )
            .subscribe(() => {
                this.controlLayerSource.clear(true);
                this.pMessage.add({ severity: 'success', key: 'tc', summary: '操作成功' });
                this.close();
                this.modalSave.emit(null);
            });
    }
    openSelectLMapModal() {
        this.locAlarmLMapLookupTableModal.id = this.control.lMapId;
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
        this.control.lMapId = null;
        this.lMapName = '';
        this.map.removeInteraction(this.drawEvent); // 清楚绘制围栏操作
        this.setMap(this.loadingMap, this.extent);
    }

    getNewLMapId() {
        this.control.lMapId = this.locAlarmLMapLookupTableModal.id;
        this.lMapName = this.locAlarmLMapLookupTableModal.displayName;
        let self = this;
        this.changeLMap().then(() => {
            self.controlLayerSource.clear(true);
        });
    }

    close(): void {
        this.initMonitorStyle();
        this.active = false;
        this.modal.hide();
        this.controlLayerSource.clear(true);
        // 清除图层
        this.setLMapIdNull();
    }
    // 改变地图
    changeLMap() {
        return new Promise((resolve, reject) => {
            if (!this.control.lMapId || this.control.lMapId === -1) {
                reject();
            } else {
                this._lMapsServiceProxy.getLMapForView(this.control.lMapId).subscribe((lyrmap) => {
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
    /**
     *
     * @param node 节点
     * @param id 查找的id
     * @param pic 1：查找标签，0：查找组织
     */
    private findRecursive(node: TreeNode, id: number, pic?: number): TreeNode {
        let fileType = pic === 1 ? 'markerId' : 'id';
        if (node.data[fileType] === id) {
            return node;
        }
        if (node.children) {
            for (let n of node.children) {
                let res = this.findRecursive(n, id, pic);
                if (res) {
                    return res;
                }
            }
        }
    }
    initAlarmParams() {
        // this.control.gatherRadius = '0';
        // this.control.overPersionCount = 0;
        // this.control.overSecond = '0';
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
            this.control[label] = value;
        } else {
            this.control[label] = '0';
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
        const { type, data } = result;
        const { id, displayName } = data;
        if (type === 1) {
            this.control.departMentId = id;
            this.department = displayName;
        } else if (type === 2) {
            this.control.principal = id;
            this.principal = displayName;
        }
    }
    // 限制输入框【16进制】,最长8字节
    setIdentify(event) {
        const pattern = /^[a-fA-F0-9]*$/;
        const MAX_LENGTH = 8;
        // console.log(this.getBetaLength(event.target.value));
        if (event.target.value.length <= MAX_LENGTH) {
            if (pattern.test(event.target.value)) {
                event.target.value = event.target.value.toUpperCase();
            } else {
                event.target.value = event.target.value.replace(/[^a-fA-F0-9]/g, '');
            }
            this.control.controlTableAddress = event.target.value;
        } else {
            return;
        }
    }
    onChangeCheck(event: boolean, label: string) {
        let is_exit = this.selectControlLink.indexOf(label);
        if (event) {
            if (is_exit === -1) {
                this.selectControlLink.push(label);
            }
        } else {
            if (is_exit !== -1) {
                this.selectControlLink.splice(is_exit, 1);
            }
        }
        this.control[label] = event;
    }
}
