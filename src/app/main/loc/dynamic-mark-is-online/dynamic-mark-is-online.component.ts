
import { TreeNode } from 'primeng/api';
import { ArrayToTreeConverterService } from '@shared/utils/array-to-tree-converter.service';
import {
  Component,
  ChangeDetectorRef,
  Injector,
  OnInit,
  ViewEncapsulation,
  ViewChild,
  AfterViewInit,
  OnDestroy,
} from '@angular/core';
import {
  LocAlarmsServiceProxy,
  LocAlarmDto,
  AlarmType,
  AlarmHistoriesServiceProxy,
  AlarmHistoryDto,
  UpdateAlarmContentDto,
  DynamicMarkIsOnlineServiceProxy,
  DynamicMarkIsOnlineDto,
  CreateOrEditDynamicMarkDto
} from '@shared/service-proxies/service-proxies';
import { AppComponentBase } from '@shared/common/app-component-base';
import { appModuleAnimation } from '@shared/animations/routerTransition';
import { Table } from 'primeng/components/table/table';
import { Paginator } from 'primeng/components/paginator/paginator';
import { LazyLoadEvent } from 'primeng/components/common/lazyloadevent';
import { FileDownloadService } from '@shared/utils/file-download.service';
import * as moment from 'moment';
import { ActivatedRoute } from '@angular/router';
import { alarmTypes } from '@app/shared/dict/alarm';
import { ServicesLightService, ServicesControlService, SignalLimitDto } from '@shared/service-light/service-light';
import {SelectItem} from '@node_modules/primeng/api';
// import {SelectItem} from '@node_modules/_primeng@7.1.3@primeng/api';
import { AppConsts } from '@shared/AppConsts';
import { HttpClient } from '@angular/common/http';
import { finalize } from 'rxjs/operators';
import { FileUpload } from 'primeng/primeng';

@Component({
  selector: 'app-dynamic-mark-is-online',
  templateUrl: './dynamic-mark-is-online.component.html',
  styleUrls: ['./dynamic-mark-is-online.component.css'],
	styles: [
		`
    :host >>> .nav-tabs {
        margin: 0 0 0 0;
    }
    :host >>> .nav-tabs {
        border-bottom: 1px solid rgba(0, 179, 255, 0.4);
    }
    :host >>> ul .active {
      color: #fff;
      background-color: rgba(0, 179, 255, 0.4);
  }
  :host >>> .nav-tabs .nav-link.active {
    color: #fff;   
    border-color: rgba(0, 179, 255, 0.4) rgba(0, 179, 255, 0.4) rgba(0, 179, 255, 0.1) rgba(0, 179, 255, 0.4);
  }

:host >>> .tabset1 .nav-tabs .nav-link.active {
  color: #fff;
  background-color: rgba(250,100,0,1);
  border-color: rgba(0, 179, 255, 0.4) rgba(0, 179, 255, 0.4) rgba(0, 179, 255, 0.4);
}
:host >>> .tabset2 .nav-tabs .nav-link.active {
  color: #fff;
  background-color: rgba(0,150,0,1);
  border-color: rgba(0, 179, 255, 0.4) rgba(0, 179, 255, 0.4) rgba(0, 179, 255, 0.4);
}
:host >>> .tabset3 .nav-tabs .nav-link.active {
  color: #fff;
  background-color: rgba(255,0,0,1);
  border-color: rgba(0, 179, 255, 0.4) rgba(0, 179, 255, 0.4) rgba(0, 179, 255, 0.4);
}
    `
	]
})
export class DynamicMarkIsOnlineComponent extends AppComponentBase implements OnInit, AfterViewInit, OnDestroy {

  constructor(injector: Injector,private _arrayToTreeConverterService: ArrayToTreeConverterService,private _DynamicMarkIsOnlineServiceProxy:DynamicMarkIsOnlineServiceProxy) {
    super(injector);}
    markerTreeData: TreeNode[];
    selectedMarkers: TreeNode[];
    selctedParents: TreeNode[];
	markerIds=[];
	currentData:DynamicMarkIsOnlineDto[];
	currentOnline:DynamicMarkIsOnlineDto[];
	currentOutline:DynamicMarkIsOnlineDto[];
	currentTabIdx=0;
	saving = false;
	CurrentGenerateTimeFilter: moment.Moment = moment();
  ngOnInit() {
	this.GetResult();	
	
  }
  ngOnDestroy() {
       
  }
  
