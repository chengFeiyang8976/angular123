import { Component, ViewChild, Injector, Output, EventEmitter, ElementRef, OnInit, AfterViewInit } from '@angular/core';
import { ModalDirective } from 'ngx-bootstrap/modal';
import { finalize } from 'rxjs/operators';
import {
	StatisticInfosServiceProxy,
	CreateOrEditStatisticInfoDto,
	LMapsServiceProxy
} from '@shared/service-proxies/service-proxies';
import { AppComponentBase } from '@shared/common/app-component-base';
import * as moment from 'moment';
import { StatisticInfoLMapLookupTableModalComponent } from './statisticInfo-lMap-lookup-table-modal.component';
import { TreeNode } from 'primeng/api';
import { ArrayToTreeConverterService } from '@shared/utils/array-to-tree-converter.service';
import Feature from 'ol/Feature';
import { Style, Fill, Stroke, Circle as CircleStyle } from 'ol/style';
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
import { Draw } from 'ol/interaction';
import GeometryType from 'ol/geom/GeometryType';
import { AppConsts } from '@shared/AppConsts';
@Component({
	selector: 'createOrEditStatisticInfoModal',
	styleUrls: ['./create-or-edit-statisticInfo-modal.component.less'],
	templateUrl: './create-or-edit-statisticInfo-modal.component.html'
})
export class CreateOrEditStatisticInfoModalComponent extends AppComponentBase implements OnInit, AfterViewInit {
	@ViewChild('regionMapDiv', { static: false })
	mapDivView: ElementRef;
	@ViewChild('bottomTabs', { static: false })
	staticTabs: TabsetComponent;
	@ViewChild('createOrEditModal', { static: true })
	modal: ModalDirective;
	@ViewChild('statisticInfoLMapLookupTableModal', { static: true })
	statisticInfoLMapLookupTableModal: StatisticInfoLMapLookupTableModalComponent;

	@Output() modalSave: EventEmitter<any> = new EventEmitter<any>();

	active = false;
	saving = false;
	beginTime = '';
	endTime = '';

