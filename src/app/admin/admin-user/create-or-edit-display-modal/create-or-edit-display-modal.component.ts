import { Component, ViewChild, Injector, Output, EventEmitter, ElementRef, OnInit, AfterViewInit, Input } from '@angular/core';
import { ModalDirective } from 'ngx-bootstrap/modal';
import { AppComponentBase } from '@shared/common/app-component-base';
import { TabsetComponent } from 'ngx-bootstrap/tabs';
import { finalize } from 'rxjs/operators';
import Feature from 'ol/Feature';
import { Style, Fill, Stroke, Text as olText, Circle } from 'ol/style';
import VectorSource from 'ol/source/Vector';
import VectorLayer from 'ol/layer/Vector';
import GeoJSON from 'ol/format/GeoJSON';
import Point from 'ol/geom/Point';
import Map from 'ol/Map';
import View from 'ol/View';
import { getCenter, Extent } from 'ol/extent';
import ImageLayer from 'ol/layer/Image';
import Projection from 'ol/proj/Projection';
import Static from 'ol/source/ImageStatic';
import { Draw } from 'ol/interaction';
import GeometryType from 'ol/geom/GeometryType';
import {
  AccordingRoleServiceProxy,
  LMapsServiceProxy,
  OrganizationUnitServiceProxy,
	ListResultDtoOfOrganizationUnitDto,
  CreateOrEditAccordingRoleDto
} from '@shared/service-proxies/service-proxies';
import { AppConsts } from '@shared/AppConsts';
import { ArrayToTreeConverterService } from '@shared/utils/array-to-tree-converter.service';
@Component({
    selector: 'createOrEditDisplayModal',
    templateUrl: './create-or-edit-display-modal.component.html',
    styleUrls: ['./create-or-edit-display-modal.component.css'],
    styles: [`
      :host >>> .ui-picklist .ui-picklist-caption {
        background-color: rgb(0, 31, 48);
        border: 0;
        color: #fff;
      }
      :host >>> .ui-picklist .ui-picklist-filter-container {
        background-color: rgb(0, 31, 48);
      }
      :host >>> .ui-button {
        background-color: #037ca3;
        border-color: #037ca3
      }
      :host >>> .ui-button:enabled:focus {
        box-shadow: 0 0 0 0 #8dcdff;
      }
      :host >>> .ui-picklist .ui-picklist-list .ui-picklist-item:not(.ui-state-highlight):hover {
        background-color: rgba(255, 255, 255, .4);
      }
    `]
})
export class CreateOrEditDisplayModalComponent extends AppComponentBase
    implements OnInit, AfterViewInit {
    @ViewChild('createOrEditModal', { static: true }) modal: ModalDirective
    @ViewChild('displayRegionMapDiv', { static: false })
    displayRegionMap: ElementRef;
    @Output() modalSave: EventEmitter<any> = new EventEmitter<any>()
    
    active: boolean;
    public map: Map;
    extent: Extent = [0, 0, 1152, 328];
    loadingMap: string = '/assets/images/loading.png';
    layer: ImageLayer;
    saving: boolean;
    regionFeatures: Feature[] = [];
    markFeatures: Feature[] = [];
    styleRegion = new Style({
      fill: new Fill({
        color: 'rgba(255, 128, 128, .2)'
      }),
      stroke: new Stroke({
        color: '#ff8080',
        width: 2
      })
    });
    childrenLayerSource = new VectorSource({
      features: this.regionFeatures,
      attributions: '',
      wrapX: false
    });
    childrenMapLayer = new VectorLayer({
      source: this.childrenLayerSource,
      style: this.styleRegion
    });
    markSource = new VectorSource({
      features: this.markFeatures,
      attributions: ''
    });
    markLayer = new VectorLayer({
      source: this.markSource
    });
    // 主图ID
    lMapId: number = 1;
    drawCount: number = 1;
    draw: Draw;
    finishCoordinate_: any; // 绘制区域的标识坐标
    targetOri: any[];
    treeData: any[];
    displayParams: CreateOrEditAccordingRoleDto = new CreateOrEditAccordingRoleDto();

    constructor(
        injector: Injector,
        private _accordingRoleServiceProxy: AccordingRoleServiceProxy,
        private _lMapsServiceProxy: LMapsServiceProxy,
        private _organizationUnitService: OrganizationUnitServiceProxy,
        private _arrayToTreeConverterService: ArrayToTreeConverterService,
    ) {
        super(injector);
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
      this.layer = new ImageLayer({
        visible: true,
        source: new Static(sourceConfig)
      });
      this.map = new Map({
        controls: [],
        layers: [this.layer, this.childrenMapLayer, this.markLayer],
        view: new View({
          projection: projection,
          center: getCenter(this.extent),
          zoom: 3,
          maxZoom: 8
        })
      });
      let self = this;
      this.map.on('contextmenu', function(event) {
        event.preventDefault();
        self.map.removeInteraction(self.draw);
        let pixel = self.map.getEventPixel(event['originalEvent']);
        let features = self.map.forEachFeatureAtPixel(pixel, function(feature) {
          return feature as Feature;
        });
        if (features) {
          let markFeature = self.markSource.getFeatureById(features.getId());
          self.markSource.removeFeature(markFeature);
          self.childrenLayerSource.removeFeature(features);
        }
        self.addInteractions();
      });
    }

    ngAfterViewInit() {
      // this.getTreeDataFromServer()
    }

    	// 添加绘图交互
    addInteractions() {
      let self = this;
      self.draw = new Draw({
        source: self.childrenLayerSource,
        type: GeometryType.POLYGON,
        style: self.styleRegion
      });
      self.draw.on('drawstart', (evt) => {
        evt.preventDefault();
        const { finishCoordinate_ } = evt.target;
        let currentFeatures = self.childrenLayerSource.getFeatures();
        if (currentFeatures.length === 0) {
          self.drawCount = 1;
        }
        evt.feature.setId(self.drawCount);
        self.finishCoordinate_ = finishCoordinate_;
      });
      self.draw.on('drawend', (evt) => {
        evt.preventDefault();
        self.setMark(evt.feature.getId(), self.finishCoordinate_);
      })
      this.map.addInteraction(self.draw);
    }

    onShown() {
      this.map.setTarget(this.displayRegionMap.nativeElement);
    }

    setMark(id, coord) {
      let mark = new Feature({
        geometry: new Point(coord)
      });
      mark.setId(id);
      mark.setStyle(() => {
        return new Style({
          text: new olText({
            textAlign: 'center',
            //文本基线
            textBaseline: 'middle',
            //字体样式
            font: 'normal 18px 微软雅黑',
            //文本内容
            text: String(id),
            //填充样式
            fill: new Fill({
              color: '#fff'
            })
          })
        })
      });
      this.markFeatures.push(mark);
      this.markSource.addFeature(mark);
      this.drawCount++;
    }

    show(displayId?: number) {
      this.changeLMap();
      let self = this;
      if (!displayId) {
        this.displayParams = new CreateOrEditAccordingRoleDto();
        this.displayParams.name = '';
        this.displayParams.rangeRegions = '';
        this.displayParams.organizationIds = '';
      } else {
        this._accordingRoleServiceProxy.getAccordingRoleForView(displayId).subscribe((result: CreateOrEditAccordingRoleDto) => {
          self.displayParams.id = result.id;
          self.displayParams.name = result.name;
          self.displayParams.rangeRegions = result.rangeRegions;
          self.displayParams.organizationIds = result.organizationIds;
          if (self.displayParams.rangeRegions) {
            let geojson = new GeoJSON();
            let aRegion = JSON.parse(self.displayParams.rangeRegions);
            aRegion.forEach(element => {
              element['geometry']['coordinates'][0] = self.correctRegionY(element['geometry']['coordinates']);
              let feature = geojson.readFeature(JSON.stringify(element));
              self.childrenLayerSource.addFeature(feature);
              self.setMark(feature.getId(), element['geometry']['coordinates'][0][0]);
            });
          }
        })
      }
      this._organizationUnitService.getOrganizationUnits().subscribe((result: ListResultDtoOfOrganizationUnitDto) => {
        self.targetOri = [];
        self.treeData = self.prepareTreeData(result.items);
        // console.log(self.treeData)
        let finallTreeData = [].concat(self.treeData);
        if (self.displayParams.organizationIds !== '') {
          let organizationIds = self.displayParams.organizationIds.split(',');
          organizationIds.forEach((element) => {
            let targetIndex: number
            let isExit = self.treeData.find((item, index) => {
              if (item.id === Number(element)) {
                targetIndex = index;
                return true;
              }
            });
            if (isExit) {
              self.targetOri.push(isExit);
              self.treeData.splice(targetIndex, 1);
            }
          });
        }
      });
      this.active = true;
      this.modal.show();
    }

    // 修正Y坐标
    correctRegionY(coordinates) {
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

    changeLMap() {
      if (!this.lMapId) return
      this.childrenLayerSource.clear(true);
      this.addInteractions();
      this._lMapsServiceProxy.getLMapForBackground(this.lMapId).subscribe((lyrmap) => {
        let lyrExtent: ol.Extent = [0, 0, lyrmap.lMap.width, lyrmap.lMap.height];
        this.extent = lyrExtent || this.extent;
        this.setMap(AppConsts.remoteServiceBaseUrl + lyrmap.lMap.filePath, this.extent);
      });
    }

    setMap(url: string, extent: any) {
      let po: olx.ProjectionOptions = {
        code: 'xkcd-image',
        units: 'pixels',
        extent: extent
      };
      let lyrProjection = new Projection(po);
      this.layer.setSource(
        new Static({
          attributions: '',
          url,
          projection: lyrProjection,
          imageExtent: extent
        })
      );
      this.map.setView(
        new View({
          projection: lyrProjection,
          center: getCenter(extent),
          zoom: 1.5,
          maxZoom: 4,
          minZoom: 0.5
        })
      );
      this.childrenLayerSource.clear(true);
    }
  
    save() {
      if (!this.displayParams.name || this.displayParams.name.trim() === '') {
        this.pMessage.add({ severity: 'warn', key: 'tc', summary: '请输入角色名' });
        return;
      }
      if (!this.validateLabel(this.displayParams.name)) {
        this.pMessage.add({ severity: 'warn', key: 'tc', summary: '名称只支持大小写、汉字、数字和下划线' });
        return;
      }
      if (this.childrenLayerSource.getFeatures().length === 0) {
        this.pMessage.add({ severity: 'warn', key: 'tc', summary: '请选择显示区域' });
        return;
      }
      if (this.targetOri.length === 0) {
        this.pMessage.add({ severity: 'warn', key: 'tc', summary: '请选择组织' });
        return;
      }
      this.displayParams.organizationIds = this.targetOri.map(item => item.id).join(',');
      let self = this;
      let feat = this.childrenLayerSource.getFeatures();
      if (feat && feat.length > 0) {
        let aRegion: any[] = [];
        feat.forEach(item => {
          let convertor = new GeoJSON();
          let res = convertor.writeFeature(item);
          res = JSON.parse(res);
          res['geometry']['coordinates'][0] = self.correctRegionY(res['geometry']['coordinates']);
          aRegion.push(res);
        })
        self.displayParams.rangeRegions = JSON.stringify(aRegion);
      }
      this._accordingRoleServiceProxy
        .createOrEdit(self.displayParams as CreateOrEditAccordingRoleDto)
        .pipe(
          finalize(() => {
            self.saving = false;
          })
        )
        .subscribe((result) => {
          self.pMessage.add({ severity: 'success', key: 'tc', summary: self.displayParams.id ? '修改成功' : '添加成功' });
          self.close();
          self.modalSave.emit(null);
        })
    }

    close() {
      this.drawCount = 1;
      this.finishCoordinate_ = [];
      this.targetOri = [];
      this.treeData = [];
      this.markSource.clear();
      this.childrenLayerSource.clear();
      this.map.removeInteraction(this.draw);
      this.modal.hide()
    }

    private getTreeDataFromServer(): void {
      let self = this;
      // this._organizationUnitService.getOrganizationUnits().subscribe((result: ListResultDtoOfOrganizationUnitDto) => {
      //   self.treeData = self.prepareTreeData(result.items);
      //   // console.log(self.treeData)
      //   self.targetOri = [];
      // });
    }

    prepareTreeData(items: any) {
      let result: any[] = [];
      let parentNode: any;
      let THIRD_B = 3;
      for (let i=0; i<items.length; i++) {
        items[i]['title'] = '';
        items[i]['level'] = items[i]['code'].split('.').length;
        if (items[i]['parentId'] === null) {
          parentNode = items[i];
          items[i]['title'] = parentNode['displayName'];
        } else {
          let currentParent = items.find(item => item.id === items[i]['parentId']);
          if (parentNode && items[i]['level'] === THIRD_B) {
            items[i]['title'] = parentNode['displayName'] + '-' + currentParent['displayName'] + '-' + items[i]['displayName'];
          } else {
            items[i]['title'] = currentParent['displayName'] + '-' + items[i]['displayName'];
          }
        }
        result.push(items[i]);
      }
      return result;
    }
    onMoveToSource(event) {
      console.log(event)
    }
}
