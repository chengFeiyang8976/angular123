import {
    Component,
    OnInit,
    AfterViewInit,
    ViewChild,
    ElementRef,
    Injector,
    NgZone,
    OnDestroy,
    ChangeDetectorRef,
    AfterViewChecked,
    AfterContentChecked,
    DoCheck,
    OnChanges
} from '@angular/core';
import Projection from 'ol/proj/Projection';
import { Router,ActivatedRoute } from '@angular/router';
import { SignalRHelper } from 'shared/helpers/SignalRHelper';
import { TreeNode, SelectItem, MenuItem } from 'primeng/api';
import { AppComponentBase } from '@shared/common/app-component-base';
import {
    OrganizationUnitServiceProxy,
    LMapsServiceProxy,
    GetLMapForViewDto,
    ListResultDtoOfMarkerOrganizationUnitViewDto,
    IpCamerasServiceProxy,
    LocAlarmsServiceProxy,
    AlarmType,
    DataViewServiceProxy,
    CustomerInfo,
    PersonTypeDto,
    PersonTypeOnlineDto,
    ExpireDayServiceProxy,
    AStarDataServiceProxy,
    AStarDataForViewDto,
    WorkType,
    DeviceInHandInfoServiceProxy,
    CreateAStarPathDto,
    ZH_WifiInfoServiceProxy,
    ExamineAreaSettingServiceProxy,
    HistoryMarkInfo,
    IpCameraDto,
    UpdateAlarmContentByNoUserDto,
    GetAlarmHistoryForViewDto,
    AlarmHistoriesServiceProxy,
    ListResultDtoOfDeviceGroupOrganizationUnitViewDto,
    DeviceRealDataServiceProxy,
    DeviceCardServiceProxy,
    DeviceLoraServiceProxy,
    DeviceGroupServiceProxy,
     WorkOrderOnlineEditServiceProxy,
    DeviceCardDto,
} from '@shared/service-proxies/service-proxies';
import { MonitorService } from '@shared/monitor/montior';
import { ServicesHomeService } from '@shared/service-home/service-home';
import { Observable,interval,InteropObservable,TimeInterval} from 'rxjs';
import { ArrayToTreeConverterService } from '@shared/utils/array-to-tree-converter.service';
import { deviceViewSignalrService } from './maplocation.services';
import {
    CalculateService,IMapAxis,
} from '@app/shared/common/calculate.service';
import Static from 'ol/source/ImageStatic';
import { DisplayService } from '@app/shared/common/display.service';
import {
    OlmapService,
    PTreeFindIdType,
} from '@app/shared/common/olmap.service';
import ImageLayer from 'ol/layer/Image';
import Feature from 'ol/Feature';
import { Map, View, Overlay } from 'ol';
import Point from 'ol/geom/Point';
import {getCenter,Extent} from 'ol/extent';
import { AppConsts } from '@shared/AppConsts';
import * as moment from 'moment';
import { Starter } from '../../../assets/EngineFile/js/starter';
import { VideoStarter } from '../../../assets/EngineFile/video/js/start';
import { AStar,Array2D,GetCurrentPOsition,GetRightPosition,Point1,Calculate } from '../../../assets/EngineFile/js/AStar.js';
import { Starter2d } from '../../../assets/src/js/start';
import { MenuTree } from '../../../assets/src/js/menuTree';
import { model_tiles,model_px_switch } from '@app/shared/dict/mapConfig';
import { WSAvcPlayer } from '../../../assets/http-live-player.js';
import { appServices } from '@app/app.services';
import * as _ from 'lodash';
import { ServicesOutService } from '@shared/service-outline/service-outline';
import { ePieChartOptions, GaugeChartOptions, LineChartOptions, AtChartOption, AlarmChartOption } from '@app/shared/common/chartData/charts';

import { ContextMenu } from '@app/shared/common/menu/index';
import { workTypeListInfo } from '../../../assets/typeConfig';
import { Console } from 'console';
import { PathOptimization } from '../../../assets/common/js/org.js';
import { forEach } from 'lodash';
import {VideoServer} from '../../../assets/src/js/videoServer';
import { HttpClient } from '@angular/common/http';
import { Icon, Style, Circle, Stroke, Fill, Text as olText } from 'ol/style';
import IconAnchorUnits from 'ol/style/IconAnchorUnits';
import VectorSource from 'ol/source/Vector';
import VectorLayer from 'ol/layer/Vector';
import {Htengine3dStarter} from 'htengine3d';
import { random } from 'turf';


@Component({
    selector: 'app-device-dataview',
    templateUrl: './device-dataview.component.html',
    styleUrls: ['./device-dataview.component.scss','./ol.scss','mainCore.scss'],
    styles: [`
    :host >>> .ant-progress-line {
        width: 260px;
     }
     :host >>> .ant-progress-text {
         color: rgb(47, 114, 138);
         font-weight: bold;
     }
     :host >>> .ant-radio-button-wrapper {
         background: transparent;
         border: none;
         color: #ffffff;
     }
     :host >>> .ant-radio-button-wrapper:not(:first-child)::before{
         background-color: rgb(55, 109, 119);
     }
     :host >>> .ant-tag-has-color {
         border-radius: 4px
     }
     :host >>> .ant-progress-circle {
         text-align: center
     }
     :host >>> .tool_radio_main {
         display: inline-block;
         min-width: 400px;
         max-width: 1500px;
         /*width: auto;*/
         /*display: flex;*/
         max-height: 40px;
     }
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
    
     :host >>> .ant-checkbox+span {
         color: #fff !important
     }
    
     :host >>> .ui-tree-filter {
         background: rgba(0, 31, 48, 0)
     }
     :host >>> .ant-progress-circle-trail {
        stroke: rgb(11,49,116,0.5);
    }
    :host >>> .ant-progress-text{
        color:#007eff;
    }
    :host >>> .ui-dialog-content{
        overflow-y: scroll;
        max-height: 500px;
        min-height:300px;
    }
    :host >>> .ui-tree .ui-tree-container {
        height: 715px;
        margin: 0;
        overflow: auto;
        padding: 0.25em;
        white-space: nowrap;
    }
     :host >>>   .tab_content_main>div:nth-child(1) .ant-progress-text{
       color: rgba(8, 127, 247, 1) !important;
    } 
       :host >>>   .tab_content_main>div:nth-child(2) .ant-progress-text{
      color: rgba(4, 180, 205, 1) !important;
    } 
       :host >>>   .tab_content_main>div:nth-child(3) .ant-progress-text{
       color: rgba(27, 178, 135, 1) !important;
    } 
       :host >>>   .tab_content_main>div:nth-child(4) .ant-progress-text{
        color: rgba(172, 188, 114, 1) !important;
    } 
       :host >>>   .tab_content_main>div:nth-child(5) .ant-progress-text{
       color: rgba(108, 47, 192, 1) !important;
    } 
       :host >>>   .tab_content_main>div:nth-child(6) .ant-progress-text{
       color: rgba(182, 122, 48, 1) !important;
    } 
       :host >>>   .tab_content_main>div:nth-child(7) .ant-progress-text{
       color: rgba(202, 106, 76, 1) !important;
    } 
       :host >>>   .tab_content_main>div:nth-child(8) .ant-progress-text{
       color: rgba(225, 43, 103, 1) !important;
    } 
        :host >>> .normal-canvas canvas {
            width: 350px;
            height: 200px;
        }
        :host >>> .large-canvas canvas {
            width: 640px;
            height: 480px;
        }
        :host>>>  .highDefinition .ui-dropdown .ui-dropdown-trigger .ui-dropdown-trigger-icon {
            top: 50%;
            left: 50%;
            margin-top: -.5em;
            margin-left: -1em;
            position: absolute;
        }
        :host>>> .highDefinition .pi{
        font-size: 2.5em !important;
        }
        :host>>>  .highDefinition .ui-inputtext{
        font-size: 32px !important;
        }
        :host>>>  .highDefinition .ui-dropdown{
        min-width: 20em;
        }
        :host>>>  .highDefinition .ui-widget{
         font-size: 24px !important;
        }
         :host>>>  .highDefinition .ui-dropdown-panel .ui-dropdown-filter-container .ui-dropdown-filter-icon{
         right:0.357em !important;
         }
         :host>>>  .ps-content{
            height:99%;
         }
        
        
    `]
})


