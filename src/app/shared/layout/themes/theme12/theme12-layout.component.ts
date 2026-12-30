import { Injector, Component, OnInit, AfterViewInit, ViewChild, OnDestroy, ElementRef } from '@angular/core';
import { appModuleAnimation } from '@shared/animations/routerTransition';
import { ThemesLayoutBaseComponent } from '@app/shared/layout/themes/themes-layout-base.component';
import { UrlHelper } from '@shared/helpers/UrlHelper';
import { AppMenu } from '../../nav/app-menu';
import { AppNavigationService } from '../../nav/app-navigation.service';
import { Router, NavigationEnd, ActivatedRoute } from '@angular/router';
import { OlmapService, PTreeFindIdType } from '@app/shared/common/olmap.service';
import { AppAuthService } from '@app/shared/common/auth/app-auth.service';
import { AlarmHistoriesServiceProxy, UserLoginInfoDto, OrganizationUnitServiceProxy, ListResultDtoOfMarkerOrganizationUnitViewDto, TokenAuthServiceProxy, GetTokenModel } from '@shared/service-proxies/service-proxies';
import * as moment from 'moment';
import { AlarmSignalrService } from './theme12.services';
import { SignalRHelper } from 'shared/helpers/SignalRHelper';
import { TreeNode } from 'primeng/api';
import { ArrayToTreeConverterService } from '@shared/utils/array-to-tree-converter.service';
import { AppSessionService } from '@shared/common/session/app-session.service';
import { finalize } from 'rxjs/operators';
import { DisplayService } from '@app/shared/common/display.service';
import { appServices } from '@app/app.services';
import {ModelMapping,model_tiles1,model_px_switch} from '@app/shared/dict/mapConfig';
import {AppConsts} from '@shared/AppConsts';
import {
  ServicesAlarmControlService
} from '@shared/service-light/service-light';
import { HOUR, MINUTE, SECOND } from 'ngx-bootstrap/chronos/units/constants';
import { getHours } from 'ngx-bootstrap/chronos/utils/date-getters';
import { DataViewComponent } from '@app/main/map-location/data-view.component';

interface AlarmDto {
  alarmType: string;
  alarmName: string;
  alarmTime: string;
  alarmPersions: string;
  alarmMapName: string;
  alarmMapCode: string;
  alarmPersionsCnt: string;
  alarmPoint: string;
}

@Component({
  templateUrl: './theme12-layout.component.html',
  selector: 'theme12-layout',
  styleUrls: ['./common.less', './theme12-layout.component.less'],
  animations: [appModuleAnimation()],
  styles: [`
      :host >>> .ui-dialog .ui-dialog-titlebar {
          background: rgba(0, 179, 255, 0.6) !important;
          color: #ffffff;
          border: 0 !important
      }

      :host >>> .ui-dialog .ui-dialog-content {
          background-color: rgba(0, 15, 42, 0.8) !important;
          color: #fff
      }

      :host >>> .pi-times:before {
          color: #fff !important
      }         
  `]
})

export class Theme12LayoutComponent extends ThemesLayoutBaseComponent implements OnInit {
  menu: AppMenu = null;
  currentTitle = '目标定位';
  currentCopyrightInfo = '版权所有：河南航飞光电科技有限公司';
  systemTitle = '人员定位系统';
  unReadAlarmCount = 0;
  public aTile_list = model_tiles1;
  public my_model_px_switch = model_px_switch;
  startTimeFilter: moment.Moment= moment(moment().format('yyyy-MM-DD'));
  endTimeFilter: moment.Moment= moment().add(1, 'days');  
  historyInfo: AlarmDto[] = [];
  markerTreeData: TreeNode[];
  alarmAudio = './assets/mp3/info.mp3'; // 报警声
  audio: any;
  dealAlarm = [];
  userInfo: UserLoginInfoDto;
  menuOrder: string[] = ['1', '2', '3', '4', '5', '6', '7','8'];
  currentUser = '';
  displayPasswordModel: boolean;
  menuInput: GetTokenModel = new GetTokenModel();
  saving: boolean;
  showOrgina: boolean;
  isInitDisplay: boolean;
  parentsOriginal: any[] = [];
  baseInfo: string = window.localStorage.getItem('baseInfo');
  disService: DisplayService;
  public superUser: any[] = ['admin', 'cadmin', 'hfadmin', 'qmadmin'];
  // 是否显示组合查询菜单
  show_query: boolean = abp.setting.get('operate_config:query') === 'True';
  public show_admin_menu = true;
  public currentDateTime: Date;
  public timer: any;
  now: Date;
  currentnumber=0;
  Is3DDisplay=false; //是否为三维展示
    // 灯控报警信息列表
    light_alarm_list: any[] = [];
    isShowLightAlarm:boolean;
    addTime:any= moment().format('yyyy-MM-DD HH:mm:ss');

