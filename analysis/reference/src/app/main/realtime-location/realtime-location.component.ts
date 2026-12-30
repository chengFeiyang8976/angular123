import { Component, OnInit, Injector } from '@angular/core';
import { proj, extent } from 'openlayers';
import { TreeNode } from 'primeng/api';
import { AppComponentBase } from '@shared/common/app-component-base';
import { OrganizationUnitServiceProxy, ListResultDtoOfOrganizationUnitDto, LMapsServiceProxy } from '@shared/service-proxies/service-proxies';
import { ArrayToTreeConverterService } from '@shared/utils/array-to-tree-converter.service';
import { TreeDataHelperService } from '@shared/utils/tree-data-helper.service';

@Component({
    selector: 'app-realtime-location',
    templateUrl: './realtime-location.component.html',
    styleUrls: ['./realtime-location.component.scss']
})
export class RealtimeLocationComponent extends AppComponentBase implements OnInit {
    constructor(
        injector: Injector,
        private _organizationUnitService: OrganizationUnitServiceProxy,
        private _arrayToTreeConverterService: ArrayToTreeConverterService,
        private _lMapsServiceProxy: LMapsServiceProxy,

    ) {
        super(injector);
    }
    private layers: any[] = [];
    public zoom = 5;
    public opacity = 1.0;
    extent: ol.Extent = [0, 0, 1024, 968];

    po: olx.ProjectionOptions = {
        code: 'xkcd-image',
        units: 'pixels',
        extent: [0, 0, 1024, 968]
    };
    projection = new proj.Projection(this.po);
    markerTreeData: TreeNode[];
    layerTreeData: TreeNode[];
    currentLayer: any[] = [{
        lyrType: 0,
        opacity: 1.0,
        code: 0,
        extent: this.extent,
        projection: this.projection,
        imageExtent: this.extent,
        url: '/assets/images/zongtu.png',
    }];
    getCenter = ext => extent.getCenter(ext);
    ngOnInit() {
        this.getTreeDataFromServer();
        this.getLayers();
    }

    test(): void {
        this.currentLayer[0] = this.layers[0];
    }
    dbClick(event){
        let mp = event.map;
        let coordinate = event.coordinate;
        return false;
    }
    private getLayers(): void {
        this.layerTreeData = [
            {
                'label': '总图',
                'data': { code: 0 },
                'expandedIcon': 'fa fa-folder-open',
                'collapsedIcon': 'fa fa-folder',
                children: []
            }];

        this._lMapsServiceProxy.getMapList().subscribe(res => {
            res.forEach(lyr => {
                let lyrExtent: ol.Extent = [0, 0, lyr.lMap.width, lyr.lMap.height];
                let po: olx.ProjectionOptions = {
                    code: 'xkcd-image',
                    units: 'pixels',
                    extent: [0, 0, lyr.lMap.width, lyr.lMap.height]
                };
                let lyrProjection = new proj.Projection(po);
                let clyr = {
                    code: lyr.lMap.code,
                    name: lyr.lMap.name,
                    lyrType: lyr.lMap.type,
                    opacity: 1.0,
                    extent: lyrExtent,
                    projection: lyrProjection,
                    imageExtent: lyrExtent,
                    url: lyr.lMap.filePath,
                }
                this.layers.push(clyr);
                if (clyr.lyrType !== 1) {
                    this.layerTreeData[0].children.push({
                        'label': clyr.name,
                        'data': { tpye: clyr.lyrType, code: clyr.code },
                        'expandedIcon': 'fa fa-folder-open',
                        'collapsedIcon': 'fa fa-folder'
                    })
                }
            });
        });
    }
    private getTreeDataFromServer(): void {
        let self = this;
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
    }

    mapNodeSelect(event) {
        let node = event.node;
        this.layers.forEach(p => {
            if (p.code === node.data.code) {
                this.currentLayer[0] = p;
                return;
            }
        });
    }

}
