import { Component, ViewChild, Injector, Output, EventEmitter, ElementRef, OnInit, AfterViewInit, Input } from '@angular/core';
import { ModalDirective } from 'ngx-bootstrap/modal';
import { finalize } from 'rxjs/operators';
import { LMapsServiceProxy, CreateOrEditIpCameraDto, IpCamerasServiceProxy } from '@shared/service-proxies/service-proxies';
import { AppComponentBase } from '@shared/common/app-component-base';
import { TabsetComponent } from 'ngx-bootstrap/tabs';
import { VideoLMapLookupTableModalComponent } from './video-lMap-lookup-table-modal.component';
import Feature from 'ol/Feature';
import { Style, Fill, Stroke, Icon } from 'ol/style';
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
import Point from 'ol/geom/Point';
import GeometryType from 'ol/geom/GeometryType';
import { AppConsts } from '@shared/AppConsts';
import IconAnchorUnits from 'ol/style/IconAnchorUnits';

@Component({
    selector: 'createOrEditVideoModal',
    templateUrl: './create-or-edit-video-modal.component.html'
})
export class CreateOrEditVideoModalComponent extends AppComponentBase
    implements OnInit {
    @ViewChild('createOrEditModal', { static: true }) modal: ModalDirective;
    @ViewChild('bottomTabs', { static: false }) staticTabs: TabsetComponent;
    @ViewChild('regionMapDiv', { static: false }) regionMap: ElementRef;
    @ViewChild('videoLMapLookupTableModal', { static: true }) videoLMapLookupTableModal: VideoLMapLookupTableModalComponent;
    @Output() modalSave: EventEmitter<any> = new EventEmitter<any>();
    @Input() videos: any;

    active = false;
    saving = false;
    lMapName = '';
    disabledSwitch: Boolean;
    public map: Map;
    layer: ImageLayer;
    regionFeatures: Feature[] = [];
    videoFeatures: Feature[] = [];
    extent: Extent = [ 0, 0, 1152, 328 ];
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
    videoLayerSource = new VectorSource({
        features: this.videoFeatures,
        attributions: 'videoLayer'
    });
    childrenMapLayer = new VectorLayer({
        source: this.childrenLayerSource
    });
    videoMapLayer = new VectorLayer({
        source: this.videoLayerSource,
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
                    src: './assets/images/monitor.png'
                })
            )
        })
    });
    lVideo: CreateOrEditIpCameraDto = new CreateOrEditIpCameraDto();
    draw: Draw;
    loadingMap: string = '/assets/images/loading.png';
    constructor(
        injector: Injector,
        private _lMapsServiceProxy: LMapsServiceProxy,
        private _ipCamerasServiceProxy: IpCamerasServiceProxy
    ) {
        super(injector);
    }

    ngOnInit() {
        // let extent: Extent = [0, 0, 1200, 800];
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
            layers: [
                this.layer, this.childrenMapLayer, this.videoMapLayer
            ],
            view: new View({
                projection: projection,
                center: getCenter(this.extent),
                zoom: 1,
                maxZoom: 8
            })
        });
        // this.addInteraction();
    }
    addInteraction() {
      let self = this;
      this.draw = new Draw({
        source: self.childrenLayerSource,
        type: GeometryType.POLYGON
      });
      this.draw.on('drawstart', (event) => {
        event.preventDefault();
        const { finishCoordinate_ } = event.target;
        self.videoLayerSource.clear();
        let vFet = new Feature({
          geometry: new Point(finishCoordinate_)
        });
        self.videoLayerSource.addFeature(vFet);
        self.childrenLayerSource.clear(true);
      });
      // console.log(this.draw)
      this.map.addInteraction(self.draw);
    }
    // 弹框显示触发
    onShown() {
        this.map.setTarget(this.regionMap.nativeElement);
    }
    show(lVideoId?: number): void {
        this.childrenLayerSource.clear(true);
        this.videoLayerSource.clear(true);
        let defaultVideo = this.videos.find(item => item['ipCamera']['isDefault'] === 1);
        if (defaultVideo && (defaultVideo['ipCamera']['id'] !== lVideoId)) {
          this.disabledSwitch = true;
        }
        this.setLMapIdNull();
        this.lVideo = new CreateOrEditIpCameraDto();
        if (!lVideoId) {
            this.lVideo.id = lVideoId;
            let po: olx.ProjectionOptions = {
                code: 'xkcd-image',
                units: 'pixels',
                extent: this.extent
            };
            let lyrProjection = new Projection(po);
            this.layer.setSource(
                new Static({
                      attributions: '',
                      url:  '/assets/images/loading.png',
                      projection: lyrProjection,
                      imageExtent: this.extent
                })
            );
            this.active = true;
            this.modal.show();
        } else {
            let self = this;
            self._ipCamerasServiceProxy.getIpCameraForEdit(lVideoId).subscribe(result => {
                self.lVideo = result.ipCamera;
                if (result.ipCamera.geoVideoString !== null) {
                    let feature = new GeoJSON().readFeature(result.ipCamera.geoVideoString);
                    self.videoLayerSource.addFeature(feature);
                }
                self.lMapName = result.lMapName;
                self.active = true;
                self.modal.show();
                self.changeLMap().then(res => {
                    if (result.ipCamera.geoRegionString) {
                        let regionGeo = JSON.parse(result.ipCamera.geoRegionString);
                        regionGeo['geometry']['coordinates'][0] = self.correctRegionY(regionGeo['geometry']['coordinates']);
                        let feature = new GeoJSON().readFeature(JSON.stringify(regionGeo));
                        self.childrenLayerSource.addFeature(feature);
                    }
                });
            });
        }
        this.addInteraction();
    }
    // 保存
    save(): void {
      if (!this.lVideo.urlAddress || this.lVideo.urlAddress.trim() === '') {
        // abp.message.error('请填写视频地址');
        this.pMessage.add({ severity: 'warn', key: 'tc', summary: '请填写视频地址' });
        return;
      }
      if (!this.validateUrl(this.lVideo.urlAddress)) {
        this.pMessage.add({ severity: 'warn', key: 'tc', summary: 'rtsp地址只能由字母、数字、下划线、@|?|:|&|/.组成'});
        return;
      }
      if (!this.lVideo.name || this.lVideo.name.trim() === '') {
        // abp.message.error('请填写视频名称');
        this.pMessage.add({ severity: 'warn', key: 'tc', summary: '请填写视频名称' });
        return;
      }
      // if (!this.validateLabel(this.lVideo.name)) {
      //   this.pMessage.add({ severity: 'warn', key: 'tc', summary: '名称只支持大小写、汉字、数字和下划线' });
      //   return;
      // }
      if (this.lMapName === '' || typeof this.lMapName === 'undefined') {
          // abp.message.error('请选择地图');
          this.pMessage.add({ severity: 'warn', key: 'tc', summary: '请选择地图' });
          return;
      }
      if (this.childrenLayerSource.getFeatures().length === 0) {
          // abp.message.error('请选择区域');
          this.pMessage.add({ severity: 'warn', key: 'tc', summary: '请绘制摄像头区域' });
          return;
      }
      this.saving = true;
      let feat = this.childrenLayerSource.getFeatures();
      let videoFet = this.videoLayerSource.getFeatures();
      if (videoFet && videoFet.length > 0) {
          let convertor = new GeoJSON();
          let res = convertor.writeFeature(videoFet[0]);
          this.lVideo.geoVideoString = res;
      }
      if (feat && feat.length > 0) {
          let convertor = new GeoJSON();
          let res = convertor.writeFeature(feat[0]);
          res = JSON.parse(res);
          // 修正Y坐标
          res['geometry']['coordinates'][0] = this.correctRegionY(res['geometry']['coordinates']);
          this.lVideo.geoRegionString  = JSON.stringify(res);
          // let convertor = new GeoJSON();
      }
      this._ipCamerasServiceProxy.createOrEdit(this.lVideo)
      .pipe(finalize(() => {this.saving = false;}))
      .subscribe((res) => {
        this.childrenLayerSource.clear(true);
        // abp.notify.info(this.l('SavedSuccessfully'));
        this.pMessage.add({ severity: 'success', key: 'tc', summary: this.l('SavedSuccessfully') });
        this.close();
        this.modalSave.emit(null);
      })
    }
    correctRegionY(coordinates)  {
      if (Object.prototype.toString.call(coordinates) === '[object Array]') {
        let aCoordinates = coordinates[0];
        coordinates = aCoordinates.map((item) => {
          item[1] = this.extent[3] - item[1];
          return item;
        });
        return coordinates;
      }
      return [];
    }
    close(): void {
        this.active = false;
        this.disabledSwitch = false;
        this.map.removeInteraction(this.draw);
        this.modal.hide();
    }
    openSelectLMapModal() {
      this.staticTabs.tabs[0].active = true;
      this.videoLMapLookupTableModal.id = this.lVideo.lMapId;
      this.videoLMapLookupTableModal.displayName = this.lMapName;
      this.videoLMapLookupTableModal.show();
    }
    getNewLMapId() {
      this.lVideo.lMapId = this.videoLMapLookupTableModal.id;
      this.lMapName = this.videoLMapLookupTableModal.displayName;
      let self = this;
      this.changeLMap().then(() => {
        self.childrenLayerSource.clear(true);
        self.videoLayerSource.clear(true);
      });
    }
    setLMapIdNull() {
        this.lVideo.lMapId = null;
        this.lMapName = '';
		this.map.removeInteraction(this.draw); // 清楚绘制围栏操作
		this.setMap(this.loadingMap, this.extent);
    }
    // 设置地图
	setMap(url, extent) {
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
		this.childrenLayerSource.clear(true);
	}
    changeLMap() {
      if (!this.lVideo.lMapId) {
          return;
      }
      return new Promise((resolve, reject) => {
        let self = this;
        this._lMapsServiceProxy.getLMapForView(this.lVideo.lMapId).subscribe(lyrmap => {
              let lyrExtent: ol.Extent = [0, 0, lyrmap.lMap.width, lyrmap.lMap.height];
              self.extent = lyrExtent || self.extent;
              self.setMap(AppConsts.remoteServiceBaseUrl + lyrmap.lMap.filePath, self.extent);
              resolve(lyrmap);
          });
      })
    }
    handleChangeSwitch(event) {
      const { checked } = event;
      this.lVideo.isDefault = checked ? 1 : 0;
    }
    handleChangeSwitch1(event) {
      const { checked } = event;
      this.lVideo.isOpenCamera = checked ? true : false;
    }
}
