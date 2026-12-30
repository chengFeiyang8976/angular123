import { Component, ViewChild, Injector, Output, EventEmitter, ViewEncapsulation } from '@angular/core';
import { ModalDirective } from 'ngx-bootstrap/modal';
import {
	OrganizationUnitServiceProxy,
	ListResultDtoOfOrganizationUnitDto
} from '@shared/service-proxies/service-proxies';
import { AppComponentBase } from '@shared/common/app-component-base';
import { LazyLoadEvent } from 'primeng/components/common/lazyloadevent';
import { TreeNode, MenuItem } from 'primeng/api';
import { ArrayToTreeConverterService } from '@shared/utils/array-to-tree-converter.service';

@Component({
	selector: 'DeviceCardAndLoraOrganizationUnitLookupTableModal',
	styleUrls: ['./DeviceCardAndLora-organizationUnit-lookup-table-modal.component.less'],
	encapsulation: ViewEncapsulation.None,
	templateUrl: './DeviceCardAndLora-organizationUnit-lookup-table-modal.component.html'
})
export class DeviceCardAndLoraOrganizationUnitLookupTableModalComponent extends AppComponentBase {
	@ViewChild('createOrEditModal', { static: true })
	modal: ModalDirective;

	filterText = '';
	id: number;
	displayName: string;

	@Output() modalSave: EventEmitter<any> = new EventEmitter<any>();
	active = false;
	saving = false;
	treeData: any;
	selectRecord: any;
	canManageOrganizationUnits = false;
	selectedOu: TreeNode;
	originTreeData = [];

	constructor(
		injector: Injector,
		private _organizationUnitService: OrganizationUnitServiceProxy,
		private _arrayToTreeConverterService: ArrayToTreeConverterService
	) {
		super(injector);
	}

	show(): void {
		this.active = true;
		this.getTreeDataFromServer();
		this.modal.show();
	}

	setAndSave(organizationUnit: any): void {
		const { code } = organizationUnit;
		let isSelected = this.isSelectedWorkShop(code);
		if (isSelected) {
			let displayName = this.prepareOrganizationName(code);
			this.id = organizationUnit.id;
			this.displayName = displayName + organizationUnit.displayName;
			this.active = false;
			this.modal.hide();
			this.modalSave.emit(null);
		} else {
			this.pMessage.add({ severity: 'warn', key: 'tc', summary: '请选择三级组织！' });
		}
	}

	private getTreeDataFromServer(): void {
		let self = this;
		self.saving = true;
		self._organizationUnitService.getOrganizationUnits().subscribe((result: ListResultDtoOfOrganizationUnitDto) => {
			self.originTreeData = result.items;
			self.treeData = this._arrayToTreeConverterService.createTree(self.originTreeData, 'parentId', 'id', null, 'children', [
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
			self.saving = false;
			// 默认展开第一级
			if (self.treeData.length > 0) {
				self.treeData[0].expanded = true;
			}
		});
	}

	prepareOrganizationName(code: string) {
		if (Object.prototype.toString.call(code) === '[object String]') {
			let name = '';
			let aCode = code.split('.');
			name += this.originTreeData.find(item => item.code === aCode[0])['displayName'];
			name += '-' + this.originTreeData.find(item => item.code === `${aCode[0]}.${aCode[1]}`)['displayName'];
			return name + '-';
		}
	}

	isSelectedWorkShop(code) {
		if (Object.prototype.toString.call(code) === '[object String]') {
			let aCode = code.split('.');
			return aCode.length === 3;
		}
		return false;
	}

	close(): void {
		this.active = false;
		this.modal.hide();
		this.modalSave.emit(null);
	}

	nodeSelect(event: any) {
		const { data } = event.node;
		this.selectRecord = data;
	}
}
