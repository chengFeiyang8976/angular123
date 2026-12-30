import { Component, OnInit, ViewChild, Injector } from '@angular/core';
import { CreateOrEditUserModalyComponent } from './create-or-edit-user-modaly/create-or-edit-user-modaly.component';
import { AppComponentBase } from '@shared/common/app-component-base';
import { CreateOrEditOperateModalComponent } from './create-or-edit-operate-modal/create-or-edit-operate-modal.component';
import { CreateOrEditDisplayModalComponent } from './create-or-edit-display-modal/create-or-edit-display-modal.component';
import {
  UserServiceProxy,
  CreateOrUpdateUserInput,
  MenuServiceProxy,
  AccordingRoleServiceProxy,
  Device4GControlBindServiceProxy
} from '@shared/service-proxies/service-proxies';

@Component({
  selector: 'app-admin-user',
  templateUrl: './admin-user.component.html',
  styleUrls: ['./admin-user.component.scss']
})
export class AdminUserComponent extends AppComponentBase implements OnInit {

  @ViewChild('createOrEditUserModaly', { static: true }) createOrEditUserModaly: CreateOrEditUserModalyComponent;
  @ViewChild('createOrEditOperateModal', { static: true }) createOrEditOperateModal: CreateOrEditOperateModalComponent;
  @ViewChild('createOrEditDisplayModal', { static: true }) createOrEditDisplayModal: CreateOrEditDisplayModalComponent;

  // isLoading: boolean;
  currentTabIndex: number = 0;
  filterText = '';
  selectedPermission = '';
  role = '';
  onlyLockedUsers = false;
  skipCount = 0; // 页码，默认从0开始
  maxResultCount = 12; // 每页最多显示条数
  recordsHisTotal: number = 0;
  currentState=true;
  // menuOrders = {
  //   '1': '地图管理',
  //   '2': '标签管理',
  //   // '3': '统计管理',
  //   '4': '报警管理',
  //   // '5': '考核管理',
  //   '6': '区域设置',
  //   '7': '行为分析',
  //   '8': '设备管理', 
  //   '9': '仅查看不可编辑权限'
  // };
  menuOrders = {
    '6':'设备管理',
    '5':'工单管理',
     '8':'焊机监控',
      '3':'设备绑定',
    '7':'实时状态',
    '4': '报警管理',
    '9': '仅查看不可编辑权限'
  };
  menuRoleList = [];

  constructor(
    injector: Injector,
    private _userServiceProxy: UserServiceProxy,
    private _menuServiceProxy: MenuServiceProxy,
    private _accordingRoleServiceProxy: AccordingRoleServiceProxy,
    private _DevicDevice4GControlBindServiceProxy:Device4GControlBindServiceProxy
  ) {
    super(injector);
  }

  ngOnInit() {
    this.getAllUsers();
    this.getCurrentElectricState();
  }
  // 切换tab
  tabSelect(index: number) {
    this.currentTabIndex = index;
    this.skipCount = 0;
    this.maxResultCount = 10;
    this.recordsHisTotal = 0;
    this.primengTableHelper.records = [];
    if (this.currentTabIndex === 1) {
      this.getOperate();
    } else if (this.currentTabIndex === 0) {
      this.getAllUsers();
    } else if (this.currentTabIndex === 2) {
      this.getDisplaies();
    }
  }
  getAllUsers(): void {
    this.maxResultCount = this.getTableViewMaxCount();
    this.spinner.show();
    this.primengTableHelper.showLoadingIndicator();
    this._userServiceProxy.getUsers(
      this.filterText,
      this.permission ? this.selectedPermission : undefined,
      this.role !== '' ? parseInt(this.role) : undefined,
      this.onlyLockedUsers,
      '',
      this.maxResultCount,
      this.skipCount * this.maxResultCount
    ).subscribe(result => {
      this.recordsHisTotal = result.totalCount;
      this.primengTableHelper.records = result.items;
      this.primengTableHelper.hideLoadingIndicator();
      // this.isLoading = false;
      this.spinner.hide();
    })
  }
  getOperate() {
    this.maxResultCount = this.getTableViewMaxCount();
    this.spinner.show();
    this.primengTableHelper.showLoadingIndicator();
    this._menuServiceProxy.getAll(
      '',
      this.skipCount * this.maxResultCount,
      this.maxResultCount
    ).subscribe(result => {
      // this.isLoading = false;
      this.spinner.hide();
      this.recordsHisTotal = result.totalCount;
      this.primengTableHelper.records = result.items;
      this.primengTableHelper.hideLoadingIndicator();
    })
  }
  getDisplaies() {
    this.maxResultCount = this.getTableViewMaxCount();
    this.spinner.show();
    this.primengTableHelper.showLoadingIndicator();
    this._accordingRoleServiceProxy.getAll(
      '',
      this.skipCount * this.maxResultCount,
      this.maxResultCount
    ).subscribe(result => {
      // this.isLoading = false;
      this.spinner.hide();
      this.recordsHisTotal = result.totalCount;
      this.primengTableHelper.records = result.items;
      this.primengTableHelper.hideLoadingIndicator();
    })
  }
  formatMenu(menus: string) {
    if (menus) {
      let aMenu = menus.split(',');
      let result = [];
      aMenu.forEach(item => {
        result.push(this.menuOrders[item]);
      })
      return result.join(',');
    }
    return '';
  }
  // 删除显示角色
  deleteDisplay(id: number): void {
    this.message.confirm(
      '',
      (isConfirmed) => {
          if (isConfirmed) {
            this._accordingRoleServiceProxy.deleteAccordingRole(id).subscribe(() => {
              this.pMessage.add({severity:'success', key: 'tc', summary:'删除成功'});
              this.getDisplaies();
            });
          }
      }
    );
  }
  //
  getCurrentElectricState(){
    let selt=this;
    this._DevicDevice4GControlBindServiceProxy.getElectricState().subscribe((result:boolean)=>{
      console.log(result);
      selt.currentState=result;
    })
  }
   updateCurrentElectricState(){
    let selt=this;
    this._DevicDevice4GControlBindServiceProxy.updateElectricState(selt.currentState).subscribe(()=>{
      this.pMessage.add({severity:'success', key: 'tc', summary:'配置成功！！'});
    })
  }
  // 删除用户
  deleteUser(id: number): void {
    this.message.confirm(
      '',
      (isConfirmed) => {
          if (isConfirmed) {
            this._userServiceProxy.deleteUser(id).subscribe(() => {
              this.pMessage.add({severity:'success', key: 'tc', summary:'删除成功'});
              this.getAllUsers();
            });
          }
      }
  );
  }
  deleteMenu(id: number): void {
    this.message.confirm(
      '',
      (isConfirmed) => {
          if (isConfirmed) {
            this._menuServiceProxy.deleteMenu(id).subscribe(() => {
              this.pMessage.add({severity:'success', key: 'tc', summary:'删除成功'});
              this.getOperate();
            });
          }
      }
  );
  }
  // 添加
  createInfo(index: number) {
    if (index === 0) {
      this.createOrEditUserModaly.show();
    } else if (index === 1) {
      this.createOrEditOperateModal.show();
    } else if (index === 2) {
      this.createOrEditDisplayModal.show();
    } else {
      // code
    }
  }
  // 分页查询
  paginate(event: any): void {
    const {page} = event;
    this.skipCount = page;
    this.getAllUsers();
  }

}
