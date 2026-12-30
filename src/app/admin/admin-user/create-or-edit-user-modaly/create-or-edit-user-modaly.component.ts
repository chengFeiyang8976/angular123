import { Component, ViewChild, Injector, Output, EventEmitter, ElementRef, OnInit, AfterViewInit, Input } from '@angular/core';
import { ModalDirective } from 'ngx-bootstrap/modal';
import { AppComponentBase } from '@shared/common/app-component-base';
import { finalize } from 'rxjs/operators';
import {
  UserServiceProxy,
  CreateOrUpdateUserInput,
  MenuServiceProxy,
  MenuRoleViewDto,
  AccordingRoleServiceProxy
} from '@shared/service-proxies/service-proxies';

@Component({
    selector: 'createOrEditUserModaly',
    templateUrl: './create-or-edit-user-modaly.component.html'
})
export class CreateOrEditUserModalyComponent extends AppComponentBase
    implements OnInit {
    @ViewChild('createOrEditModal', { static: true }) modal: ModalDirective;
    @Output() modalSave: EventEmitter<any> = new EventEmitter<any>();

    active: boolean;
    userInput: CreateOrUpdateUserInput = new CreateOrUpdateUserInput();
    menuRoleList: any[] = [];
    displayList: any[] = [];
    saving: boolean;

    constructor(
        injector: Injector,
        private _userServiceProxy: UserServiceProxy,
        private _menuServiceProxy: MenuServiceProxy,
        private _accordingRoleServiceProxy: AccordingRoleServiceProxy
    ) {
        super(injector);
    }

    ngOnInit() {
      // this.getAllDisplay();
    }

    onShown() {
      this.getAllMenu();
      this.getAllDisplay();
    }

    getAllMenu() {
      let self = this;
      this._menuServiceProxy.getAll('', 0, 999).subscribe((result) => {
        // console.log(result)
        self.menuRoleList = result.items;
      })
    }

    getAllDisplay() {
      let self = this;
      // this.primengTableHelper.showLoadingIndicator();
      this._accordingRoleServiceProxy.getAll(
        '',
        0,
        999
      ).subscribe(result => {
        // console.log(result)
        self.displayList = result.items;
        // console.log(self.displayList)
      })
    }

    show(userId?: number): void {
      if (!userId) {
        // 新增
        this.userInput = new CreateOrUpdateUserInput();
        this.userInput.user.name = '';
        this.userInput.user.userName = '';
        this.userInput.user.surname = '';
        this.userInput.user.emailAddress = '';
        this.userInput.user.phoneNumber = '';
        this.userInput.user.password = '';
        this.userInput.user.isActive = true;
        this.userInput.userAndRoleId = 0;
        this.userInput.user.shouldChangePasswordOnNextLogin = false;
        this.userInput.user.isTwoFactorEnabled = false;
        this.userInput.user.isLockoutEnabled = false;
        this.userInput.assignedRoleNames = [];
        this.userInput.sendActivationEmail = false;
        this.userInput.setRandomPassword = false;
        this.userInput.organizationUnits = [];
        this.userInput.accordingRoleId = 0;
      } else {
        // 修改
        let self = this;
        this._userServiceProxy.getUserForEdit(userId).subscribe(result => {
          self.userInput.user.id = userId;
          self.userInput.user.name = result.user.name;
          self.userInput.user.password = 'qwertyuiop';
          self.userInput.userAndRoleId = result.userAndRoleId || 0;
          self.userInput.accordingRoleId = result.accordingRoleId || 0;
          self.userInput.user.userName = result.user.name;
          self.userInput.user.surname = result.user.name;
          self.userInput.user.emailAddress = '';
          self.userInput.user.phoneNumber = '';
          self.userInput.user.isActive = true;
          self.userInput.user.shouldChangePasswordOnNextLogin = false;
          self.userInput.user.isTwoFactorEnabled = false;
          self.userInput.user.isLockoutEnabled = false;
          self.userInput.assignedRoleNames = [];
          self.userInput.sendActivationEmail = false;
          self.userInput.setRandomPassword = false;
          self.userInput.organizationUnits = [];
        });
      }
      this.active = true;
      this.modal.show();
    }

    save(): void {
      if (!this.userInput.user.userName || this.userInput.user.userName.trim() === '') {
        this.pMessage.add({ severity: 'warn', key: 'tc', summary: '请输入用户名' });
        return;
      }
      if (!this.validateUserLabel(this.userInput.user.userName)) {
        this.pMessage.add({ severity: 'warn', key: 'tc', summary: '名称只支持字母大小写、数字' });
        return;
      }
      if (this.userInput.user.password === '') {
        this.pMessage.add({ severity: 'warn', key: 'tc', summary: '请输入密码' });
        return;
      }
      if (Number(this.userInput.userAndRoleId) === 0) {
        this.pMessage.add({ severity: 'warn', key: 'tc', summary: '请选择操作权限' });
        return;
      }
      this.userInput.accordingRoleId = 1;
      // if (Number(this.userInput.accordingRoleId) === 0) {
      //   this.pMessage.add({ severity: 'warn', key: 'tc', summary: '请选择显示角色' });
      //   return;
      // }
      let self = this;
      self.saving = true;
      this._userServiceProxy.createOrUpdateUser(this.userInput)
      .pipe(
        finalize(() => {
          self.saving = false;
        })
      ).subscribe(() => {
        self.pMessage.add({ severity: 'success', key: 'tc', summary: self.userInput.user.id ? '修改成功' : '添加成功' });
        self.close();
        self.modalSave.emit(null);
      });
    }

    close() {
      this.active = false;
      this.userInput.userAndRoleId = 0;
      this.modal.hide();
    }
}
