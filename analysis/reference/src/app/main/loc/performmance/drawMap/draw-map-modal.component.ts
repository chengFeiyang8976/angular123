import { Component, ViewChild, Input, Injector, Output, EventEmitter, ElementRef, OnInit, AfterViewInit } from '@angular/core';
import { ModalDirective } from 'ngx-bootstrap/modal';
import {
	CreateOrEditStatisticInfoDto,
	LMapDto
} from '@shared/service-proxies/service-proxies';
import { AppComponentBase } from '@shared/common/app-component-base';
import { TreeNode } from 'primeng/api';
import Feature from 'ol/Feature';
import { Style, Fill, Stroke, Icon } from 'ol/style';
import IconAnchorUnits from "ol/style/IconAnchorUnits";
import VectorSource from 'ol/source/Vector';
import VectorLayer from 'ol/layer/Vector';
import GeoJSON from 'ol/format/GeoJSON';
import Map from 'ol/Map';
import Point from "ol/geom/Point";
import View from 'ol/View';
import { getCenter, Extent } from 'ol/extent';
import ImageLayer from 'ol/layer/Image';
import Projection from 'ol/proj/Projection';
import Static from 'ol/source/ImageStatic';
import { TabsetComponent } from 'ngx-bootstrap/tabs';
import { Draw } from 'ol/interaction';
import GeometryType from 'ol/geom/GeometryType';
import { AppConsts } from '@shared/AppConsts';
@Component({
	selector: 'drawMapModal',
	styleUrls: ['./draw-map-modal.component.less'],
	templateUrl: './draw-map-modal.component.html'
})
export class DrawMapModalComponent extends AppComponentBase implements OnInit, AfterViewInit {
	@ViewChild('regionMapDiv', { static: false })
	mapDivView: ElementRef;
	@ViewChild('bottomTabs', { static: false })
	staticTabs: TabsetComponent;
	@ViewChild('createOrEditModal', { static: true })
	modal: ModalDirective;
	@Input() mapVaule: any;
	@Output() modalSave: EventEmitter<any> = new EventEmitter<any>();

	active = false;
	saving = false;
	markerTreeData: TreeNode[];
	statisticInfo: CreateOrEditStatisticInfoDto = new CreateOrEditStatisticInfoDto();
	lMapName = '';
	extent: Extent = [0, 0, 1200, 800];
	public map: Map;
	layer: ImageLayer;
	regionFeatures: Feature[] = [];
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
		attributions: 'childenLayer'
	});
	childrenMapLayer = new VectorLayer({
		source: this.childrenLayerSource,
		style: this.styleRegion
	});
	loadingMap: string = '/assets/images/loading.png';
	draw: Draw;
	features: Feature[] = [];
	vectorSource = new VectorSource({
		features: this.features,
		attributions: "",
	});
	markLayer = new VectorLayer({
		source: this.vectorSource,
	});
	diaTitle: string = '绘制区域';

	constructor(
		injector: Injector
	) {
		super(injector);
	}

	ngAfterViewInit() {}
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
			layers: [this.layer, this.childrenMapLayer, this.markLayer],
			view: new View({
				projection: projection,
				center: getCenter(this.extent),
				zoom: 2,
				maxZoom: 8
			})
		});

		this.draw = new Draw({
			source: this.childrenLayerSource,
			type: GeometryType.POLYGON,
			style: this.styleRegion
		});
		this.draw.on('drawstart', (evt) => {
			this.childrenLayerSource.clear(true);
		});

		this.draw.on('drawend', (evt) => {
		});
		this.map.addInteraction(this.draw);
	}
	onShown() {
		this.map.setTarget(this.mapDivView.nativeElement);
	}
	onMapSelect() { }
	show(regionValue?: string, record?: any): void {
		this.initSource();
		if (record) {
			this.diaTitle = '最后位置';
			this.map.removeInteraction(this.draw);
			const { mapcode, x, y } = record;
			let mapVaule = this.getMapByCode(Number(mapcode));
			this.changeLMap(mapVaule).then(() => {
				if(x === 0 && y === 0) {
					return;
				}
				let correctY = this.extent[3] - y;
				let coord = [x, correctY];
				const mark = new Feature({
					type: "icon",
					geometry: new Point(coord),
				});
				mark.setStyle(() => {
					return new Style({
						image: new Icon({
								anchor: [10, 20],
								anchorXUnits: IconAnchorUnits.PIXELS,
								anchorYUnits: IconAnchorUnits.PIXELS,
								//图标缩放比例
								scale: 0.75,
								//透明度
								opacity: 1,
								//图标的url
								src: './assets/images/People/1/2.png'
						})
					});
			})
			this.features.push(mark);
			this.vectorSource.addFeature(mark);
			})
		} else if (regionValue && regionValue !== '') {
			this.map.addInteraction(this.draw);
			this.changeLMap(this.mapVaule)
			let geojson = new GeoJSON();
			let regionGeo = JSON.parse(regionValue);
			regionGeo['geometry']['coordinates'][0] = this.correctRegionY(regionGeo['geometry']['coordinates']);
			let feature = geojson.readFeature(JSON.stringify(regionGeo));
			this.childrenLayerSource.addFeature(feature);
		} else {
			this.map.addInteraction(this.draw);
			this.changeLMap(this.mapVaule)
		}
		this.active = true;
		this.modal.show();
	}
	initSource() {
		this.childrenLayerSource.clear(true);
		this.vectorSource.clear(true);
	}
	// 修正Y坐标
	correctRegionY(coordinates: any) {
		if (Object.prototype.toString.call(coordinates) === '[object Array]') {
			let aCoordinates = coordinates[0];
			coordinates = aCoordinates.map((item: any) => {
				item[1] = this.extent[3] - item[1];
				return item;
			});
			return coordinates;
		}
		return [];
	}

	getMapByCode(code: number) {
		let layerTreeData = window.localStorage.getItem('layerTreeData');
		layerTreeData = JSON.parse(layerTreeData);
		if (code === 1) {
			return layerTreeData[0]['data']['lMap'];
		} else {
			let result = layerTreeData[0]['children'].find(item => item['data']['lMap']['code'] === code);
			return result['data']['lMap'];
		}
	}

	save(): void {
		if (this.childrenLayerSource.getFeatures().length === 0) {
      this.pMessage.add({ severity: 'warn', key: 'tc', summary: '请绘制区域' });
			return;
		}
		// 绘制的区域
		let feat = this.childrenLayerSource.getFeatures();
		if (feat && feat.length > 0) {
			let convertor = new GeoJSON();
			let res = convertor.writeFeature(feat[0]);
			res = JSON.parse(res);
			// 修正Y坐标
			res['geometry']['coordinates'][0] = this.correctRegionY(res['geometry']['coordinates']);
			this.modalSave.emit(JSON.stringify(res));
		}
		this.close();
	}
	openSelectLMapModal() {
		this.staticTabs.tabs[0].active = true;
	}
	setLMapIdNull() {
		this.statisticInfo.lMapId = null;
		this.lMapName = '';
		this.setMap(this.loadingMap);
	}
	changeLMap(GetLMap: LMapDto) {
		this.extent = [0, 0, GetLMap.width, GetLMap.height];
		return new Promise((resolve, reject) => {
			this.setMap(AppConsts.remoteServiceBaseUrl + GetLMap.filePath);
			resolve(GetLMap);
		});
	}
	// 设置地图
	setMap(url: string) {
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
		this.initSource();
	}

	close(): void {
		this.active = false;
		this.map.removeInteraction(this.draw);
		this.modal.hide();
		this.setLMapIdNull();
	}
}
