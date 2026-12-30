import { ElementRef,Component, ViewChild, Injector, Output, EventEmitter, OnInit,ViewEncapsulation,AfterViewInit } from '@angular/core';
import { ModalDirective } from 'ngx-bootstrap/modal';
import {
    OrganizationUnitServiceProxy,
    LMapsServiceProxy
} from '@shared/service-proxies/service-proxies';
import { AppComponentBase } from '@shared/common/app-component-base';
import { ArrayToTreeConverterService } from '@shared/utils/array-to-tree-converter.service';
import { ServicesTimeControlService, CreateOrEditLightDto, ServicesLightService } from '@shared/service-light/service-light';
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
import { Draw, Snap } from 'ol/interaction';
import GeometryType from 'ol/geom/GeometryType';
import { AppConsts } from '@shared/AppConsts';
import IconAnchorUnits from 'ol/style/IconAnchorUnits';
import { TreeNode } from 'primeng/api';

@Component({
    selector: 'lightPositionModel',
    templateUrl: './light-Position.component.html',
    styleUrls: ['./light-Position.component.less'],
    encapsulation: ViewEncapsulation.None,
    styles: [`
        :host >>> .ui-slider-horizontal{
            position: absolute !important;
            top: 50%;
            transform: translateY(-50%);
        }
    `]
})

export class lightPositionComponent extends AppComponentBase  implements OnInit, AfterViewInit{
    @ViewChild('createOrEditModal', { static: true })
    modal: ModalDirective;
    @ViewChild('alarmRegionMapDiv', { static: false })
	alarmRegionMap: ElementRef;
    @Output() modalSave: EventEmitter<any> = new EventEmitter<any>();
    active = false;
    saving = false;
    markerTreeData: TreeNode[];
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
    mapCode=0;
    form: CreateOrEditLightDto = new CreateOrEditLightDto();

    constructor(
        injector: Injector,
        private _organizationUnitService: OrganizationUnitServiceProxy,
        private _arrayToTreeConverterService: ArrayToTreeConverterService,
        private _timeControlService: ServicesTimeControlService,
        private _lMapsServiceProxy: LMapsServiceProxy,
        private _lightService: ServicesLightService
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

    setLMapIdNull() {
        this.form.lMapId = null;
		this.lMapName = '';
		this.map.removeInteraction(this.drawEvent); // 清楚绘制围栏操作
		this.setMap(this.loadingMap, this.extent);
	}
   
    show(record: any,flag:boolean): void {  
        this.setLMapIdNull();		
        console.log(record);
        console.log(flag);
        let self = this;
        this.form = Object.assign({}, record);
        console.log(this.form);
        this.lMapName = this.getMapInfo(record.lMapId);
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
    getMapInfo(id: number) {
        if (id === -1) {
            return '请选择';
        } else {
            let map = this.getMap(id);
            console.log('map：', map);
            return map ? map['name'] : '请选择';
        }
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
    // 改变地图
    changeLMap() {
        return new Promise((resolve, reject) => {
            if (!this.form.lMapId || this.form.lMapId === -1) {
                reject();
            } else {
                this._lMapsServiceProxy.getLMapForView(this.form.lMapId).subscribe((lyrmap) => {
                  console.log(lyrmap);
                    let lyrExtent: ol.Extent = [0, 0, lyrmap.lMap.width, lyrmap.lMap.height];
                    this.extent = lyrExtent || this.extent;
                    this.setMap(AppConsts.remoteServiceBaseUrl + lyrmap.lMap.filePath, this.extent);
                    resolve(lyrmap);
                });
            }
        });
    }
    close(is_refer?: boolean): void {
        this.active = false;
        this.modal.hide();
        this.modalSave.emit(is_refer);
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
}