	markerTreeData: TreeNode[];
	selectedMarkers: TreeNode[];
	selctedParents: TreeNode[];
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
		}),
		image: new CircleStyle({
      radius: 7,
      fill: new Fill({
        color: '#ff8080',
      }),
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
	MAX_INTERACTION: number = 10;

	constructor(
		injector: Injector,
		private _lMapsServiceProxy: LMapsServiceProxy,
		private _arrayToTreeConverterService: ArrayToTreeConverterService,
		private _statisticInfosServiceProxy: StatisticInfosServiceProxy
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
			layers: [this.layer, this.childrenMapLayer],
			view: new View({
				projection: projection,
				center: getCenter(this.extent),
				zoom: 2,
				maxZoom: 8
			})
		});
	}
		// 添加绘图交互
	addInteractions() {
			this.childrenLayerSource.clear(true);
			let self = this;
			let mapInteractionLength = this.map.getInteractions().getLength();
			if (mapInteractionLength < this.MAX_INTERACTION) {
				this.draw = new Draw({
					source: self.childrenLayerSource,
					type: GeometryType.POLYGON,
					style: self.styleRegion
				});
				this.draw.on('drawstart', (evt) => {
					self.childrenLayerSource.clear(true);
				});
				this.map.addInteraction(self.draw);
			}
		}
	onShown() {
		this.map.setTarget(this.mapDivView.nativeElement);
	}
	onMapSelect() { }
	show(statisticInfoId?: number): void {
		this.childrenLayerSource.clear(true);
		this.selectedMarkers = [];
		this.selctedParents = [];
		this.setLMapIdNull();
		if (!statisticInfoId) {
			this.statisticInfo = new CreateOrEditStatisticInfoDto();
			this.statisticInfo.id = statisticInfoId;
			this.statisticInfo.beginTime = moment().startOf('minute');
			this.statisticInfo.endTime = moment().startOf('minute');
			this.lMapName = '';
			this.active = true;
			this.statisticInfo.beginTime = moment('HH:mm'); //.startOf('minute');
			this.beginTime = moment().format('HH:mm');
			this.statisticInfo.endTime = moment('HH:mm'); //.startOf('minute');
			this.endTime = moment().format('HH:mm'); //.startOf('minute');

			this.modal.show();
		} else {
			let self = this;
			this._statisticInfosServiceProxy.getStatisticInfoForEdit(statisticInfoId).subscribe((result) => {
				self.statisticInfo = result.statisticInfo;
				self.lMapName = result.lMapName;
				self.beginTime = self.statisticInfo.beginTime.format('HH:mm'); //.startOf('minute');
				self.endTime = self.statisticInfo.endTime.format('HH:mm'); //.startOf('minute');
				let selctedParents = self.statisticInfo.department ? self.statisticInfo.department.split(',') : [];
				for (let marked of self.statisticInfo.markerIds) {
					let node = self.findRecursive(self.markerTreeData[0], marked, 1);
					// 查找子级标签
					if (node) {
						// 标签
						self.selectedMarkers.push(node);
					}
				}
				for (let parent of selctedParents) {
					let node = self.findRecursive(self.markerTreeData[0], Number(parent), 0);
					// 查找父级标签
					if (node) {
						// 标签
						self.selctedParents.push(node);
					}
				}
				self.selectedMarkers = self.selectedMarkers.concat(...self.selctedParents);
				// console.log(self.selectedMarkers)
				// self.selectedMarkers = self.selectedMarkers.concat(...self.selctedParents);
				self.lMapName = result.lMapName;
				self.active = true;
				self.modal.show();
				self.changeLMap().then(() => {
					if (result.statisticInfo.regionGeojsonStr !== null) {
						let geojson = new GeoJSON();
						let regionGeo = JSON.parse(result.statisticInfo.regionGeojsonStr);
						regionGeo['geometry']['coordinates'][0] = self.correctRegionY(regionGeo['geometry']['coordinates']);
						let feature = geojson.readFeature(JSON.stringify(regionGeo));
						self.childrenLayerSource.addFeature(feature);
					}
				});
			});
		}
		this.addInteractions();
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

	save(): void {
		if (!this.statisticInfo.name || this.statisticInfo.name.trim() === '') {
			// abp.message.error('请输入统计名称');
      this.pMessage.add({ severity: 'warn', key: 'tc', summary: '请输入统计名称' });
			return;
		}
		// if (!this.validateLabel(this.statisticInfo.name)) {
		// 	this.pMessage.add({ severity: 'warn', key: 'tc', summary: '名称只支持大小写、汉字、数字和下划线' });
		// 	return;
		// }
		if (this.lMapName === '') {
			// abp.message.error('请选择地图');
      this.pMessage.add({ severity: 'warn', key: 'tc', summary: '请选择地图' });
			return;
		}
		if (this.selectedMarkers.length === 0) {
			// abp.message.error('请选择标签');
      this.pMessage.add({ severity: 'warn', key: 'tc', summary: '请选择标签' });
			return;
		}
		if (this.childrenLayerSource.getFeatures().length === 0) {
			// abp.message.error('请选择区域');
      this.pMessage.add({ severity: 'warn', key: 'tc', summary: '请选择区域' });
			return;
		}

		let st = this.beginTime.split(':');
		let et = this.endTime.split(':');
		this.statisticInfo.beginTime = moment().set('hour', Number(st[0])).set('minute', Number(st[1]));
		this.statisticInfo.endTime = moment().set('hour', Number(et[0])).set('minute', Number(et[1]));

		this.saving = true;
		// 绘制的区域
		let feat = this.childrenLayerSource.getFeatures();
		if (feat && feat.length > 0) {
			let convertor = new GeoJSON();
			let res = convertor.writeFeature(feat[0]);
			res = JSON.parse(res);
			// 修正Y坐标
			res['geometry']['coordinates'][0] = this.correctRegionY(res['geometry']['coordinates']);
			this.statisticInfo.regionGeojsonStr = JSON.stringify(res);
		}
		this.statisticInfo.markerIds = [];
		let department = [];
		this.selectedMarkers.forEach((p) => {
			if (p.data.isMarker) {
				this.statisticInfo.markerIds.push(p.data.markerId);
			} else if (!p.data.isMarker && p.data.markerId === -1) {
				department.push(p.data.id);
			}
		});
		this.statisticInfo.markerIds = Array.from(new Set(this.statisticInfo.markerIds));
		this.statisticInfo.department = department.join(',');
		this._statisticInfosServiceProxy
			.createOrEdit(this.statisticInfo)
			.pipe(
				finalize(() => {
					this.saving = false;
				})
			)
			.subscribe(() => {
				this.childrenLayerSource.clear(true);
        this.pMessage.add({ severity: 'warn', key: 'tc', summary:  this.l('SavedSuccessfully')  });
				// abp.notify.info(this.l('SavedSuccessfully'));
				this.close();
				this.modalSave.emit(null);
			});
	}
	openSelectLMapModal() {
		this.staticTabs.tabs[0].active = true;
		this.statisticInfoLMapLookupTableModal.id = this.statisticInfo.lMapId;
		this.statisticInfoLMapLookupTableModal.displayName = this.lMapName;
		this.statisticInfoLMapLookupTableModal.show();
	}
	setLMapIdNull() {
		this.statisticInfo.lMapId = null;
		this.lMapName = '';
		this.map.removeInteraction(this.draw); // 清楚绘制围栏操作
		this.setMap(this.loadingMap, this.extent);
	}
	// 清除选择的地图触发
	getNewLMapId() {
		this.statisticInfo.lMapId = this.statisticInfoLMapLookupTableModal.id;
		this.lMapName = this.statisticInfoLMapLookupTableModal.displayName;
		let self = this;
		this.changeLMap().then(() => {
			self.childrenLayerSource.clear(true);
		});
	}
	changeLMap() {
		if (!this.statisticInfo.lMapId) {
			return;
		}
		return new Promise((resolve, reject) => {
			this._lMapsServiceProxy.getLMapForView(this.statisticInfo.lMapId).subscribe((lyrmap) => {
				let lyrExtent: ol.Extent = [0, 0, lyrmap.lMap.width, lyrmap.lMap.height];
				this.extent = lyrExtent || this.extent;
				this.setMap(AppConsts.remoteServiceBaseUrl + lyrmap.lMap.filePath, this.extent);
				resolve(lyrmap);
			});
		});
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

	close(): void {
		this.active = false;
		this.map.removeInteraction(this.draw);
		this.modal.hide();
		this.setLMapIdNull();
	}
	private getTreeDataFromServer(): void {
		// let self = this;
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
							return 'fa fa-users m--font-warning';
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
		this.markerTreeData[0].expanded = true;
	}
	// selctedParents
	// private findRecursiveAll(node: TreeNode, id, pic?: number): TreeNode {
	// 	let fileType = Number(pic) === 1 ? 'markerId' : 'id';
	// 	if (node.data[fileType] === id) {
	// 		const { parentId } = node['data'];
	// 		let parent = this.findRecursiveAll(this.markerTreeData[0], parentId, 2);
	// 		if (parent) {
	// 			let isExit = this.selctedParents.find(item => item['data']['id'] === parent['data']['id']);
	// 			!isExit && this.selctedParents.push(parent);
	// 		}
	// 		return node;
	// 	}
	// 	if (node.children) {
	// 		for (let n of node.children) {
	// 			let res = this.findRecursiveAll(n, id, Number(pic));
	// 			if (res) {
	// 				return res;
	// 			}
	// 		}
	// 	}
	// }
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
	// 取消选择时触发
	onNodeUnselect(event: any) {
		// console.log(event)
		const { parent } = event.node;
		if (parent) {
			let parentId = parent['data']['id'];
			this.spliceMarkers(parentId);
		}
	}
	// 递归取消父级 
	spliceMarkers(parentId: number) {
		for (let i=0; i<this.selectedMarkers.length; i++) {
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
}