  constructor(
    injector: Injector,
    private _appNavigationService: AppNavigationService,
    private _authService: AppAuthService,
    private router: Router,
    private _alarmHistoriesServiceProxy: AlarmHistoriesServiceProxy,
    private _alarmSignalrService: AlarmSignalrService,
    private _olmapService: OlmapService,
    private _sessionService: AppSessionService,
    private _organizationUnitService: OrganizationUnitServiceProxy,
    private _arrayToTreeConverterService: ArrayToTreeConverterService,
    private _tokenAuthServiceProxy: TokenAuthServiceProxy,
    private _appServices: appServices,
    private _alarmControlService: ServicesAlarmControlService,
  ) {
    super(injector);
  }

  ngOnInit() {
    //this.pMessage.add({ severity: 'warn', key: 'tc', summary: '请输入用户名' });
    console.log('theme12初始化');
    console.log("PermissionView:"+AppConsts.PermissionView);
    if(AppConsts.PermissionView==undefined)
    {
        AppConsts.PermissionView=false;
    }
    console.log("Is3DDisplay:"+AppConsts.Is3DDisplay);
    if(AppConsts.Is3DDisplay==undefined)
    {
        AppConsts.Is3DDisplay==false;
    }
    if(AppConsts.Is3DDisplay==true)
    {
        this.Is3DDisplay=true;          
    } 
    else
    {
        this.Is3DDisplay=false;           
    }
    this.installationMode = UrlHelper.isInstallUrl(location.href);
    this.menu = this.authPerpareMenus();
    console.log(this.menu);
    let allMenu = this._appNavigationService.getAllMenu();
    let currentMenu = allMenu.items.find(p => this.router.url.endsWith(p.route));
    if (currentMenu) {
      this.currentTitle = this.l(currentMenu.name);
    }
    let a = this.menu.items.find(p => this.router.url.endsWith(p.route));
    if (a) {
      this.currentTitle = this.l(a.name);
    }
    if(AppConsts.IsIframe==undefined)
    {
        AppConsts.IsIframe=false;
    }
    let currentLoginUser="";
    if(AppConsts.IsIframe==true)
    {
       currentLoginUser='CAdmin';    
    } 
    else
    {
      currentLoginUser = this._sessionService['user']['loginUserName'];
    }  
     
    
    this.currentUser = currentLoginUser ? currentLoginUser : this._sessionService['user']['userName'];
    if(AppConsts.IsIframe==false)
    {
        if (!this.superUser.includes(this.currentUser)) {
          let menuOrder = this._sessionService['user']['menuOrder'];
          this.menuOrder = menuOrder ? this._sessionService['user']['menuOrder'].split(',') : [];
          console.log(this.menuOrder);
          if( this.menuOrder.includes('9')){
            console.log('9999999999999999');
            AppConsts.PermissionView=true;
          }
        } 
    } 
     
   
    //this.showOrgina = this.menuOrder.includes('5');
    this.menuInput.username = this.currentUser;
    this.systemTitle = abp.setting.get('AppConfig:title');
    this.currentCopyrightInfo = abp.setting.get('AppConfig:Copyright');
    this.userInfo = this._sessionService.user;
    this.markerTreeData = JSON.parse(window.localStorage.getItem('markerTreeData'));
    let thisComponent = this;
    thisComponent.getTreeDataFromServer();
    thisComponent.getAlarmHistories();
    thisComponent.setAlarmMessage();
    abp.event.on('abp.alarm.query', message => {
      this.unReadAlarmCount--;
    });
    // 监听是否更新组织机构，更新后更新缓存
    abp.event.on('abp.origin.update', message => {
      // console.log(message)
      thisComponent.getTreeDataFromServer();
    });
    // 路由监听,根据路由变化更改左上角显示
    thisComponent.router.events.subscribe((event) => {
      if (event instanceof NavigationEnd) {
        const { url } = event;
        //if (url === '/app/main/mapLocation') {
        if (url === '/app/main/dataview') {
          thisComponent.getAlarmHistories();
        }else if (url === '/app/main/mapview') {
          thisComponent.getAlarmHistories();
        } else if (url.includes('/app/main/loc/history')) {
          thisComponent.changeMenu('行为分析');
        } else if (url.includes('/app/main/loc/locAlarms')) {
          thisComponent.changeMenu('报警管理');
        }
      }
    });
    thisComponent.getCurrentRouter(this.router.url);
    this.now = new Date();
    setInterval(() => {
      this.now = new Date();
    }, 1000);
    // this.initLightAlarm();
    // setInterval(()=>{
    //   this.getAlarmHistories();
    // },20*1000);
  }

