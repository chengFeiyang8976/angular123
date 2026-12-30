import { Component, ViewChild, Injector, Output, EventEmitter, ViewEncapsulation } from '@angular/core';
import { ModalDirective } from 'ngx-bootstrap/modal';
import {
    OrganizationUnitServiceProxy,
    ListResultDtoOfOrganizationUnitDto
} from '@shared/service-proxies/service-proxies';
import { AppComponentBase } from '@shared/common/app-component-base';
import { TreeNode } from 'primeng/api';
import { ArrayToTreeConverterService } from '@shared/utils/array-to-tree-converter.service';

interface OptionsModal {
    type: number;
}

@Component({
    selector: 'reportOriganzationGroupModel',
    styleUrls: ['./origanization-group.component.less'],
    encapsulation: ViewEncapsulation.None,
    templateUrl: './origanization-group.component.html'
})

export class OriganizationGroupComponent extends AppComponentBase {
    @ViewChild('createOrEditModal', { static: true })
    modal: ModalDirective;

    @Output() modalSave: EventEmitter<any> = new EventEmitter<any>();
    active = false;
    saving = false;
    treeData: any;
    selectRecord: any;
    canManageOrganizationUnits = false;
    selectedOu: TreeNode;
    originTreeData = [];
    options: OptionsModal;

    constructor(
        injector: Injector,
        private _organizationUnitService: OrganizationUnitServiceProxy,
        private _arrayToTreeConverterService: ArrayToTreeConverterService
    ) {
        super(injector);
    }

    show(options?: OptionsModal): void {
        this.active = true;
        this.options = options ? options : {type: 1};
        if (!options || options.type === 1) {
            this.getTreeDataFromServer();
        } else if (options.type === 2) {
            this.getMarkerTreeDataFromServer();
        }
        this.modal.show();
    }

    setAndSave(organizationUnit: any): void {
        const _this = this;
        this.checkSelectValidity(organizationUnit).then(res => {
            _this.active = false;
            _this.modal.hide();
            _this.modalSave.emit({type: _this.options.type, data: res});
        });
    }
    // 验证所选择的合法性
    checkSelectValidity(value: any) {
        return new Promise((resolve, reject) => {
            const { type } = this.options;
            if (type === 1) {
                let level = value.code.split('.').length;
                if (level !== 3) {
                    // this.pMessage.add({ severity: 'warn', key: 'tc', summary: '请选择三级组织' });
                    // reject();
                    resolve({id: value.id, displayName: value.displayName});
                } else {
                    // console.log({id: value.id, displayName: value.displayName});
                    resolve({id: value.id, displayName: value.displayName});
                }
            } else if (type === 2) {
                if (value.code) {
                    this.pMessage.add({ severity: 'warn', key: 'tc', summary: '请选择人员' });
                    reject();
                } else {
                    resolve({id: value.markerId, displayName: value.displayName});
                }
            }
        });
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

    private getMarkerTreeDataFromServer(): void {
        let items = JSON.parse(window.localStorage.getItem('markerTreeData'));
        // console.log(items)
        this.treeData = this._arrayToTreeConverterService.createTree(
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
        if (this.treeData.length > 0) {
            this.treeData[0].expanded = true;
        }
    }

    close(): void {
        this.active = false;
        this.modal.hide();
        this.modalSave.emit(null);
    }

    nodeSelect(event: any): void {
        const { data } = event.node;
        this.selectRecord = data;
    }
}