export class deviceDataViewComponent
    extends AppComponentBase
    implements OnInit, AfterViewInit, OnDestroy, AfterViewChecked, AfterContentChecked, DoCheck, OnChanges {
    @ViewChild('mapDiv', { static: false })
    mapDivView: ElementRef;
    @ViewChild('footMapList', { static: false })
    footMapList: ElementRef;
    
    //轨迹优化
    p=new PathOptimization();
    //组织机构
    menuTree=new MenuTree();
    //#region  属性
    public GeneralMapCode = 1;
    public ePieChartOptions = ePieChartOptions;
    public echartsIntance: any;
    public echartsDepartmentInstance: any;
    public pieChartLabels: any[] = [];
    public pieChartData: any[]; 
    public THREE_APP: Starter2d;
    public THREE_APP3D: Starter;
    public video_App:VideoStarter;
    public videoServer:VideoServer;
    currentSelectedModelName = '室外';//当前模型名称
    currentSelcetModelInfo:any={ 
        label:'二楼',
        value: {
            id: 1,          
            labelName: '二楼',
        }
    };   
    audio: any;
    markerImageUrl = './assets/images/People/1/1.png';
    markerImageColor = '#ff0000';
    //版权信息
    CopyrightChen='';
    //#endregion
    timer: any;
    dormateTimer: any;
    locationTime: any;
    alarmRegionTimer: any; // 电子围栏定时

    currentFilterName='';

    showRightBox = true;
    selectedVlabelShows: boolean[] = [false, false, false, false, false];
    markerTreeData: TreeNode[];
    //组织机构
    organizationList=[];
    newworkersList=[];
    // 原始组织数据
    origainalLoading = true;
    aOriginalMarker: any[] = [];
    newOriginalMarker: any[] = [];
    parentsOriginal: any[] = [];
    parentOrgChen:any[]=[];
    personTagInfo:any[]=[];
    personXinLvInfo:any[]=[];
    // 节点追踪
    treeTrackNode = [];
    layerTreeData: TreeNode[];
    staticTreeData: any[];
    // 历史信息
    historyInfo = [];
    poiFeature = null;
    displayModal: Boolean;
    displayModal9: Boolean;
     // 摄像头电子围栏
     videoAreaFeatures: Feature[] = [];
    isInstallServer: Boolean; // 是否安装ffmpeg本地服务
    isLoadingStaticInfo = false;
    videoAreaGeoList = [];
    ExamineAreaGeoList = [];//存储区域
    AllMarkOrg=[];                                                         
    AllMarkOrg1=[];
    AllOutLineMarkOrg=[]; //存储离线标签数据
    monitors: SelectItem[];
    selectedMonitor: string;     
    currentMonitorID = 0; // 当前严控监听的摄像头区域ID 
    isKill = false;
    isClient = '正在建立连接……';
    defaultMonitor: any[] = []; // 默认播放的监控
    wsavc: any;
    wsavc1:any;
    wsavc2:any;
    wsavc3:any;
    wsavc4:any;
    wsavc5:any;
    wsavc6:any;
    wsavc7:any;
    wsavc8:any;
    wsavc9:any;
    contextItems: MenuItem[]; // 组织机构右键自定义菜单
    yankongMember: object;
    otherInfo = {};
    mapIndex = 0; // 左右箭头切换地图的标识符
    SwitchZongtuFlag=false; //转总图后存储
    FaceRecognition=true;//左下角展示统计数据还是展示二道门数据
    lixianshuzu=[];//离线数组
    displayModel = false; // 是否显示大屏监控
    markerTemp = { head: '详细信息', value: '' }; // 弹框显示内容
    alarmType = AlarmType; // 报警类型
    videoHead='';//视频弹窗标题
    videoHead2='';//视频弹窗标题
    videoHead3='';//视频弹窗标题
    videoHead4='';//视频弹窗标题
    alarminfoId=-1;//报警处理弹窗id
    remoteServiceBaseUrl: string = AppConsts.remoteServiceBaseUrl;
    ffmpegPlugAddress: string = AppConsts.remoteServiceBaseUrl + '/Fileuploaded/ffmpeg-server.zip'; // 视频转码服务下载地址
    monitorSocket = 'ws://169.169.39.228:10006'; // 客户端视频转码地址   
    Is3DDisplay=false;  
    peopleModelScale=2;
    IsvideoServer=false;
    IsJumpVideoAnalysisSystem=false;
    VideoAnalysisSystemURL="https://www.baidu.com/";

    FaceRecognitionSumNum=0;//人脸识别总人数
    FaceRecognitionStrangerbabyNum=0;//人脸识别陌生人数量
    FaceRecognitionCarNum=0;//内场车辆数量
    extent: Extent = [0, 0, 2640, 1940];
    public aTitle_list_Factory=[];//车间列表
    // @ts-ignore
    formatCircle = (percent: number) => `${percent}`;

    g_map2d:any[] = []; // A星算法数组
    IsOpenDebug=false;//是否开启调试模式
    // 左侧菜单
    left_menu_close: boolean;
    right_menu_close: boolean;
    bottom_menu_close: boolean;
    highDefinition:boolean;
    //控制人员定位与DataView切换
    dataView=true;
    features: Feature[] = [];
    vectorSource = new VectorSource({
        features: this.features,
        attributions: '',
    });
    //人员标签信息
    allMarkInfoHeartRate: any[] = [];
    //心率信息
    IsOpenHeatRate=false;
    XiaoBaoDangModelOrder=['主洗车间','准备车间','块煤仓','原煤仓','产品仓'];
    //引擎平滑周期
    cycleInterval=600;
    //轨迹模拟字符串
    SimulateLocation='000000000412|971|1139|1577|1123|0';
    //排序模型列表
    modelTitleList=[0,1723869108602,5,1,2,3,4];
    //实际高度和三维引擎模型高度映射关系
    heightScale='0|256|-2.1|1.01';
   
    JumpPersonInfo:any[]=[];//存储跳转人员
    AstarPathInfo:CreateAStarPathDto=new CreateAStarPathDto();
    filterValue:string;
    TodayCurrentCustomer={
        todayOnlineSumCount:0,
        todayCurrentOnlineCount:0,
        todayOutlineCount:0,
        todayAlarmCount:0,
    };//存储当天访客在线情况

    g_map2d_section:any[] = []; // A星算法数组
    g_customerList:any[]=[];//访客列表
    customerFilter:string;//访客数据筛选
    customerBlackFlag=false;//访客黑名单筛选
    customerAlarmFlag=false;//访客报警人员筛选
    dialog_IsShow=false;//视频弹窗是否显示
    dialog_IsShow2=false;//视频弹窗是否显示
    dialog_IsShow3=false;//视频弹窗是否显示
    dialog_IsShow4=false;//视频弹窗是否显示
    AlarmFirst=true;//自动跟踪

    statisticsList:any[]=[];//存储统计信息
    alarmHistoryInfo:any[]=[];//存储历史报警信息
    alarmHistoryInfo_filter:any[]=[];//存储历史报警信息
    cardRealDataInfo:any[]=[];//存储卡实时数据信息
    cardDataInfo:any[]=[];//存储卡数据信息
    cardLoraDataInfo:any[]=[];//存储Lora数据信息
    cardGroupDataInfo:any[]=[];//存储组数据信息
    cardRealList:any[]=[];//存储首页中间设备实时列表展示
    currentSelectAlarmInfo=0;//默认报警选中类型

    alarmDealDetail='';
    alarmDealPeople='';

    is_use_yushi_cameraCode=false;//是否使用宇视摄像机播放视频

    sumAlarmCount='';
    todaySumAlarmCount='';
    sumNotDealAlarmCount='';
    sumDealAlarmCount='';

    

    minGenerateTimeFilter: any = moment().add(0, 'days').set({
        hour: 8,
        minute: 0,
    });
    maxGenerateTimeFilter: any = moment().add(1, 'days').set({
        hour: 8,
        minute: 0,
    });
    workOrderEditList:any[]=[];

    constructor(
        injector: Injector,
        public router: Router,
        public activatedRoute:ActivatedRoute,
        public _zone: NgZone,
        private _calcService: CalculateService,
        private _olmapService: OlmapService,
        private _mapLocatonSignalrService: deviceViewSignalrService,
        private _organizationUnitService: OrganizationUnitServiceProxy,
        private _arrayToTreeConverterService: ArrayToTreeConverterService,
        private _lMapsServiceProxy: LMapsServiceProxy,
        private _monitorService: MonitorService,
        private _ipCamerasServiceProxy: IpCamerasServiceProxy,
        private _alarmInfoServiceProxy: LocAlarmsServiceProxy,
        private _appServices: appServices,
        private _servicesHomeService: ServicesHomeService,
        private cd: ChangeDetectorRef,
        private _outService: ServicesOutService,
        private _dataViewService: DataViewServiceProxy,
        private _aStarDataService:AStarDataServiceProxy,
        private _httpClient: HttpClient,
        private _ExpireDayService: ExpireDayServiceProxy,
        private _DeviceInHandInfoServiceProxy:DeviceInHandInfoServiceProxy,
        private _ZH_WifiInfoServiceProxy:ZH_WifiInfoServiceProxy,
        private _alarmHistoriesServiceProxy: AlarmHistoriesServiceProxy,
        private _ExamineAreaSettingServiceProxy:ExamineAreaSettingServiceProxy,
        private _deviceRealDataService:DeviceRealDataServiceProxy,
        private _deviceCardService:DeviceCardServiceProxy,
        private _deviceGroupService:DeviceGroupServiceProxy,
        private _deviceLoraService:DeviceLoraServiceProxy,
        private _WorkOrderOnlineEditServiceProxy:WorkOrderOnlineEditServiceProxy
    ) {        
        super(injector); 
    }
    layer: ImageLayer;
    currentLayer: GetLMapForViewDto;
    locationMaker: any; // 人员详细信息
    isMac: boolean;
    showBrounds: boolean; // 越界报警是否启动
    public my_model_px_switch = model_px_switch;
    // 用户登录基础信息
    baseInfo: string = window.localStorage.getItem('baseInfo');
    isInitDisplay = false; // 是否初始化了显示区域
    disService: DisplayService;
    aMarkerPrePoint: any[] = [];
    // showDisplayRegion: boolean =
    //     abp.setting.get('AppConfig:IsOpenAccordingRole') === 'true';
    dormatMarkers: any[] = [];
    show_light_close: boolean = window.localStorage.getItem('light') === '1';
    
   
    lightListStatic: any[] = [];
    light_list = [];
    showLightList: boolean;
    // 左侧在线人员列表
    realMarkerList: any[] = [];
    all_light_list: any[] = [];
    // 灯控定时器
    all_light_timer: any;
    // 加载load
    load_progress: any;
    loadTimer: any;
    options: {
        menus: [{
            name: string, // 菜单名称
            onClick: Function // 菜单点击回调
        }]
    };
   
    menusContext: any;
    selectMap = 0;  
    loadingPercent = 2;
    showLoading = false;
    aModelsTag = {
        0: 'qxsy',
        1: 'snmx',
        2: 'cpc',
        3: 'cpc13',
        4: 'nsc',
        5: 'sfcj',
        6: 'ymc',
        7: 'zxcj'
    };
    // 搜索灯具的防抖定时器
    searchTimer: any;
    // 严控标识符
    personControlStatus: boolean;
    current = 1;
    checkOptionsOne = [
        { label: '人员', value: '0', disabled: true, checked: true },
        { label: '访客', value: '1', disabled: true, checked: true },
        { label: '承包商', value: '2', disabled: true, checked: true },
        { label: '车辆', value: '3', disabled: true, checked: true }
    ];
    workTypeList: any[] = [];
    //报警列表
    alarmTypeInfoList:any[] = [];
    public aTile_list = model_tiles;
    model_listinfos: SelectItem[] = [];
    // 当前选择的模型
    currentSelectedModel = 'SW';
    lastSelectedModel='';
    //currentSelectedModel = 'SN_WY';
    isReloaded: boolean;
    // 在线标签集合
    onlineMarkers: any[] = [];
    onlineWifis: any[] = [];
    currentModelCode = '01';
    alarmOrigin: any[] = [];
    videoOrigin: any[] = [];
    showRtspSelect: boolean;
    aOverFlowPerson: any[] = [];
    displayElectronModel: boolean;
    displayVideoModel:boolean;//是否显示摄像头弹窗
    electronTemp: string;
    displayOriMarker: boolean;
    personWorkType = '报警总数: 0条';
    alarmSumTypeCount='报警总数: 0条';
    controlMarker: any;
    AllWifiInfo:any[] = [];
    //存储今日访客是否有轨迹
    HistoryMarkInfos:any[] = [];
    //摄像头名称
    shengxiangtouName="请选择";
    IsNotChange=false;
    shengxiangtouSwitch=true;
    // 摄像头区域原始区域集合（仅用于视频联动）
    allOriginMonitor: any[] = [];
   
    // 清除严控缓存
    clearYkStorage(): void {
        let currentItem = window.localStorage.getItem('yk');
        currentItem && window.localStorage.removeItem('yk');
    }
   
    
   
    
    updateDistance(randomDistance, tag1Text, tag2Text) {                 
          const tag1 = document.getElementById(tag1Text);
          const tag2 = document.getElementById(tag2Text);
          // 根据距离调整标签位置
          const containerWidth = 200; // 容器宽度
          const maxDistance = 30; // 最大距离
          const offsetPercentage = 1 - (randomDistance / maxDistance);

          const tag1Position = (containerWidth / 2) * offsetPercentage;
          const tag2Position = containerWidth - tag1Position;

          tag1.style.left = tag1Position + 'px';
          tag2.style.right = (containerWidth - tag2Position) + 'px';
    }

   
    // 初始化
    ngOnInit() { 
        //this.updateDistance(10,'tag1','tag2');    
        let thisComponent = this; 
        //初始化报警类别信息       
        this.getTreeDataFromServer();
        this.isMac = /macintosh|mac os x/i.test(navigator.userAgent);
        this.markerImageUrl = abp.setting.get('MapMarker:ImageUrl');
        // 判断电脑系统
        this.isMac = /macintosh|mac os x/i.test(navigator.userAgent);
        this.showBrounds = abp.setting.get('AppConfig:CrossIsOpen') === 'true';
        this.getCardData();
        this.getLoraData();
        this.getGroupData();  
        this.GetAlarmHisCount();
        setTimeout(() => {
            this.getCardRealData(); 
              this.getDeviceWorkOrders();  
        }, 1000);        
           
       
      
        this.getAlarmHistories();
        // let oriTimer = setInterval(() => {
        //     this.getTreeDataFromServer();           
        // }, 1000 * 20);  
       
        let oriTimer1 = setInterval(() => { 
            this.getCardData();
            this.getLoraData();
            this.getGroupData();         
            this.getCardRealData();  
              this.GetAlarmHisCount();   
               this.getAlarmHistories();  
               this.getDeviceWorkOrders();    
            // this.cardRealDataInfo.forEach(item=>{
            //     this.updateDistance(item.cardDistance/100.0,'tag1_'+item.cardIntervalNum,'tag2_'+item.cardIntervalNum);
            // })
        }, 1000 * 5);
        // 实时获取位置信息
        abp.event.on(
            'app.locationService.locationReceived',
            (message) => {                 
                console.log(message);
                 message.location = typeof message.location === 'string' ? JSON.parse(message.location) : message.location;
                let thisComponent = this;  
                let geo =
                    typeof message.location === 'string'
                        ? JSON.parse(message.location)
                        : message.location;
                let currentMapCode = 0; 
                let markerTreeNode = thisComponent._olmapService.findTreeNodeRecursiveDevice(
                        thisComponent.markerTreeData[0],
                        message.macAddr,
                        PTreeFindIdType.MacID
                    );              
                 //加载左侧人员列表
                let isDormat =false;
                const mark = new Feature({
                    type: 'icon',
                    geometry: new Point([0, 0]),
                });
                mark.setId(message.macAddr);
                mark.setStyle((feature) => {
                    return thisComponent.styleFunction(
                        feature,
                        '',
                        isDormat
                    );
                });
                thisComponent.features.push(mark);
                thisComponent.vectorSource.addFeature(mark);              
                // 在线排序
                mark.setProperties({
                    mapcode: 0,
                    markname: markerTreeNode.data.deviceCardDto.cardName,
                    originCoordinate: [0, 0],
                });
                if (markerTreeNode) {
                    //console.log(markerTreeNode);
                    let parentTree: any, tParentTree: any, fParentTree: any;
                    // 在线排序  
                    if(parseFloat(geo.Card1Voltage)>3.89){
                        geo.dianLiang=4; 
                    }else if(parseFloat(geo.Card1Voltage)>3.79){
                        geo.dianLiang=3; 
                    }else if(parseFloat(geo.Card1Voltage)>3.64){
                        geo.dianLiang=2; 
                    }else{
                        geo.dianLiang=1; 
                    }              
                    markerTreeNode.data['memberDianliang'] =
                        geo.dianLiang < 0 ? 1 : geo.dianLiang;
                    markerTreeNode.data['memberSleeping'] = null;
                    markerTreeNode.data['mapcode'] = currentMapCode;
                    thisComponent.newOriginalMarker=[];
                    let originalTree = thisComponent.expansionTreeData(
                        thisComponent.markerTreeData
                    );                  
                    originalTree = this.setTreeInfo(originalTree);
                    parentTree = originalTree.find(
                        (item) =>
                            item['id'] ===
                            markerTreeNode['data']['parentId']
                    );                  
                    let treeLabel = `${parentTree['displayName']}(${parentTree['onlineNum']}/${parentTree['totalNum']})`;                   
                    let markerParentTreeNode = thisComponent._olmapService.findTreeNodeByID(
                        thisComponent.markerTreeData[0],
                        markerTreeNode.data.parentId
                    );
                    markerParentTreeNode['label'] = treeLabel;
                    let tParentTreeNode = thisComponent._olmapService.findTreeNodeByID(
                        thisComponent.markerTreeData[0],
                        markerParentTreeNode.data.parentId
                    );
                    tParentTree = originalTree.find(
                        (item) =>
                            item['id'] ===
                            markerParentTreeNode['data']['parentId']
                    );
                    let tTreeLabel = `${tParentTree['displayName']}(${tParentTree['onlineNum']}/${tParentTree['totalNum']})`;
                    // // //console.log(tTreeLabel)
                    tParentTreeNode['label'] = tTreeLabel;
                    let fParentTreeNode = thisComponent._olmapService.findTreeNodeByID(
                        thisComponent.markerTreeData[0],
                        tParentTreeNode.data.parentId
                    );
                    if (fParentTreeNode) {
                        // //console.log(fParentTreeNode)
                        fParentTree = originalTree.find(
                            (item) =>
                                item['id'] ===
                                tParentTreeNode['data']['parentId']
                        );
                        // //console.log(fParentTree)
                        if (fParentTree) {
                            let fTreeLabel = `${fParentTree['displayName']}(${fParentTree['onlineNum']}/${fParentTree['totalNum']})`;
                            // //console.log(fTreeLabel)
                            fParentTreeNode['label'] = fTreeLabel;
                        }
                    }
                    markerParentTreeNode.children.sort(
                        thisComponent._olmapService.isOnline(
                            'memberDianliang'
                        )
                    );
                }
            }
        );
       // 实时获取位置信息
       abp.event.on(
        'app.locationService.locationXinLvReceived',
        (message) => { 
           
        }
    );
        // 离线
        abp.event.on(
            'abp.locationService.offlineMessageReceived',
            (message) => {
               let mac = message;
               let thisComponent=this;
                thisComponent.offlineMarkerLocation(mac.macAddr);
            }
        );
        // SOS报警触发
        abp.event.on('abp.alalrm.sos', (message) => {
                  
        });
        // 报警切换视频触发
        abp.event.on('abp.alalrm.monitor', (message) => {            
                      
        });
        // 报警历史信息
        abp.event.on('abp.alarm.info', (message) => {
            if (message) {
                if (
                    Object.prototype.toString.call(message) === '[object Array]'
                ) {      
                    //console.log(message);  
                    this.historyInfo=[];            
                    message.forEach((item) => {
                        const { alarmHistory } = item;                      
                        this.historyInfo.unshift(alarmHistory);
                        
                    });
                    this.historyInfo.sort((a, b) => {
                        const timeA = new Date(a.generateTime).getTime();
                        const timeB = new Date(b.generateTime).getTime();
                      
                        return timeB - timeA;
                      });  
                } else {                   
                    this.historyInfo.sort((a, b) => {
                        const timeA = new Date(a.generateTime).getTime();
                        const timeB = new Date(b.generateTime).getTime();
                      
                        return timeB - timeA;
                      });                                    
                    this.historyInfo.unshift(message);
                }
            }
        });
        // 统计信息
        abp.event.on('abp.locationService.statisticsMessage', (message) => {            
          
        });
          // 二道门数据
          abp.event.on('abp.locationService.FaceRecognitionMessage', (message) => {
         
        });
        // 监听是否更新组织机构，更新后更新缓存
        abp.event.on('abp.origin.update', (message) => {
            thisComponent.getTreeDataFromServer();            
        });
        // 开启声光报警关闭装置
        abp.event.on('abp.light.open', () => {
           
        });
        SignalRHelper.initSignalR(() => {
            thisComponent._mapLocatonSignalrService.init();
        });
        this.router.events.subscribe((event) => {
           
        });
    }   
   getDeviceWorkOrders() {           
           let self=this;
        
           this._WorkOrderOnlineEditServiceProxy
               .getAll(
                    self.minGenerateTimeFilter,
                   self.maxGenerateTimeFilter,               
                   '',
                  0,
                   1000
               )
               .subscribe((result) => {
                   console.log(result.items);
                    var worklist = [].concat(result.items).map((item, index) => {   
                        return item.workOrderInfoDtos;  
                    }); 
                    console.log(worklist);
                    var list=[];
                    worklist.forEach(info=>{
                        info.forEach(aaaa=>{
                            console.log(aaaa);
                            list.push(aaaa);
                        })
                    })
                      self.workOrderEditList=list;
               });
       }
   
    // 离线
    offlineMarkerLocation(mac: string, isDormat?: boolean) {
        let macAddr = mac;      
        let self = this;
        let markerTreeNode = self._olmapService.findTreeNodeRecursiveDevice(
            self.markerTreeData[0],
            macAddr,
            PTreeFindIdType.MacID
        );
            
        if (markerTreeNode) {
            // 设置电量离线
            markerTreeNode.data['memberDianliang'] = null;
            let parentTree: any, tParentTree: any, fParentTree: any;
            self.newOriginalMarker=[];
            let originalTree = self.expansionTreeData(self.markerTreeData);
            originalTree = self.setTreeInfo(originalTree);
            parentTree = originalTree.find(
                (item) => item['id'] === markerTreeNode['data']['parentId']
            );
            let treeLabel = `${parentTree['displayName']}(${parentTree['onlineNum']}/${parentTree['totalNum']})`;
            let markerParentTreeNode = self._olmapService.findTreeNodeByID(
                self.markerTreeData[0],
                markerTreeNode.data.parentId
            );
            markerParentTreeNode['label'] = treeLabel;
            let tParentTreeNode = self._olmapService.findTreeNodeByID(
                self.markerTreeData[0],
                markerParentTreeNode.data.parentId
            );
            tParentTree = originalTree.find(
                (item) =>
                    item['id'] === markerParentTreeNode['data']['parentId']
            );
            tParentTreeNode['label'] = `${tParentTree['displayName']}(${tParentTree['onlineNum']}/${tParentTree['totalNum']})`;
            let fParentTreeNode = self._olmapService.findTreeNodeByID(
                self.markerTreeData[0],
                tParentTreeNode.data.parentId
            );
            if (fParentTreeNode) {
                fParentTree = originalTree.find(
                    (item) =>
                        item['id'] === tParentTreeNode['data']['parentId']
                );
                if (fParentTree) {
                    fParentTreeNode['label'] = `${fParentTree['displayName']}(${fParentTree['onlineNum']}/${fParentTree['totalNum']})`;
                }
            }
            markerParentTreeNode.children.sort(
                self._olmapService.isOnline('memberDianliang')
            );
        }
       
    }
   
   
     //关闭报警处理
    onHidealarmDeal(): void { 
        this.alarminfoId = -1;           
        let canvas = document.getElementById("alarmDeal");
        canvas.classList.remove("large_dialog_alarmDeal");
        canvas.classList.add("normal_dialog_alarmDeal"); 
    }
    //开启报警处理
    onShowalarmDeal(aid: number): void { 
        console.log(aid); 
        this.alarminfoId = aid;    
        let canvas = document.getElementById("alarmDeal");
        canvas.classList.remove("normal_dialog_alarmDeal");
        canvas.classList.add("large_dialog_alarmDeal"); 
    }
   
    // 过滤默认的日期显示格式
    formatDateTime(date: string) {
        let reg = RegExp(/1970|1969/);
        if (reg.exec(date)) {
            return '--';
        }
        return date;
    }
   
    
    
   
    
   
   
   
    /**
     * TODO 判断当前登录的是否为超级管理员
     */
    isSuperUser() {
        let baseInfo = JSON.parse(this.baseInfo);
        let username = baseInfo['loginUserName'] ? baseInfo['loginUserName'] : baseInfo['userName'];
        // //console.log(this.superUser, username);
        return this.superUser.includes(username);
    }
    ngAfterViewChecked () {
        // //console.log('ngAfterViewChecked');
    }
    ngAfterContentChecked () {
        // //console.log('ngAfterContentChecked');
    }
    ngDoCheck () {
        // //console.log('ngDoCheck');
    }
    ngOnChanges () {
        // //console.log('ngOnChanges');
    }
    
    
    ngAfterViewInit() {    
          
              
    }
   
    // 右键详细信息
    showMarkerModel(marker: any) {         
        const { locationMaker } = marker;
        this.locationMaker = _.cloneDeep(locationMaker);
        this.locationMaker.sex = locationMaker.sex === 0 ? '男' : '女';
        this.locationMaker.imgUrl = locationMaker.imgUrl
            ? AppConsts.remoteServiceBaseUrl + locationMaker.imgUrl
            : '/assets/images/head.png';
        this.locationMaker.jiaoDiTime = this.formatDateTime(
            locationMaker.jiaoDiTime
                ? moment(locationMaker.jiaoDiTime).format('YYYY-MM-DD HH:mm')
                : '--'
        );
        this.locationMaker.eduTime = this.formatDateTime(
            locationMaker.eduTime
                ? moment(locationMaker.eduTime).format('YYYY-MM-DD HH:mm')
                : '--'
        );
        this.locationMaker.original = marker.original;
        this.displayModel = true;
        this.markerTemp = { head: '标签详细信息', value: '' };
    }
    // 前往轨迹查询
    toLocHistory(marker: any) {
        const { data } = marker;
        let macAddress = data['locationMaker']['identifyID'];
        this.router.navigate(['/app/main/loc/history'], {
            queryParams: {
                mac: macAddress,
            },
        });
    }
    // 判断返回的坐标点是否合法【已录入】
    judgMarkerExitOriginal(macAddr: string) {
        return this.aOriginalMarker.find((item) => item.mac === macAddr);
    }
    
   
   
    showHistoryTrace(data:any){
        console.log(data);
        let thisComponent=this;
        console.log(data.identityCardId);
        console.log(data.personName);
        console.log(data.bindTime);       
        this._dataViewService.getCustomerHistoryInfo(data.identityCardId,data.personName,data.bindTime)
        .subscribe((res: HistoryMarkInfo) => {
           console.log(res);
           if(res.mac==undefined){
            alert('暂无轨迹');
           }else{
            console.log(res.startTime);
            console.log(res.endTime);
            thisComponent.router.navigate(['/app/main/loc/history'], {
                queryParams: {
                    mac: res.mac,
                    markName:res.markName,
                    startTime:res.startTime,
                    endTime:res.endTime,
                    identityCardId:data.identityCardId,
                    personName:data.personName,
                    bindTime:data.bindTime
                },
            });
           }           
        });  
    }
   
   
    
   
   
   
    
    
    ngOnDestroy() {
        if (this.timer || this.alarmRegionTimer || this.locationTime || this.all_light_timer) {
            clearInterval(this.timer);
            clearInterval(this.alarmRegionTimer);
            clearInterval(this.locationTime);
            clearInterval(this.all_light_timer);
        }
        this.cd.detach();
        // this.THREE_APP3D.clear();
        // this.THREE_APP3D = undefined;
        // this.showLoading = false;
        // this.realMarkerList.forEach(item => {
        //     // //console.log(item);
        //     // let identifyID = item['locationMaker']['identifyID'];
        //     // this.THREE_APP.offLine({id: identifyID});
        // });
        // 断开ws连接
       // this.closeWsavcClient();
        this.historyInfo = [];
        //this.aMarkerPrePoint = [];
        //this.isInitDisplay = false;
        this._mapLocatonSignalrService.disconnect();       
    }
   
   

    findMarkerParent(macAddr: string) {
        let currentMarker = this.aOriginalMarker.find(
            (item) => item.mac === macAddr
        );
        let markerParent: Object;
        if (currentMarker) {            
            for (let i = 0; i < this.parentsOriginal.length; i++) {
                let parent = this.parentsOriginal[i];
                if (parent['id'] === currentMarker['parentId']) {
                    markerParent = parent;
                    break;
                }
            }
        }
        return markerParent;
    }
    findMarkerInfo(macAddr: string) {
        let self=this; 
        let markerParent: Object;
        self.newworkersList.forEach(sss=>{                            
            if(macAddr===sss.mac)
            {                                    
                markerParent=sss;
            }
        })       
        //console.log(markerParent);
        return markerParent;
    }  
    GetAlarmHisCount(){
        
         let self = this;  
        self._alarmHistoriesServiceProxy.getTodayDeviceStaticDataList().subscribe(result => {
             //console.log(result);
                   result.forEach(item=>{
                   // console.log(item);
                    if(item.name=='报警总量'){
                        self.sumAlarmCount=item.value;
                    }
                     if(item.name=='当天报警量'){
                        self.todaySumAlarmCount=item.value;
                    }
                     if(item.name=='未处理报警量'){
                        self.sumNotDealAlarmCount=item.value;
                    }
                     if(item.name=='已处理报警量'){
                        self.sumDealAlarmCount=item.value;
                    }
                   })
        });
    }
    getCardData() { 
        let self = this;  
        self._deviceCardService.getAll(
            '',           
            '',
           0,           
            100000           
        ).subscribe(result => {
           //  console.log(result);
             self.cardDataInfo = [].concat(result.items).map((item, index) => {   
                return item;  
            });           
        });
    }
    getLoraData() { 
        let self = this;  
        self._deviceLoraService.getAll( 
            '',
           0,           
            100000           
        ).subscribe(result => {
           //  console.log(result);
             self.cardLoraDataInfo = [].concat(result.items).map((item, index) => {   
                return item;  
            });           
        });
    }
    getGroupData() { 
        let self = this;  
        self._deviceGroupService.getAll(           
            '',
           0,           
            100000           
        ).subscribe(result => {
            // console.log(result);
             self.cardGroupDataInfo = [].concat(result.items).map((item, index) => {   
                return item;  
            });           
        });
    }
    getCardRealData() { 
        let self = this;  
        self._deviceRealDataService.getAllList(
            '',
            2,
            '',
           0,           
            100000           
        ).subscribe(result => {
           //  console.log(result);
             self.cardRealDataInfo = [].concat(result.items).map((item, index) => {               
                var card1=self.cardDataInfo.find(item1 => item1.deviceCardDto.cardSN === item.cardSN1);               
                item.cardSN1=card1.deviceCardDto.cardName+"("+item.cardSN1+")";
                var card2=self.cardDataInfo.find(item1 => item1.deviceCardDto.cardSN === item.cardSN2);
                item.cardSN2=card2.deviceCardDto.cardName+"("+item.cardSN2+")";
                if(self.cardGroupDataInfo.find(item1 => item1.cardId1 === card1.deviceCardDto.id)){
                    item.cardIntervalNum=self.cardGroupDataInfo.find(item1 => item1.cardId1 === card1.deviceCardDto.id).groupName;
                }else{
                      item.cardIntervalNum=self.cardGroupDataInfo.find(item1 => item1.cardId2 === card1.deviceCardDto.id).groupName;
                }
                
                
                return item;  
            });  

        });
       
       
    }
    getDataByCardSN(cardSN) {
        let self = this;  
        return self.cardDataInfo.find(item => item.cardSN === cardSN) || null;
      }
    private getTreeDataFromServer(): void {      
        let self = this;        
        self.parentsOriginal=[];
        self.parentOrgChen=[];
        self.personTagInfo=[];
        self.personXinLvInfo=[];
        this.organizationList=[];
        this.newworkersList=[];
        let workersList=[];
        let objArr=[];
        this._organizationUnitService
            .getOrganizationUnitsWithGroups()
            .subscribe(
                (result: ListResultDtoOfDeviceGroupOrganizationUnitViewDto) => {
                    if (result) {
                        console.log(result);
                        result.items.forEach((item) => {
                            if (item.id === 0) {
                                // 收集mac地址，用于判断返回标签的合法性
                                self.aOriginalMarker.push({
                                    mac:                                        
                                        item['deviceCardDto']['cardSN'],
                                    parentId: item['parentId'],
                                });
                            }
                            if (!item.isMarker) {                                
                                self.parentsOriginal.push(item);                               
                               let aaa= JSON.parse(JSON.stringify(item));
                                self.parentOrgChen.push({
                                    id:aaa.id,
                                    name:aaa.displayName,
                                    parentId:aaa.parentId
                                }); 
                                //组织机构初始化
                                self.organizationList.push({organizeId:item.id.toString(),organizeName:item.displayName,pid:item.parentId,level:item.code.split('.').length});                 
                            }
                            else
                            {   
                                workersList.push({name:item.deviceCardDto.cardName,mac:item.deviceCardDto.cardSN,organizeName:item.parentId,organizeId:item.parentId,colorSetting:'',shapeSetting:''});
                                                                                     
                                let obj={name:item.deviceCardDto.cardName,                                 
                                    id:item.deviceCardDto.cardSN,                                   
                                    department:item.parentId
                                };
                                let aaa= JSON.parse(JSON.stringify(item));
                                let obj1={name:item.deviceCardDto.cardName,                                 
                                    id:item.deviceCardDto.cardSN,                                   
                                    department:item.parentId
                                };
                                    objArr.push(obj); 
                                    objArr.push(obj1);                     
                                self.personTagInfo.push({
                                    id:item.deviceCardDto.cardSN,
                                    name:item.deviceCardDto.cardName,
                                    color:"red"
                                });
                                self.personTagInfo.push({
                                    id:'mac'+item.deviceCardDto.cardSN,
                                    name:item.deviceCardDto.cardName,
                                    color:"red"
                                });                               
                            }
                        });   
                        console.log(result.items);                   
                        let data = this.setTreeInfo(result.items);                    
                        self.markerTreeData = self._arrayToTreeConverterService.createTree(
                            data,
                            'parentId',
                            'id',
                            null,
                            'children',
                            [
                                {
                                    target: 'label',
                                    targetFunction(item) {
                                        if (item.isMarker) {
                                            return item.displayName;
                                        } else {
                                            return (
                                                item.displayName +
                                                `(${item.onlineNum || 0}/${
                                                    item.totalNum || 0
                                                })`
                                            );
                                        }
                                    },
                                },
                                {
                                    target: 'expandedIcon',
                                    value: 'fa fa-folder-open m--font-warning',
                                },
                                {
                                    target: 'collapsedIcon',
                                    value: 'fa fa-folder m--font-warning',
                                },
                                {
                                    target: 'leaf',
                                    targetFunction(item) {
                                        return item.isMarker;
                                    },
                                },
                                {
                                    target: 'data',
                                    targetFunction(item) {
                                        return item;
                                    },
                                },
                                {
                                    target: 'selectable',
                                    value: true,
                                },
                                {
                                    target: 'icon',
                                    targetFunction(item) {
                                        if (item.isMarker) {
                                            return 'fa fa-user m--font-warning';
                                        } else {
                                            return 'fa fa-users m--font-warning';  
                                        }
                                    },
                                },
                                {
                                    target: 'roleCount',
                                    targetFunction(item) {
                                        return item.roleCount;
                                    },
                                },
                            ]
                        );                      
                        if (
                            self.markerTreeData &&
                            self.markerTreeData.length > 0
                        ) {
                            this.markerTreeData[0].expanded = true;
                        }                        
                        this.origainalLoading = false;  
                    }
                }
            );
           
    }
    // 统计在线人数/总人数
    setTreeInfo(data: any) {
        // console.log('111111111111111111111111111111111');
       // console.log(data);
        let parentNodeId = 0; // 最高的父级
        for (let i = 0; i < data.length; i++) {
            let dItem = data[i];
            dItem.totalNum = 0;
            dItem.onlineNum = 0;
            // 人员
            if (dItem.isMarker) {
                let thParent = data.find((item) => item.id === dItem.parentId);
                let seParent = data.find(
                    (item) => item.id === thParent.parentId
                );
                dItem.original =
                    data[0].displayName +
                    '-' +
                    seParent.displayName +
                    '-' +
                    thParent.displayName;
                continue;
            }
            // 一级
            if (!dItem.parentId) {
                parentNodeId = dItem.id;
                dItem.totalNum = data.filter((item) => item.isMarker).length;
                dItem.onlineNum = data.filter(
                    (item) => item.memberDianliang && item.isMarker
                ).length;
                continue;
            }
            if (dItem.parentId && !dItem.isMarker) {
                // 二级、三级菜单
                if (dItem.parentId === parentNodeId) {
                    let children = data.filter(
                        (item) => item.parentId === dItem.id
                    );
                    if (children.length > 0) {
                        for (let k = 0; k < children.length; k++) {
                            let cItem = children[k];
                            if (cItem.isMarker) {
                                dItem.totalNum = children.length;
                                dItem.onlineNum = children.filter(
                                    (item) =>
                                        item.memberDianliang &&
                                        item.parentId === dItem.id
                                ).length;
                            } else {
                                dItem.totalNum += data.filter(
                                    (item) => item.parentId === cItem.id
                                ).length;
                                dItem.onlineNum += data.filter(
                                    (item) =>
                                        item.memberDianliang &&
                                        item.parentId === cItem.id
                                ).length;
                            }
                        }
                    }
                } else {
                    dItem.totalNum = data.filter(
                        (item) => item.parentId === dItem.id
                    ).length;
                    dItem.onlineNum = data.filter(
                        (item) =>
                            item.memberDianliang && item.parentId === dItem.id
                    ).length;
                }
            }
        }
        return data;
    }
    expansionTreeData(data: any): TreeNode[] {
       
        for (let i = 0; i < data.length; i++) {
            let item = data[i];
            this.newOriginalMarker.push(item['data']);
            if (item['children'].length > 0) {
                this.expansionTreeData(item['children']);
            }
        }
        return this.newOriginalMarker;
    }
  // 设置电量样式
  setPowerStyle(power: any, ): string {
    let class_name = 'fa fa-battery-';
    switch (power) {
        case 1:
            class_name += 'quarter';
            break;
        case 2:
            class_name += 'half';
            break;
        case 3:
            class_name += 'three-quarters';
            break;
        case 4:
            class_name += 'full';
            break;
        default:
            break;
    }
    return class_name;
}
    // 通过mapcode获取地图信息
    getMapByCode(code: number) {
        let layerTreeData = this.layerTreeData[0];
        if (code === 1) {
            return { node: layerTreeData };
        } else {
            let map = layerTreeData.children.find(
                (item) => item.data.lMap.code === code
            );
            return { node: map };
        }
    }
    changeShowMenu(label: string, val: boolean) {
        this[label] = !val;
        if (label === 'showRightBox') {
            let full = document.getElementsByClassName('ol-full-screen');
            // //console.dir(full);
            full[0]['style']['right'] = !val ? '25em' : '0.5em';
        }
    }
    getDepartmentLabel(pid: number): null | any {
        let department = this.getDepartment(pid);
        return department ? department['displayName'] : '--';
    }

  

  

  
   
   
   
    hideMenu(contextMenu) {
        if (!contextMenu) { return; }
        const menus = contextMenu.getInstance();
        menus.classList.add('hidden');
    }
    onHideMarker() {
        this.displayModel = false;
    }   
    closePop() {
        document.getElementById('tooltip-view').style.display = 'none';
    }
    //下方地图点击事件
    ngModelMapSelect(event) {
        this.closePop();
        if (this.personControlStatus) {
            this.pMessage.add({ severity: 'warn', summary: '提示！', detail: '严控中，禁止操作！' });           
            return;
        }
        else {
            if (this.Is3DDisplay == true) {
                let o = { "map": event };
                console.log(event);
                this.THREE_APP3D.switchScene(o);

                this.currentSelectedModel = event;
                this.currentSelectedModelName = this.aTile_list.find(item => item.id == event).label;
            }
            else {
                let o = { "map": event };
                //console.log(o);
                this.THREE_APP.ChangeSceneto(o);
                this.currentSelectedModel = event;
                this.currentSelectedModelName = this.aTile_list.find(item => item.id == event).label;
            }
        }
    }
    //下方地图点击事件
    ngModelModelDropDownListSelect(event) {
        console.log(event);
        this.closePop();
        if (this.personControlStatus) {
            this.pMessage.add({ severity: 'warn', summary: '提示！', detail: '严控中，禁止操作！' });           
            return;
        }
        else {
            if (this.Is3DDisplay == true) {
                let o = { "map": event.value.value.id};
                console.log(event.value.value.id);
                this.THREE_APP3D.switchScene(o);             
                this.currentSelectedModel = event.value.value.id;
                this.currentSelectedModelName = this.aTile_list.find(item => item.id == event.value.value.id).label;
                console.log( this.currentSelectedModel);
                console.log( this.currentSelectedModelName);
            }
            else {
                let o = { "map": event.value.value.id };
                //console.log(o);
                this.THREE_APP.ChangeSceneto(o);
                this.currentSelectedModel = event.value.value.id;
                this.currentSelectedModelName = this.aTile_list.find(item => item.id == event.value.value.id).label;
            }
        }
    }
    toAlarm(item: any) {
        // //console.log(item);
        const { type } = item;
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

    onInputSearch(event: any) {
        const { target } = event;
        let value = target.value;
        clearTimeout(this.searchTimer);
        if (!value) {
            this.showLightList = false;
            this.light_list = [];
            return;
        }
        // tslint:disable-next-line:no-unused-expression
        this.searchTimer && clearTimeout(this.searchTimer);
        // this.searchTimer = setTimeout(function() {
        // }, 1000);
    }

   
   
  
// 操作菜单收缩
toOpen(label: string) {
    console.log(label);
    if (!label) {
        return;
    }
    this[label] = !this[label];
}
   
  
    
    
    
  
   
    // 展开
    onNodeExpand(e: any) {
        const { node } = e;
        //console.log(node);         
        let currentLabel = node['data']['displayName'];
        let isExit = this.treeTrackNode.find((item) => item === currentLabel);
        // tslint:disable-next-line:no-unused-expression
        !isExit && this.treeTrackNode.push(currentLabel);
        // this.searchTreeTrack(this.markerTreeData[0]['children'], currentLabel, true);
    }
    // 收缩
    onNodeCollapse(e: any) {
        const { node } = e;
        let currentLabel = node['data']['displayName'];
        //console.log(currentLabel);
        for (let i = 0; i < this.treeTrackNode.length; i++) {
            let item = this.treeTrackNode[i];
            if (item === currentLabel) {
                // this.searchTreeTrack(this.markerTreeData[0]['children'], currentLabel, false);
                this.treeTrackNode.splice(i, 1);
                break;
            }
        }
    }
    onInputChange(value: string) {
        //console.log('Input changed:', value);
        // 在这里处理输入框内容改变事件的逻辑，比如更新过滤条件
        // 可以在这里调用过滤方法，或者更新过滤条件并重新渲染树
      }
    //数据过滤时的回调 
    onFilter() {
        const inputElement = document.querySelector('input');
        const inputValue = inputElement.value;
        //console.log(inputValue);
        if(inputValue!=''){          
            this.newworkersList.forEach(element1 => {  
                if(element1.name==inputValue){
                    //console.log(inputValue);
                    let markerTreeNode = this._olmapService.findTreeNodeRecursive(
                        this.markerTreeData[0],
                        element1.mac,
                        PTreeFindIdType.MacID
                    );
                    if(markerTreeNode.data.memberDianliang){
                        //console.log(markerTreeNode);
                       // this.setControl(markerTreeNode['data']);
                    }                  
                }  
            });
        }
    }


    // 生成电量循环数组
    setPowerArray(length) {
        return length ? new Array(length) : [];
    }
    showYanKong(node: any) {
        // //console.log(node)
        const { data } = node;
        if (this.yankongMember && 'markerId' in this.yankongMember) {
            // //console.log(this.yankongMember)
            return this.yankongMember['markerId'] === data.markerId;
        } else {
            return false;
        }
    }
     // 设置定位标签样式
     styleFunction(feature: any, markerIconUrl: string, isDormat?: boolean) {
        let self = this;
        let markName = feature.getProperties()['markname'];
        // let svg = '<svg t="1620383907226" class="icon" viewBox="0 0 1024 1024" version="1.1" xmlns="http://www.w3.org/2000/svg" p-id="25928" width="64" height="64"><path d="M605.04 706.62l32.35-321.08 152.56-0.16 67.09 100.58 67.43 67.41-0.31 153.25z" fill="#E6E9ED" p-id="25929"></path><path d="M849.46 474.59l-59.51-89.21-152.56 0.16-8.97 89.05z" fill="#4FC2E9" p-id="25930"></path><path d="M870.9 474.59l-71.41-107.07-178.24 0.18-35.93 356.77h356.64l0.37-178.47-71.43-71.41z m35.43 214.19H624.78l28.76-285.42 126.86-0.13 60.82 91.17 1.96 2.93 2.48 2.51 60.95 60.9-0.28 128.04z" fill="#E6E9ED" p-id="25931"></path><path d="M621.02 224.72H121.28c-19.71 0-35.72 15.99-35.72 35.7v428.36c0 19.72 15.98 35.69 35.69 35.69h499.77c19.72 0 35.69-15.98 35.69-35.69V260.42c0-19.71-15.98-35.7-35.69-35.7z" fill="#CCD1D9" p-id="25932"></path><path d="M781.66 707.38m-89.24 0a89.24 89.24 0 1 0 178.48 0 89.24 89.24 0 1 0-178.48 0Z" fill="#434A54" p-id="25933"></path><path d="M246.23 707.38m-89.24 0a89.24 89.24 0 1 0 178.48 0 89.24 89.24 0 1 0-178.48 0Z" fill="#434A54" p-id="25934"></path><path d="M763.83 707.38c0 9.86 7.98 17.83 17.83 17.83 9.86 0 17.86-7.98 17.86-17.83 0-9.86-8-17.86-17.86-17.86-9.85 0-17.83 8-17.83 17.86zM228.37 707.38c0 9.86 8 17.83 17.86 17.83s17.83-7.98 17.83-17.83c0-9.86-7.98-17.86-17.83-17.86-9.86 0-17.86 8-17.86 17.86z" fill="#F5F7FA" p-id="25935"></path><path d="M156.99 546c-9.89 0-17.86 7.98-17.86 17.83v35.71c0 9.86 7.97 17.83 17.86 17.83 9.86 0 17.83-7.98 17.83-17.83v-35.71c0-9.86-7.97-17.83-17.83-17.83zM228.37 546c-9.86 0-17.86 7.98-17.86 17.83v35.71c0 9.86 8 17.83 17.86 17.83s17.86-7.98 17.86-17.83v-35.71c0-9.86-8-17.83-17.86-17.83zM299.75 546c-9.83 0-17.83 7.98-17.83 17.83v35.71c0 9.86 8 17.83 17.83 17.83 9.88 0 17.86-7.98 17.86-17.83v-35.71c0-9.86-7.98-17.83-17.86-17.83zM371.16 546c-9.86 0-17.86 7.98-17.86 17.83v35.71c0 9.86 8 17.83 17.86 17.83s17.86-7.98 17.86-17.83v-35.71c0-9.86-8-17.83-17.86-17.83zM442.57 546c-9.89 0-17.86 7.98-17.86 17.83v35.71c0 9.86 7.97 17.83 17.86 17.83 9.86 0 17.83-7.98 17.83-17.83v-35.71c0-9.86-7.98-17.83-17.83-17.83zM513.95 546c-9.86 0-17.86 7.98-17.86 17.83v35.71c0 9.86 8 17.83 17.86 17.83s17.86-7.98 17.86-17.83v-35.71c-0.01-9.86-8.01-17.83-17.86-17.83zM585.33 546c-9.83 0-17.83 7.98-17.83 17.83v35.71c0 9.86 8 17.83 17.83 17.83 9.88 0 17.86-7.98 17.86-17.83v-35.71c-0.01-9.86-7.98-17.83-17.86-17.83z" fill="#656D78" p-id="25936"></path><path d="M692.19 403.21h35.69v71.38h-35.69z" fill="#3BAFDA" p-id="25937"></path><path d="M621.02 224.72H121.28c-19.71 0-35.72 15.99-35.72 35.7v321.26h571.15V260.42c0-19.71-15.98-35.7-35.69-35.7z" fill="#5D9CEC" p-id="25938"></path></svg>';
        if (this.selectedVlabelShows[1] || isDormat) {
            return new Style({
                image: new Icon({
                    anchor: [10, 20],
                    anchorXUnits: IconAnchorUnits.PIXELS,
                    anchorYUnits: IconAnchorUnits.PIXELS,
                    //图标缩放比例
                    scale: 0.75,
                    //透明度
                    opacity: 1,
                    //图标的url
                    src: markerIconUrl
                    // src: 'data:image/svg+xml;utf8,' + escape(svg)
                }),
                text: new olText({
                    textAlign: 'center',
                    //文本基线
                    textBaseline: 'middle',
                    //字体样式
                    font: 'normal 14px',
                    //文本内容
                    text: isDormat ? `${markName}(休眠)` : markName,
                    offsetY: -15,
                    //填充样式
                    fill: new Fill({
                        color: self.markerImageColor,
                    }),
                }),
            });
        } else {
            return new Style({
                image: new Icon({
                    anchor: [10, 20],
                    anchorXUnits: IconAnchorUnits.PIXELS,
                    anchorYUnits: IconAnchorUnits.PIXELS,
                    offset: [0, 0],
                    //图标缩放比例
                    scale: 0.75,
                    //透明度
                    opacity: 1,
                    //图标的url
                    src: markerIconUrl,
                }),
            });
        }
    }
    handleClickProhress(item: any, show: boolean) {
        if (item.show !== show) {
            item.show = show;
        }
    }
    // 获取报警信息
  getAlarmHistories() {
    const _this = this;
    // this.alarmHistoryInfo=[];
    let startTimeFilter: moment.Moment= moment(moment().format('yyyy-MM-DD'));
    let endTimeFilter: moment.Moment= moment().add(1, 'days');  
    this._alarmHistoriesServiceProxy.getAll(
      '',
      endTimeFilter,
      startTimeFilter,      
      -1,
      false,
      true,
      '',
      0,
      999
    ).subscribe(result => {
       console.log(result);    
      if(this.alarmHistoryInfo.length==result.items.length){
        result.items.forEach((it, index)=>{
            if(this.alarmHistoryInfo[index]==result.items[index]){}
            else{
                this.alarmHistoryInfo[index]=result.items[index];
            }
        })
      }else{
        _this.alarmHistoryInfo = [].concat(result.items).map((item, index) => {       
            item.show = false;
            item.labelCount='100';                  
            return item;  
        });
      }  
      
        _this.alarmHistoryInfo_filter=_this.alarmHistoryInfo;      
    });
  }
  onSaveAlarmDeal(){
    if(this.alarmDealDetail==''||this.alarmDealPeople==''||this.alarminfoId==-1){      
        this.pMessage.add({ severity: 'warn', summary: '提示！', detail: '数据不能为空！！！！' });  
        return;
    }
    let editParams: UpdateAlarmContentByNoUserDto = new UpdateAlarmContentByNoUserDto();
    editParams.alarmContent=this.alarmDealDetail;
    editParams.alarmDealUser=this.alarmDealPeople;
    editParams.id=this.alarminfoId;
    this._alarmHistoriesServiceProxy
            .editlarmContentNoUer(editParams)
            .subscribe(() => {
                this.getAlarmHistories();
                this.pMessage.add({
                    severity: 'success',
                    key: 'tc',
                    summary: '处理成功',
                });  
               // this.onHidealarmDeal();              
            });
  }
  
 
   

   
   

    
}