  authPerpareMenus() {
    let menus = this._appNavigationService.getTopMenu();
    menus.items.forEach((item, index) => {
      if (item.route === '/app/main/loc/performmance' && !this.show_query) {
        menus.items.splice(index, 1);
      }
    });
    return menus;
  }

  getCurrentRouter(url: string) {
    //if (url.includes('/app/main/mapLocation')) {
    if (url.includes('/app/main/mapview')) {
   // if (url.includes('/app/main/deviceview')) {
      this.changeMenu('系统首页');
    } else if (url.includes('/app/main/loc/history')) {
      this.changeMenu('行为分析');
    } else if (url.includes('/app/main/loc/locAlarms')) {
      this.changeMenu('报警管理');
    } else if (url.includes('/app/admin/admin-user')) {
      this.changeMenu('用户管理');
    } else if (url.includes('/app/admin/organization-units')) {
      this.changeMenu('机构管理');
    } else if (url.includes('/app/main/loc/lMaps')) {
      this.changeMenu('地图管理');
    } else if (url.includes('/app/main/loc/locationMarkers')) {
      this.changeMenu('标签管理');
    }else if (url.includes('/app/main/loc/customerManager')) {
      this.changeMenu('访客管理');
    } else if (url.includes('/app/main/loc/statisticInfos')) {
      this.changeMenu('统计管理');
    } else if (url.includes('/app/main/loc/attend')) {
      this.changeMenu('考勤管理');
    } else if (url.includes('/app/main/loc/locInspects')) {
      this.changeMenu('考核管理');
    } else if (url.includes('/app/main/loc/DeviceCardAndLora')) {
      this.changeMenu('设备管理');
    } else if (url.includes('/app/main/loc/DeviceCardRealData')) {
      this.changeMenu('实时状态');
    } else if (url.includes('/app/main/loc/DeviceWorkOrder')) {
      this.changeMenu('工单管理');
    } else if (url.includes('/app/main/loc/Device4GControlRealData')) {
      this.changeMenu('焊机监控');
    } else if (url.includes('/app/main/loc/Device4GControlAndFire')) {
      this.changeMenu('设备绑定');
    } 
    // else if (url.includes('/app/main/loc/JudgeCarPosition')) {
    //   this.changeMenu('车位管理');
    // }
  }
initLightAlarm(){
  let _this=this;
  console.log(this.addTime);
  _this._alarmControlService.getAlarmStaticInfo(this.addTime).subscribe(res => {  
    console.log(res);
    let flagInfo=false;
    [].concat(res).forEach(element => {
      console.log(element.alarmCount);
      if(element.alarmCount>0){
        flagInfo=true;
      }
    });
    if(flagInfo){
      this.isShowLightAlarm=true;
      //this.addTime= moment().format('yyyy-MM-DD HH:mm:ss');
    }
    let aIcon = ['icon-xiaofangyali', 'icon-gaowenbaojing', 'icon-dianliu', 'icon-jinru',
    'icon-likaiim', 'icon-renyuanchaochubianjie', 'icon-jinggao', 'icon-baojing', 'icon-chuku',
    'icon-SOS', 'icon-icon_shibai', 'icon-iconku_Artboard', 'icon-wenduxiajiang1'];
    _this.light_alarm_list = [].concat(res).map(item => {
      item.type = 1;     
      if (item.alarmName.includes('过压')) {
          item.icon = aIcon[0];
          item.color = '#fb7b6a';
      }
      if (item.alarmName.includes('欠压')) {
          item.icon = aIcon[11];
          item.color = '#fb7b6a';
      }
      if (item.alarmName.includes('高温')) {
          item.icon = aIcon[1];
          item.color = '#fb7b6a';
      }
      if (item.alarmName.includes('低温')) {
          item.icon = aIcon[12];
          item.color = '#fb7b6a';
      }
      if (item.alarmName.includes('电')) {
          item.icon = aIcon[2];
          item.color = '#fb7b6a';
      }
      if (item.alarmName.includes('异常')) {
          item.icon = aIcon[10];
          item.color = '#fb7b6a';
      }
      return item;
  });
});
}
closelightAlarm(){
  this.isShowLightAlarm=false;
}
toAlarmInfo(item: any) {
  // console.log(item);
  const {type} = item;
  if (type === 1) {
      this.router.navigate(['/app/main/loc/equipment'], {
          queryParams: {
              type: item.alarmType,
          },
      });
  } else {
      this.router.navigate(['/app/main/loc/locAlarms'], {
          queryParams: {
              type: item.alarmType,
          },
      });
  }
}
  private setAlarmMessage(): void {
    /**
    * @cmd 报警类别
    * @alarmTime 报警时间
    * @alarmPersions 触发报警员工
    * @alarmPersionsCnt 触发报警员工数量
    * @alarmMapName 触发报警车间名称
    * @alarmMapCode
    * @alarmName 报警名称
    * @cmdTimestape
    * @alarmPoint 触发报警的坐标点
    * @monitorStyle 报警提示类别
    */
    let thisComponent = this;
    // abp.event.trigger('abp.alarm.alert', {summary: '非法闯入' + '-' + '张三', detail: '闯入报警,15:01:20'});
    // abp.event.trigger('abp.alarm.alert', {summary: '非法脱岗' + '-' + '张三', detail: '脱岗报警,15:05:20'});
    // abp.event.trigger('abp.alarm.alert', {summary: 'SOS报警' + '-' + '张三', detail: 'SOS报警,15:07:20'});
    // abp.event.trigger('abp.alarm.alert', {summary: '全域聚集' + '-' + '张三,李四,王五', detail: '全域聚集,15:09:20'});
    abp.event.on('abp.locationService.alarmMessage', (message) => {
    let mac = message, isBelong = false;
    // console.log(mac)
    //let baseInfo = JSON.parse(this.baseInfo);
    let baseInfo='admin';
    let count = 0;
    let isRejectAlarm = false;
    // if (baseInfo['userName'] !== 'admin') {
    //   let allMarks = mac.allMarks || [];
    //   allMarks.forEach(element => {
    //     let geo = {mapcode: Number(element.mapcode), x: element.x, y: element.y};
    //     let markerTreeNode = thisComponent._olmapService.findTreeNodeRecursive(
    //       thisComponent.markerTreeData[0],
    //       element.macAddr.substring(3),
    //       PTreeFindIdType.MacID
    //     );
    //     // 判断当前角色是否包含该点信息
    //     let layerTreeData = JSON.parse(window.localStorage.getItem('layerTreeData')) as TreeNode[];
    //     let displayFeatures = thisComponent._appServices.getGlobalByKey('displayFeatures');
    //     // console.log(displayFeatures)
    //     if (!thisComponent.isInitDisplay) {
    //       thisComponent.disService = new DisplayService(
    //         layerTreeData,
    //         displayFeatures,
    //         thisComponent.parentsOriginal
    //       );
    //       thisComponent.isInitDisplay = true;
    //     }
    //     if (thisComponent.isInitDisplay) {
    //       isBelong = thisComponent.disService.JudgeMacIsBelongDisplay(markerTreeNode, geo, message.macAddr);
    //       // console.log('isBelong', isBelong)
    //       if (!isBelong) {
    //         isRejectAlarm = true;
    //         return;
    //       } else {
    //         isRejectAlarm = false;
    //         count++;
    //       }
    //       // console.log(count, Number(element.alarmnum))
    //       isRejectAlarm = count < Number(element.alarmnum);
    //     }
    //   });
    // }
    if (isRejectAlarm) { return; }
    // 此处做判断是否属于显示角色所属
    const { alarmName, alarmTime, cmd } = mac;
    let time = moment(alarmTime).format('HH:mm:ss');
    let MacInMapName='';
    let notifymsg = '';
    // if (markerTreeNode) {
      thisComponent.unReadAlarmCount++;
      if (thisComponent.markerTreeData) {
        if (cmd !== '区域超员') {
          let node = thisComponent._olmapService.findTreeNodeRecursive(
            thisComponent.markerTreeData[0],
            mac.alarmPersions,
            PTreeFindIdType.MacID
          );
          
          if(this.Is3DDisplay==true){
            console.log(thisComponent.my_model_px_switch);
            console.log(thisComponent.aTile_list);        
            console.log(JSON.stringify(message));
            // for(let i=0;i<thisComponent.my_model_px_switch.length;i++){
            //   if(thisComponent.my_model_px_switch[i].pxNum==message.peopleMapCode)
            //   {
            //       let mapCode_=thisComponent.my_model_px_switch[i].modelNum;
            //       MacInMapName=thisComponent.aTile_list.find(item=>item.code==mapCode_).label;               
            //       break;                    
            //   }
            // }   
            const found = thisComponent.aTile_list.find(item => item.code === message.peopleMapCode);
            if (found) {
              MacInMapName = found.label;
            } else {
              MacInMapName = ''; // 或其他默认值
            }
            if (node) {
              notifymsg = `[${cmd}]|${node.label}|${alarmName}|${message.mac}|${MacInMapName}|${time}`;
            } else {
              notifymsg = `[${cmd}]|${mac.alarmPersions}|${alarmName}|${message.mac}|${MacInMapName}|${time}`;
            }
            if(cmd=="车位报警"){
              notifymsg = `[${cmd}]|${alarmName}|${time}`;
            }
          }else{
            console.log(thisComponent.my_model_px_switch);
            console.log(thisComponent.aTile_list);        
            console.log(JSON.stringify(message));
            console.log(JSON.stringify(node));
            for(let i=0;i<thisComponent.my_model_px_switch.length;i++){
              if(thisComponent.my_model_px_switch[i].pxNum==message.peopleMapCode)
              {
                  let mapCode_=thisComponent.my_model_px_switch[i].modelNum;
                  MacInMapName=thisComponent.aTile_list.find(item=>item.id==mapCode_).label;               
                  break;                    
              }
            }   
            if (node) {
              notifymsg = `[${cmd}]|${node.label}|${alarmName}|${message.mac}|${MacInMapName}|${time}`;
            } else {
              notifymsg = `[${cmd}]|${mac.alarmPersions}|${alarmName}|${message.mac}|${MacInMapName}|${time}`;
            }
          }
          
        }
        if (cmd === '脱岗报警') {
          notifymsg = `[${cmd}]|${time}|${alarmName}`;
        } else if (['区域超员', '全域聚集'].includes(cmd)) {
          notifymsg = `[${cmd}]|[${mac.alarmPersionsCnt || 0}人]|${alarmName}|(${mac.alarmPersions})|${time}`;
        } else if (['巡检报警'].includes(cmd)) {
          let aAlarmName = alarmName.split('|');
          notifymsg = `[${cmd}]|${time}|【未完成巡检路线：${aAlarmName[0]}】【未完成巡检点：${aAlarmName[1]}】【未巡检人员：${mac.alarmPersions}】`;
        }
        // else if (['考核报警'].includes(cmd)) {
        //   let aAlarmName = alarmName.split('|');
        //   notifymsg = `[${cmd}]|${time}|【未完成考核：${aAlarmName[0]}】`;
        // }else if (['考核完成'].includes(cmd)) {
        //   let aAlarmName = alarmName.split('|');
        //   notifymsg = `[${cmd}]|${time}|【完成考核：${aAlarmName[0]}】`;
        // }
        // 严控检测
        let currentItem = window.localStorage.getItem('yk');
        let currentMac: any;
        if (currentItem) {
          currentItem = JSON.parse(currentItem);
          currentMac = currentItem['locationMaker']['identifyID'];
        }
        // if (cmd === 'SOS') {
        //   let markerTreeNode = thisComponent._olmapService.findTreeNodeRecursive(
        //     thisComponent.markerTreeData[0],
        //     message.mac,
        //     PTreeFindIdType.MacID
        //   );
        //   if (currentItem && markerTreeNode['data'] && currentMac === markerTreeNode['data']['locationMaker']['identifyID']) {
        //     return;
        //   } else {
        //     abp.event.trigger('abp.alalrm.sos', mac);
        //   }
        // }
        let markerTreeNode = thisComponent._olmapService.findTreeNodeRecursive(
          thisComponent.markerTreeData[0],
          message.mac,
          PTreeFindIdType.MacID
        );
        if (currentItem && markerTreeNode['data'] && currentMac === markerTreeNode['data']['locationMaker']['identifyID']) {
          return;
        } else {
          abp.event.trigger('abp.alalrm.sos', mac);
        }
        let aNoticeMsg = notifymsg.split('|');
        let noticeTitle = aNoticeMsg.shift();
        let noticeLocation = aNoticeMsg.shift();
        let noticeMsgText = aNoticeMsg.join(',');
        if ('monitorStyle' in mac) {
          let aMonitorStyle = mac['monitorStyle'].split('').map((item: any) => Number(item));
          // console.log(aMonitorStyle)
          // [1,1,1,1,1]:视频、界面、声音、弹框、声光报警
          if (aMonitorStyle) {
            if (aMonitorStyle[4] === 1) {
              // 开启了声光报警
              abp.event.trigger('abp.light.open');
              // abp.event.trigger('abp.alarm.light', {summary: noticeTitle + '-' + noticeLocation, detail: noticeMsgText});
            }
            if (aMonitorStyle[0] === 1) {
              // 触发视频监控，在此处判断是否开启视频联动功能
              abp.event.trigger('abp.alalrm.monitor', mac);
            }
            if (aMonitorStyle[3] === 1) {
              console.log('触发弹框');
              abp.event.trigger('abp.alarm.alert', {summary: noticeTitle + '-' + noticeLocation, detail: noticeMsgText});
              // if (cmd === 'SOS'){
              //   abp.event.trigger('abp.alarm.alert', {summary: '考核完成' + '-' + noticeLocation, detail: '完成时间：'+time});
              // }else{
              //   abp.event.trigger('abp.alarm.alert', {summary: noticeTitle + '-' + noticeLocation, detail: noticeMsgText});
              // }              
            }
            if (aMonitorStyle[2] === 1) {
              // 语音
              thisComponent.audio.play();
            }
          }
        }
      }
      console.log(notifymsg);
      let aNoticeMsg = notifymsg.split('|'); 
      let alarmTypeInfo=aNoticeMsg.shift();
      let Atype=0;
      if(alarmTypeInfo=='[非法闯入]'){
          Atype=0;
      }else if(alarmTypeInfo=='[非法闯出]'){
          Atype=1;
      }else if(alarmTypeInfo=='[区域超员]'){
          Atype=2;
      }else if(alarmTypeInfo=='[脱岗报警]'){
          Atype=3;
      }else if(alarmTypeInfo=='[全域聚集]'){
          Atype=4;
      }else if(alarmTypeInfo=='[SOS]'){
          Atype=5;
      }else if(alarmTypeInfo=='[休眠报警]'){
          Atype=6;
      }else if(alarmTypeInfo=='[越界报警]'){
          Atype=8;
      }else if(alarmTypeInfo=='[滞留报警]'){
          Atype=9;
      }else if(alarmTypeInfo=='[静默报警]'){
          Atype=10;
      }else if(alarmTypeInfo=='[人卡分离]'){
        Atype=19;
    }
      let relateInfo=aNoticeMsg.shift();
       var json={
            'generateTime':alarmTime,
            'alarmType':Atype,
            'relateInfo':relateInfo
        }  
      abp.event.trigger('abp.alarm.info', json);
    // }
  });
  }

