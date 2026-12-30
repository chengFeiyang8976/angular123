import { OnInit, Component, EventEmitter, Injector, Output, ViewChild } from '@angular/core';
import { AppComponentBase } from '@shared/common/app-component-base';
import { HtmlHelper } from '@shared/helpers/HtmlHelper';
import {
	ListResultDtoOfOrganizationUnitDto,
	MoveOrganizationUnitInput,
	OrganizationUnitDto,
	OrganizationUnitServiceProxy,
	ListResultDtoOfMarkerOrganizationUnitViewDto
} from '@shared/service-proxies/service-proxies';
import * as _ from 'lodash';
import { Observable } from 'rxjs';
import { catchError, finalize } from 'rxjs/operators';
import { IBasicOrganizationUnitInfo } from './basic-organization-unit-info';
import { CreateOrEditUnitModalComponent } from './create-or-edit-unit-modal.component';
import { IUserWithOrganizationUnit } from './user-with-organization-unit';
import { IUsersWithOrganizationUnit } from './users-with-organization-unit';
import { IRoleWithOrganizationUnit } from './role-with-organization-unit';
import { IRolesWithOrganizationUnit } from './roles-with-organization-unit';

import { TreeNode, MenuItem } from 'primeng/api';

import { ArrayToTreeConverterService } from '@shared/utils/array-to-tree-converter.service';
import { TreeDataHelperService } from '@shared/utils/tree-data-helper.service';
import { EntityTypeHistoryModalComponent } from '@app/shared/common/entityHistory/entity-type-history-modal.component';
import { FileUpload } from 'primeng/primeng';
import { HttpClient } from '@angular/common/http';
import { AppConsts } from '@shared/AppConsts';

export interface IOrganizationUnitOnTree extends IBasicOrganizationUnitInfo {
	id: number;
	parent: string | number;
	code: string;
	displayName: string;
	memberCount: number;
	roleCount: number;
	text: string;
	state: any;
}

@Component({
	selector: 'organization-tree',
	templateUrl: './organization-tree.component.html'
})
export class OrganizationTreeComponent extends AppComponentBase implements OnInit {
	@Output() ouSelected = new EventEmitter<IBasicOrganizationUnitInfo>();

	@ViewChild('createOrEditOrganizationUnitModal', { static: true })
	createOrEditOrganizationUnitModal: CreateOrEditUnitModalComponent;
	@ViewChild('entityTypeHistoryModal', { static: true })
	entityTypeHistoryModal: EntityTypeHistoryModalComponent;
	@ViewChild('ExcelFileUpload', { static: true })
	IniFileUpload: FileUpload;

	treeData: any;
	selectedOu: TreeNode;
	ouContextMenuItems: MenuItem[];
	canManageOrganizationUnits = false;
	isLastSelect: boolean;
	// 节点追踪
	treeTrackNode = [];

	_entityTypeFullName = 'Abp.Organizations.OrganizationUnit';
	uploadUrl: string;
	uploadLink: string;

	constructor(
		injector: Injector,
		private _httpClient: HttpClient,
		private _organizationUnitService: OrganizationUnitServiceProxy,
		private _arrayToTreeConverterService: ArrayToTreeConverterService,
		private _treeDataHelperService: TreeDataHelperService
	) {
		super(injector);
		this.uploadUrl = AppConsts.remoteServiceBaseUrl + '/File/ImportGroupInfoFromInt';
		//this.uploadUrl = AppConsts.lightServiceBaseUrl + '/File/ImportLightPosition';
		this.uploadLink = AppConsts.remoteServiceBaseUrl + '/File/DownGroupExcel';
	}

	totalUnitCount = 0;

	ngOnInit(): void {
    let self = this;
		this.canManageOrganizationUnits = this.isGranted('Pages.Administration.OrganizationUnits.ManageOrganizationTree');
		this.getTreeDataFromServer();
		abp.event.on('abp.originUnit.update', () => {
			self.getTreeDataFromServer();
		});
	}
	importGroupInfo(data: { files: File }): void {
		// this.isImport = true;
		let self = this;
		this.spinner.show();
		const formData: FormData = new FormData();
		const file = data.files[0];
		formData.append('file', file, file.name);
		this._httpClient
			.post<any>(self.uploadUrl, formData)
			.pipe(finalize(() => self.IniFileUpload.clear()))
			.subscribe((response) => {
				if (response.success) {
					self.notify.success('导入成功');
					self.reload();
				} else if (response.error != null) {
					self.pMessage.add({ severity: 'error', key: 'tc', summary: '导入失败' + response.error.message });
				}
				// this.isImport = false;
				self.spinner.hide();
			});
	}
	onUploadiniError(): void {
		this.pMessage.add({ severity: 'error', key: 'tc', summary: '导入失败' });
		// this.notify.error('导入失败!');
	}