	ngAfterViewInit() {
		this.getTreeDataFromServer();
	}
  private getTreeDataFromServer(): void {
		let self = this;
		let items = JSON.parse(window.localStorage.getItem('markerTreeData'));
		// console.log(items)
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
		this.markerTreeData[0].expanded = true;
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
	/**
	 *
	 * @param node 节点
	 * @param id 查找的id
	 * @param pic 1：查找标签，0：查找组织
	 */
	private findRecursiveByMac(node: TreeNode, mac: string, pic?: number): TreeNode {
		let fileType = pic === 1 ? 'markerId' : 'id';
		if (node.data['isMarker'] === true) {
			if(node.data.locationMaker['identifyID']===mac){
				return node;
			}			
		}		
		if (node.children) {
			for (let n of node.children) {
				let res = this.findRecursiveByMac(n, mac, pic);
				if (res) {
					return res;
				}
			}
		}
	}
  // 取消选择时出发
	onNodeUnselect(event: any) {
		console.log(event.node);
		this.markerIds=[];
		this.selectedMarkers.forEach((p) => {
			if (p.data.isMarker) {
				this.markerIds.push({mac:p.data.locationMaker.identifyID,name:p.data.displayName});
			} 
			// else if (!p.data.isMarker && p.data.markerId === -1) {
			// 	department.push(p.data.id);
			// }
		});
	}
    // 取消选择时出发
    onNodeSelect(event: any) {		
		this.markerIds=[];
		this.selectedMarkers.forEach((p) => {
			if (p.data.isMarker) {
				this.markerIds.push({mac:p.data.locationMaker.identifyID,name:p.data.displayName});
			} 			
		});
		console.log(this.markerIds);
	}
	tabSelect(index: number) {
        this.currentTabIdx = index;       
    }
	GetResult(){		
		let _this=this;
	_this.currentData=[];
	_this.currentOnline=[];
	_this.currentOutline=[];
	this.markerIds=[];
	_this._DynamicMarkIsOnlineServiceProxy.getAllList(_this.CurrentGenerateTimeFilter).subscribe((result) => {
		_this.selectedMarkers = [];
		result.forEach(element => {
			
			var node= _this.findRecursiveByMac(_this.markerTreeData[0], element.markMac, 1);
			
			if (node) {				
				_this.selectedMarkers.push(node);
				this.markerIds.push({mac:node.data.locationMaker.identifyID,name:node.data.displayName});		
			}
			_this.currentData.push(element);
			if(element.isOnline){
				_this.currentOnline.push(element);
			}else{
				_this.currentOutline.push(element);
			}
		});
		
	});
	}
	InfoSave(){		
		let newdate= moment().add(1, 'days');		
		let isSame=this.CurrentGenerateTimeFilter.isSame(newdate,'day');	
		if(isSame){
			this.saving = true;	
			let dynamicmarklist=[];
			this.markerIds.forEach(item=>{
				let dynamicmark = new CreateOrEditDynamicMarkDto();
				dynamicmark.markMac=item.mac;
				dynamicmark.markName=item.name;
				dynamicmark.addTime=this.CurrentGenerateTimeFilter;
				dynamicmarklist.push(dynamicmark);
			})
			this._DynamicMarkIsOnlineServiceProxy
				.createOrEdit(dynamicmarklist)			
				.pipe(
					finalize(() => {
						this.saving = false;
					})
				)
				.subscribe(() => {
					this.pMessage.add({ severity: 'success', key: 'tc', summary: this.l('SavedSuccessfully') });
				});
		}else{
			this.pMessage.add({ severity: 'warn', key: 'tc', summary: '只能设置/变更明天的应到人员！！' });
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
}