  isShowMenu(item: any) {
    const { id, route } = item;
    // console.log(this.menuOrder, id)
    return this.menuOrder.includes(id) || id === '';
  }

    // tslint:disable-next-line:use-lifecycle-interface
  ngAfterViewInit() {
    this.creatAudio();
    // const _this = this;
    //   this.timer = setInterval(() => {
    //       _this.currentDateTime = new Date();
    //   }, 1000);
  }

  private getTreeDataFromServer(): void {
    let self = this;
    console.log('将组织机构存储到缓存中');
    console.log('_alarmSignalrService初始化11111');
    SignalRHelper.initSignalR(() => {
      console.log('_alarmSignalrService初始化');
      self._alarmSignalrService.init();
    });
    this._organizationUnitService.getOrganizationUnitsWithMarkers().subscribe((result: ListResultDtoOfMarkerOrganizationUnitViewDto) => {
      // 将组织机构存储到缓存中
      window.localStorage.setItem('markerTreeData', JSON.stringify(result.items));
      //console.log(result.items);
      self.parentsOriginal = result.items.filter(item => !item.isMarker);
      self.markerTreeData = self._arrayToTreeConverterService.createTree(result.items,
        'parentId',
        'id',
        null,
        'children',
        [
          {
            target: 'label',
            targetFunction(item) {
              if (item.isMarker) {
                return item.displayName + '(' + item.locationMaker.identifyID + ')';
              } else {
                return item.displayName;
              }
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
            target: 'data',
            targetFunction(item) {
              return item;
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
            target: 'roleCount',
            targetFunction(item) {
              return item.roleCount;
            }
          }
        ]);

      self.markerTreeData[0].expanded = true;
     
    });

  }

  ngOnDestroy() {
    this._alarmSignalrService.disconnect();
    clearInterval(this.timer);
  }
  
  changeMenu(name) {
    this.currentTitle = this.l(name);   
  }
  // 获取报警信息
  getAlarmHistories() {
    const _this = this;
    this._alarmHistoriesServiceProxy.getAll(
      '',
      this.endTimeFilter,
      this.startTimeFilter,      
      -1,
      false,
      true,
      '',
      0,
      999
    ).subscribe(result => {
      // console.log(result)
      _this.dealAlarm = result.items.filter(item => !item.alarmHistory.isDeal);
      _this.unReadAlarmCount = _this.dealAlarm.length;
      abp.event.trigger('abp.alarm.info', _this.dealAlarm.splice(0, 6));
    });
  }

  logout(): void {
    this._authService.logout();
  }

  // 设置报警DOM
  creatAudio() {
    this.audio = new Audio(this.alarmAudio);
  }

  toLocalarm(event: any) {
    this.router.navigate(['/app/main/loc/locAlarms'], {
      queryParams: {
        f: 1
      }
    });
  }
  // 前往用户管理
  toUsers(): void {
    this.changeMenu('用户管理');
    this.displayPasswordModel = true;
    this.menuInput = new GetTokenModel();
    this.menuInput.username = this.currentUser;
  }
  closePassword() {
    this.displayPasswordModel = false;
  }
  toLogin(): void {
    let self = this;
    this._tokenAuthServiceProxy.login(self.menuInput).pipe(
      finalize(() => {
        self.saving = false;
      })
    ).subscribe((result) => {
      // console.log(result)
      if (result && result['result'] === 0) {
        self.router.navigate(['/app/admin/admin-user'], {});
        self.closePassword();
      } else {
        self.pMessage.add({ severity: 'warn', key: 'tc', summary: '密码错误' });
      }
    });
  }
  // 判断是否参与菜单权限
  showMenuLink() {
    // currentUser
    this.show_admin_menu = this.superUser.includes(this.currentUser);
  }
}