	nodeSelect(event: any) {
		this.ouSelected.emit(<IBasicOrganizationUnitInfo>{
			id: event.node.data.id,
			displayName: event.node.data.displayName
		});
	}
	onNodeContextMenuSelect(event) {
		const { data } = event.node;
		let aCode = data['code'].split('.');
		this.isLastSelect = !!(aCode.length === 3);
		this.ouContextMenuItems = this.getContextMenuItems();
	}
	nodeDrop(event) {
		this.message.confirm(
			this.l('OrganizationUnitMoveConfirmMessage', event.dragNode.data.displayName, event.dropNode.data.displayName),
			this.l('AreYouSure'),
			(isConfirmed) => {
				if (isConfirmed) {
					const input = new MoveOrganizationUnitInput();
					input.id = event.dragNode.data.id;
					input.newParentId =
						event.originalEvent.target.nodeName === 'SPAN' ? event.dropNode.data.id : event.dropNode.parent.data.id;

					this._organizationUnitService
						.moveOrganizationUnit(input)
						.pipe(
							catchError((error) => {
								this.revertDragDrop();
								return Observable.throw(error);
							})
						)
						.subscribe(() => {
							this.pMessage.add({ severity: 'success', key: 'tc', summary: this.l('SuccessfullyMoved') });
							this.reload();
						});
				} else {
					this.revertDragDrop();
				}
			}
		);
	}

	revertDragDrop() {
		this.reload();
	}

	reload(): void {
		this.getTreeDataFromServer();
	}

