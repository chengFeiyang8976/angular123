import { Component, ViewChild, Injector, Output, EventEmitter, ElementRef, OnInit, AfterViewInit, Input } from '@angular/core';
import { ModalDirective } from 'ngx-bootstrap/modal';
import { AppComponentBase } from '@shared/common/app-component-base';
import { finalize } from 'rxjs/operators';
import {
  MenuServiceProxy,
  CreateOrEditMenuDto,
  MenuRoleViewDto
} from '@shared/service-proxies/service-proxies';


@Component({
  selector: 'createOrEditOperateModal',
  templateUrl: './create-or-edit-operate-modal.component.html'
})
export class CreateOrEditOperateModalComponent extends AppComponentBase
  implements OnInit {
  @ViewChild('createOrEditModal', { static: true }) modal: ModalDirective;
  @Output() modalSave: EventEmitter<any> = new EventEmitter<any>();

  active: boolean;
  menuInput: CreateOrEditMenuDto = new CreateOrEditMenuDto();
  menuSelectedValues: string[] = ['1', '2', '3', '4', '5', '6', '7'];
  saving: boolean;
  constructor(
    injector: Injector,
    private _menuServiceProxy: MenuServiceProxy
  ) {
    super(injector);
  }

  ngOnInit() {

  }

  onShown() {

  }

  show(operateId?: number): void {
    if (!operateId) {
      this.menuInput = new CreateOrEditMenuDto();
      this.menuInput.name = '';
      this.menuInput.menuOrder = '';
    } else {
      let self = this;
      this._menuServiceProxy.getMenuRoleForView(operateId).subscribe((result: MenuRoleViewDto) => {
        // self.menuInput = result;
        self.menuInput.id = result.id;
        self.menuInput.name = result.name;
        self.menuInput.menuOrder = result.menuOrder;
        self.menuSelectedValues = result.menuOrder.split(',');
        // console.log(self.menuInput)
      })
    }
    this.active = true;
    this.modal.show();
  }

  save(): void {
    if (!this.menuInput.name || this.menuInput.name.trim() === '') {
      this.pMessage.add({ severity: 'warn', key: 'tc', summary: '请输入角色名' });
      return;
    }
    if (!this.validateLabel(this.menuInput.name)) {
      this.pMessage.add({ severity: 'warn', key: 'tc', summary: '名称只支持大小写、汉字、数字和下划线' });
      return;
    }
    if (this.menuSelectedValues.length > 0) {
      this.menuInput.menuOrder = this.menuSelectedValues.filter(item => item !== '').join(',');
    } else {
      this.menuInput.menuOrder = '';
    }
    // console.log(this.menuSelectedValues)
    let self = this;
    this._menuServiceProxy.createOrEdit(this.menuInput)
    .pipe(
      finalize(() => {
        self.saving = false;
      })
    ).subscribe(() => {
      self.pMessage.add({ severity: 'success', key: 'tc', summary: self.menuInput.id ? '修改成功' : '添加成功' });
      self.close();
      self.modalSave.emit(null);
    })
  }

  initMenu() {
    this.menuSelectedValues = ['1', '2', '3', '4', '5', '6', '7'];
    this.menuInput = new CreateOrEditMenuDto();
  }

  close() {
    this.initMenu();
    this.modal.hide()
  }
}