	private getTreeDataFromServer(): void {
		let self = this;
		// self.isImport = true;
		self.spinner.show();
		this._organizationUnitService.getOrganizationUnits().subscribe((result: ListResultDtoOfOrganizationUnitDto) => {
			// console.log(result)
			this.totalUnitCount = result.items.length;
			this.treeData = this._arrayToTreeConverterService.createTree(result.items, 'parentId', 'id', null, 'children', [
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
					target: 'selectable',
					value: true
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
			if (this.treeData.length > 0) {
				// 根节点默认展开
				this.treeData[0].expanded = true;
				for (let k = 0; k < this.treeTrackNode.length; k++) {
					let tItem = this.treeTrackNode[k];
					this.searchTreeTrack(this.treeData[0]['children'], tItem);
				}
			}
			// self.isImport = false;
			self.spinner.hide();
		});
	}
	searchTreeTrack(arr: any, label: string): void {
		for (let i = 0; i < arr.length; i++) {
			let item = arr[i];
			if (item['data']['displayName'] === label) {
				item.expanded = true;
			} else {
				this.searchTreeTrack(item['children'], label);
			}
		}
	}
	private getTreeMarkerFromServer(): void {
		this._organizationUnitService
			.getOrganizationUnitsWithMarkers()
			.subscribe((result: ListResultDtoOfMarkerOrganizationUnitViewDto) => {
				// 将组织机构存储到缓存中
				window.localStorage.setItem('markerTreeData', JSON.stringify(result.items));
			});
	}
	private isEntityHistoryEnabled(): boolean {
		let customSettings = (abp as any).custom;
		return (
			customSettings.EntityHistory &&
			customSettings.EntityHistory.isEnabled &&
			_.filter(customSettings.EntityHistory.enabledEntities, (entityType) => entityType === this._entityTypeFullName)
				.length === 1
		);
	}
	// 自定义右键菜单
	private getContextMenuItems(): any[] {
		//const canManageOrganizationTree = this.isGranted('Pages.Administration.OrganizationUnits.ManageOrganizationTree');
		const canManageOrganizationTree=true;
		let items = [
			{
				label: '修改',
				disabled: !canManageOrganizationTree,
				command: (event: any) => {
					this.createOrEditOrganizationUnitModal.show({
						id: this.selectedOu.data.id,
						displayName: this.selectedOu.data.displayName,
						imgContent: this.selectedOu.data.imgContent,
						imgColor: this.selectedOu.data.imgColor
					});
				}
			}
		];
		if (!this.isLastSelect) {
			items.push({
				label: '添加子组织',
				disabled: !canManageOrganizationTree,
				command: () => {
					this.addUnit(this.selectedOu.data.id);
				}
			});
		}
		items.push({
			label: '删除',
			disabled: !canManageOrganizationTree,
			command: () => {
				this.message.confirm(
					this.l('OrganizationUnitDeleteWarningMessage', this.selectedOu.data.displayName + '?\n\t删除后人员将被分配到【未分组】'),
					this.l('AreYouSure'),
					(isConfirmed) => {
						if (isConfirmed) {
							this._organizationUnitService.deleteOrganizationUnit(this.selectedOu.data.id).subscribe(() => {
								this.deleteUnit(this.selectedOu.data.id);
								this.pMessage.add({ severity: 'success', key: 'tc', summary: this.l('SuccessfullyDeleted') });
								// this.notify.success(this.l('SuccessfullyDeleted'));
								this.getTreeMarkerFromServer();
								this.selectedOu = null;
								abp.event.trigger('abp.origin.update', true);
							});
						}
					}
				);
			}
		});
		if (this.isEntityHistoryEnabled()) {
			items.push({
				label: this.l('History'),
				disabled: false,
				command: (event) => {
					this.entityTypeHistoryModal.show({
						entityId: this.selectedOu.data.id.toString(),
						entityTypeFullName: this._entityTypeFullName,
						entityTypeDescription: this.selectedOu.data.displayName
					});
				}
			});
		}

		return items;
	}

	addUnit(parentId?: number): void {
		this.createOrEditOrganizationUnitModal.show({
			parentId: parentId
		});
	}

	unitCreated(ou: OrganizationUnitDto): void {
		if (ou.parentId) {
			let unit = this._treeDataHelperService.findNode(this.treeData, { data: { id: ou.parentId } });
			if (!unit) {
				return;
			}

			unit.children.push({
				label: ou.displayName,
				expandedIcon: 'fa fa-folder-open m--font-warning',
				collapsedIcon: 'fa fa-folder m--font-warning',
				selected: true,
				children: [],
				data: ou,
				memberCount: ou.memberCount,
				roleCount: ou.roleCount
			});
		} else {
			this.treeData.push({
				label: ou.displayName,
				expandedIcon: 'fa fa-folder-open m--font-warning',
				collapsedIcon: 'fa fa-folder m--font-warning',
				selected: true,
				children: [],
				data: ou,
				memberCount: ou.memberCount,
				roleCount: ou.roleCount
			});
		}

		this.totalUnitCount += 1;
	}

	deleteUnit(id) {
		let node = this._treeDataHelperService.findNode(this.treeData, { data: { id: id } });
		if (!node) {
			return;
		}

		if (!node.data.parentId) {
			_.remove(this.treeData, {
				data: {
					id: id
				}
			});
		}

		let parentNode = this._treeDataHelperService.findNode(this.treeData, { data: { id: node.data.parentId } });
		if (!parentNode) {
			return;
		}

		_.remove(parentNode.children, {
			data: {
				id: id
			}
		});
	}

	unitUpdated(ou: OrganizationUnitDto): void {
		let item = this._treeDataHelperService.findNode(this.treeData, { data: { id: ou.id } });
		if (!item) {
			return;
		}

		item.data.displayName = ou.displayName;
		item.label = ou.displayName;
		item.memberCount = ou.memberCount;
		item.roleCount = ou.roleCount;
	}

	membersAdded(data: IUsersWithOrganizationUnit): void {
		this.incrementMemberCount(data.ouId, data.userIds.length);
	}

	memberRemoved(data: IUserWithOrganizationUnit): void {
		this.incrementMemberCount(data.ouId, -1);
	}

	incrementMemberCount(ouId: number, incrementAmount: number): void {
		let item = this._treeDataHelperService.findNode(this.treeData, { data: { id: ouId } });
		item.data.memberCount += incrementAmount;
		item.memberCount = item.data.memberCount;
	}

	rolesAdded(data: IRolesWithOrganizationUnit): void {
		this.incrementRoleCount(data.ouId, data.roleIds.length);
	}

	roleRemoved(data: IRoleWithOrganizationUnit): void {
		this.incrementRoleCount(data.ouId, -1);
	}

	incrementRoleCount(ouId: number, incrementAmount: number): void {
		let item = this._treeDataHelperService.findNode(this.treeData, { data: { id: ouId } });
		item.data.roleCount += incrementAmount;
		item.roleCount = item.data.roleCount;
	}
	// 展开
	onNodeExpand(e: any) {
		const { node } = e;
		let currentLabel = node['data']['displayName'];
		// console.log(currentLabel)
		let isExit = this.treeTrackNode.find((item) => item == currentLabel);
		!isExit && this.treeTrackNode.push(currentLabel);
	}
	// 收缩
	onNodeCollapse(e: any) {
		const { node } = e;
		let currentLabel = node['data']['displayName'];
		for (let i = 0; i < this.treeTrackNode.length; i++) {
			let item = this.treeTrackNode[i];
			if (item == currentLabel) {
				this.treeTrackNode.splice(i, 1);
				break;
			}
		}
	}

	importGroup() {
		let downloadA = document.createElement('a');
		downloadA.setAttribute('download', '');
		downloadA.setAttribute('href', this.uploadLink );
		downloadA.click();
}
}
