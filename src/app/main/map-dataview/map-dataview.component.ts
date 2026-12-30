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
    AlarmHistoriesServiceProxy
} from '@shared/service-proxies/service-proxies';
import { MonitorService } from '@shared/monitor/montior';
import { ServicesHomeService } from '@shared/service-home/service-home';
import { Observable,interval,InteropObservable,TimeInterval} from 'rxjs';
import { ArrayToTreeConverterService } from '@shared/utils/array-to-tree-converter.service';
import { MapViewSignalrService } from './maplocation.services';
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
import { ElecModelInfoComponent } from './elec-model/elec-model-info.component';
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
    selector: 'app-map-dataview',
    templateUrl: './map-dataview.component.html',
    styleUrls: ['./map-dataview.component.scss','./ol.scss','mainCore.scss'],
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
        
    `]
})


export class MapDataViewComponent
    extends AppComponentBase
    implements OnInit, AfterViewInit, OnDestroy, AfterViewChecked, AfterContentChecked, DoCheck, OnChanges {
    @ViewChild('mapDiv', { static: false })
    mapDivView: ElementRef;
    @ViewChild('footMapList', { static: false })
    footMapList: ElementRef;
    @ViewChild('appElecModel', {static: false})
    appElecModel: ElecModelInfoComponent;
    // @ViewChild('videoCanvas', { static: true }) videoCanvas: ElementRef<HTMLCanvasElement>;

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
    currentSelcetlinkInfo:any;
    displayAreaFeatures: Feature[] = []; // 显示角色区域
    public map: Map;
    // 判断是否加载数据，不在首页不加载
    isLoadData: boolean = this.router.url.includes('dataview');
    // 仪表盘
    public gaugeChartOptions = GaugeChartOptions;
    public gChartsIntance: any;
    //近30天人数变化折线图
    public lineChartOptions = LineChartOptions;
    public lChartsInstance: any;  
    public lAlarmChartOptions = LineChartOptions;
    public lAlarmChartsInstance: any;
    // 巡检管理环状图
    public AtChartOption = AtChartOption;
    public aChartsInstance: any;
    // 当日报警统计
    public AlarmChartOption = AlarmChartOption;
    public alarmChartsInstance: any;
    //人员类别
    public aWorkType=workTypeListInfo;
    //报警类别
    public alarmTpyeList=workTypeListInfo;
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
   // extent: Extent = [0, 0, 2400, 1578];
    //extent: Extent = [0, 0, 2400, 1800];
     extent: Extent = [0, 0, 5000, 3000];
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
    currentSelectAlarmInfo=0;//默认报警选中类型

    alarmDealDetail='';
    alarmDealPeople='';

    is_use_yushi_cameraCode=false;//是否使用宇视摄像机播放视频
     is_use_HK_cameraCode=false;//是否使用海康摄像机播放视频
     //海康摄像机服务地址
    HKcameraService='http://137.41.61.183:8889/cn/demo-iframe.html';

    constructor(
        injector: Injector,
        public router: Router,
        public activatedRoute:ActivatedRoute,
        public _zone: NgZone,
        private _calcService: CalculateService,
        private _olmapService: OlmapService,
        private _mapLocatonSignalrService: MapViewSignalrService,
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
        private _ExamineAreaSettingServiceProxy:ExamineAreaSettingServiceProxy        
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
    
    // 休眠标签定时器
    modelOperates = [{
        id: 1,
        icon: 'chevron-left',
        checked: false,
        title: '返回上一级'
    }, 
    {
        id: 2,
        icon: 'refresh',
        checked: false,
        title: '复位'
    },
    {
        id: 3,
        icon: 'plus',
        checked: false,
        title: '场景旋转'
    }, {
        id: 4,
        icon: 'print', 
        checked: false,
        title: '电子围栏'
    }, {
        id: 5,
        icon: 'video',
        checked: false,
        title: '摄像头区域'
    }, {
        id: 6,
        icon: 'mobile',
        checked: false,
        title: '需充电人员'
    }, {
        id: 7,
        icon: 'tags',
        checked: false,
        title: '人员标签'
    },  
    {
        id: 8,
        icon: 'map-marker',
        checked: false,
        title: '离线人员位置显示',
        show:false
    },
    {
        id: 9,
        icon: 'alarmInfo',
        checked: false,
        title: '自动跟踪',
        show:false
    },
    // {
    //     id: 10,
    //     icon: 'zoomMax',
    //     checked: false,
    //     title: '全屏',
    //     show:false
    // },
    // {
    //     id: 12,
    //     icon: 'map-marker',
    //     checked: false,
    //     title: '透明度10%',
    //     show:false
    // },
    // {
    //     id: 13,
    //     icon: 'map-marker',
    //     checked: false,
    //     title: '透明度0%',
    //     show:false
    // },
    // {
    //     id: 14,
    //     icon: 'map-marker',
    //     checked: false,
    //     title: '透明度50%',
    //     show:false
    // }
    ];
    // contronlTool1 = {
    //     id: 10,
    //     icon: 'uploadAlarm',
    //     checked: false,
    //     title: '下行报警'
    // };
     contronlTool1 = {
        id: 10,
        icon: 'zoomMax',
        checked: false,
        title: '张江法庭'
    };
    contronlTool = {
        id: 11,
        icon: 'times',
        checked: true,
        title: '取消严控'
    };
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
    videoAreaLayerSource = new VectorSource({
        features: this.videoAreaFeatures,
        attributions: 'videoAreaSource',
    });
    displayAreaLayerSource = new VectorSource({
        features: this.displayAreaFeatures,
    });
    displayAreaMapLayer = new VectorLayer({
        source: this.displayAreaLayerSource,
    });
    styleChildenMap = new Style({
        fill: new Fill({
            color: 'rgba(255,255,255,0.0)',
        }),
        stroke: new Stroke({
            color: 'rgba(255, 0, 0, 1)',
            width: 1,
        }),
    });
    styleChildenMapTransprant = new Style({
        fill: new Fill({
            color: 'rgba(255,255,255,0.0)',
        }),
        stroke: new Stroke({
            color: 'rgba(255, 0, 0, 0)',
            width: 0,
        }),
    });
    childrenMapFeatures: Feature[] = [];
    childrenLayerSource = new VectorSource({
        features: this.childrenMapFeatures,
        attributions: 'childenLayer',
    });
    childrenMapLayer = new VectorLayer({
        source: this.childrenLayerSource,
    });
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
    model_linklistinfos: any[] = [];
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
    //存储全局历史回放视频路径
    g_src='';
    g_src1='';
    /**
     * TODO 根据坐标点切换视频（摄像头区域）
     * @param coordinate [x, y, floor]
     * @desc 先判断当前坐标是否与所有摄像头区域冲重叠，重叠点话在判断楼层是否一致
     */
     switchMonitorByCoordinate(coordinate: any[],newvideoAreaGeoList: any[]) {       
        this.allOriginMonitor=this.videoAreaGeoList;
        //////console.log(this.allOriginMonitor);
        //////console.log(coordinate);
        let feature = this.isInVideoArea(newvideoAreaGeoList.filter(item => item.isOpenCamera), coordinate);      
        if(feature){           
            if(feature['cameraCode']){   
                if(this.shengxiangtouName==feature['name'])    
                {
                    //console.log('相同摄像头');
                    return;
                }  
                this.shengxiangtouName=feature['name'];            
                let src='../../../assets/demo1/app/demo.html?cameraCode='+feature['cameraCode'];
                if(this.is_use_HK_cameraCode==true){
                    src=this.HKcameraService+'realDataVideo.html?cameraCode='+feature['cameraCode'];
                }
                //console.log(src);
                document.getElementById('myIframe_real').setAttribute('src', src);
            }
        }
        //原视频播放 2024/08/23
        // if(feature)
        // {
        //     let f_name = feature['name'];
        //     //////console.log(f_name); 
        //     this.selectMonitor(
        //             {
        //                 'value':f_name,
        //                 'label':f_name,
        //                 'url':feature["urlAddress"]
        //             }
        //         ); 
        // }
               
    }
    switchMonitorByCoordinate1(coordinate: any[]) {       
        this.allOriginMonitor=this.videoAreaGeoList;      
        //console.log(this.allOriginMonitor.filter(item => item.isOpenCamera)); 
        let feature = this.isInVideoArea(this.allOriginMonitor.filter(item => item.isOpenCamera), coordinate);      
        if(feature)
        {
            //console.log('切换摄像头');
            let f_name = feature['name'];          
            this.selectMonitor(
                    {
                        'value':f_name,
                        'label':f_name,
                        'url':feature["urlAddress"]
                    }
                ); 
        }
               
    }
    /**
     * TODO 判断严控点是否进入某一摄像头监控区域
     * @param coordinate
     * @return 摄像头区域id
     */
    isInVideoArea(origin: any[], coordinate: any[]) {
        let point: any;
        let isIn: boolean, currentFeature: any;
        for (let i = 0; i < origin.length; i++) {
            let feature = origin[i];
            // 判断点是否在电子围栏里
            //////console.log(feature);
            //////console.log(coordinate);
            //isIn=this.isInArea(feature,coordinate);
            let regionGeo = JSON.parse(feature['geoRegionString']);
            // ////console.log(regionGeo);
            let alarmCoords = regionGeo['geometry']['coordinates'][0];
            //////console.log(alarmCoords);
            isIn=this.isInPolygon(coordinate,alarmCoords);
            //isIn = this.cesium.point_in_poly(point, feature['_polyline']['_positions'].getValue());
            if (isIn) {
                currentFeature = feature;
                break;
            }
        }
        return isIn ? currentFeature : false;
    }
    isInPolygon(checkPoint:any[], polygonPoints:any[]) {
        var counter = 0;
        var i;
        var xinters;
        var p1, p2;
        var pointCount = polygonPoints.length;
        p1 = polygonPoints[0];
    
        for (i = 1; i <= pointCount; i++) {
            p2 = polygonPoints[i % pointCount];
            if (
                checkPoint[0] > Math.min(p1[0], p2[0]) &&
                checkPoint[0] <= Math.max(p1[0], p2[0])
            ) {
                if (checkPoint[1] <= Math.max(p1[1], p2[1])) {
                    if (p1[0] != p2[0]) {
                        xinters =
                            (checkPoint[0] - p1[0]) *
                                (p2[1] - p1[1]) /
                                (p2[0] - p1[0]) +
                            p1[1];
                        if (p1[1] == p2[1] || checkPoint[1] <= xinters) {
                            counter++;
                        }
                    }
                }
            }
            p1 = p2;
        }
        if (counter % 2 == 0) {
            return false;
        } else {
            return true;
        }
    }
    isInArea(feature:Feature,coordinate:any[]){
        return true;       
        let geo=feature.getGeometry();      
        return geo.intersectsCoordinate(coordinate);
    }
    // 获取围栏下摄像头的rtsp地址
    getVideoAddressById(id: any) {
        let video = this.videoAreaGeoList.find((item) => item.id === id);
        return video ? video['urlAddress'] : '';
    }
    
    // 清除严控缓存
    clearYkStorage(): void {
        let currentItem = window.localStorage.getItem('yk');
        currentItem && window.localStorage.removeItem('yk');
    }
    // 取消严控
    cancelYanKong() {      
        if (!this.poiFeature) {
            return;
        }
        this.yankongMember = {};
        this.poiFeature = null;
        this.clearYkStorage();
    }
    selectMaps(mapcode: number) {
        let self = this;
        return new Promise((resolve, reject) => {
            if (self.currentLayer && self.currentLayer.lMap.code !== mapcode) {
                let switchMap = self.getMapByCode(mapcode);
                self.mapNodeSelect(switchMap, mapcode);
            }
            resolve(mapcode);
        });
    }
    checkImgExists(imgurl) {
        return new Promise(function (resolve, reject) {
            let ImgObj = new Image();
            ImgObj.src = imgurl;
            ImgObj.onload = function (res) {
                resolve(res);
            };
            ImgObj.onerror = function (err) {
                reject(err);
            };
        });
    }

    initMapSelect() {
        this.displayAreaLayerSource.clear(true);
        this.videoAreaLayerSource.clear(true);
        this.vectorSource.clear(true);
    }
     /**
     * TODO 切换地图
     * 注意：切换地图的同时要重新设置切换后的摄像头电子围栏
     * @param event
     * @param extent
     */
     mapNodeSelect(event: any, code?: number, index?: number) {
        let mapUrl = '';
        let lyr = event.node && event.node.data;
        if (!lyr) {
            return;
        }
        let layerCode = 0;
        if (this.currentLayer) {
            layerCode = this.currentLayer.lMap.code;
            if (this.currentLayer.lMap.code === lyr.lMap.code) {
                return;
            }
            if (this.poiFeature) {
                if (
                    code === 0 &&
                    this.currentLayer.lMap.code !== lyr.lMap.code
                ) {
                    return;
                }
            }
            if (lyr.lMap.id === this.currentLayer.lMap.id) {
                return;
            }
        }
        if (index) {
            this.mapIndex = index === -1 ? 0 : index;
        }
        // this.mapIsLoading = true;
        // this.spinner.show();
        this._mapLocatonSignalrService.sendCurrentMapID(
            layerCode,
            lyr.lMap.code,
            null
        );
        let lyrExtent: ol.Extent = [0, 0, lyr.lMap.width, lyr.lMap.height];
        this.extent = lyrExtent || this.extent;
        let po: olx.ProjectionOptions = {
            code: 'xkcd-image',
            units: 'pixels',
            extent: this.extent,
        };
        let lyrProjection = new Projection(po);
        this.features = [];
        mapUrl = this.remoteServiceBaseUrl + lyr.lMap.filePath;
        let self = this;
        this.initMapSelect();
        this.checkImgExists(mapUrl)
            .then(() => {
                // 图片有效
                self.currentLayer = lyr;
                let source = new Static({
                    attributions: '',
                    url: mapUrl,
                    projection: lyrProjection,
                    imageExtent: self.extent,
                });
                self.layer.setSource(source);
                self.map.setView(
                    new View({
                        projection: lyrProjection,
                        center: getCenter(self.extent),
                        zoom: 2,
                        maxZoom: 6,
                    })
                );
                source.on('imageloadstart', function () {
                    // ////console.log('imageloadstart');
                });
                source.on('imageloadend', function () {
                    //  ////console.log('imageloadend')
                    self.spinner.hide();
                });
                source.on('imageloaderror', function () {
                    self.spinner.hide();
                    self.pMessage.add({ severity: 'warn', sticky: true, summary: '加载错误', detail: '地图加载失败！' });
                });
                if (
                    self.selectedVlabelShows[0] &&
                    self.currentLayer.lMap.code === 1
                ) {
                    self.childrenMapLayer.setStyle(self.styleChildenMap);
                } else {
                    self.childrenMapLayer.setStyle(
                        self.styleChildenMapTransprant
                    );
                }
                // 地图加载事件
                self.layer.getSource().on('imageloadend', function () {
                    self.getRealMarker();
                    // self.initRegionData();
                    // self.getIpCameras();
                    self.getDormatMarker(self.selectedVlabelShows[4]);
                });
                // self.mapSelectedYk();
            })
            .catch(() => {
                // 图片无效
                this.layer.setSource(
                    new Static({
                        attributions: '',
                        url: '/assets/images/loading.png',
                        projection: lyrProjection,
                        imageExtent: [0, 0, 1200, 800],
                    })
                );
                // this.vectorSource.clear(true);
                // this.mapIsLoading = false;
                self.spinner.hide();
                this.currentLayer = null;
            });
    }
    InitOrg()
    {
        let self=this;         
        //初始化组织机构
          //初始化组织机构
          //////console.log(_.cloneDeep(self.organizationList));
        //   ////console.log(JSON.stringify(self.AllMarkOrg));
        //   ////console.log(JSON.stringify(self.organizationList));
        //   ////console.log(JSON.stringify(self.newworkersList));
          //self.getRealMarker(); 
          self.menuTree = new MenuTree();         
          ////console.log(self.AllMarkOrg);
          self.menuTree.initMenuTree({
                  container:"container1",
                  basicPath:"../../../assets/src/",
                  step:2,//更新频率 默认两秒
                  dev:true,
                  onlines:self.AllMarkOrg,
                    organization:self.organizationList,
                  workers:self.newworkersList
               },function(){
                  ////console.log('加载完成');                  
                  self.AllMarkOrg1.forEach(element => {
                     let obj = {
                          mac:element.id,
                          power:element.power
                      } 
                      self.menuTree.setPointMac(obj); 
                  });                            
                  self.menuTree.addEventListener("keepWatchOn",function(res){
                         ////console.log(res)
                      self.setControlForOrg(res);
                  })         
                  self.menuTree.addEventListener("informationOn",function(res){
                      ////console.log(res)
                      self.showMarkerModel(res);
                  })
                  self.menuTree.addEventListener("historyRouteOn",function(res){
                      ////console.log(res)
                      self.toLocHistory(res);
                  })
              });
    }
    readTxtFile(file, callback) {
        var xhr = new XMLHttpRequest();
        xhr.open("GET", file, true);
        xhr.onreadystatechange = function() {
          if (xhr.readyState === 4 && xhr.status === 200) {
            callback(xhr.responseText);
          }
        };
        xhr.send();
      }
    // 初始化
    ngOnInit() {  
        this.login();      
        if(this.activatedRoute.snapshot.queryParamMap.get('title')){
             this.dataView=false;  
            //this.dataView=true;         
        }else{
             this.dataView=true; 
            //this.dataView=false;      
        }
        this.dataView=true;
       //console.log(this.dataView);
       this.displayVideoModel=true;
        ////console.log(AppConsts.VideoServiceBaseUrl);
        ////console.log("当前为二维三维融合版本：4.0.4RC");
        //////console.log(this.monitorSocket);
        this.CopyrightChen=abp.setting.get('AppConfig:Copyright');
        //初始化人员类别信息
        let workTypeList= abp.setting.get('AppConfig:WorkTypeSetting');
        //初始化报警类别信息
        let allAlarmList=abp.setting.get('AppConfig:AlarmTypeSetting');
        //console.log(allAlarmList);
        ////console.log(workTypeList);
        ////console.log("cycleInterval:" + AppConsts.cycleInterval);
        if (AppConsts.cycleInterval == undefined) {
            AppConsts.cycleInterval = 100;
        }
        if (AppConsts.cycleInterval !=100 ) {
            this.cycleInterval = AppConsts.cycleInterval;
        }
        else {
            this.cycleInterval = 100;
        }
        ////console.log("SimulateLocation:" + AppConsts.SimulateLocation);
        if (AppConsts.SimulateLocation == undefined) {
            AppConsts.SimulateLocation = '000000000412|971|1139|1577|1123|0';
        }
        if (AppConsts.SimulateLocation !='000000000412|971|1139|1577|1123|0') {
            this.SimulateLocation = AppConsts.SimulateLocation;
        }
        else {
            this.SimulateLocation = '000000000412|971|1139|1577|1123|0';
        }
        if (AppConsts.heightScale == undefined) {
            AppConsts.heightScale = '0|256|-2.1|1.01';
        }
        if (AppConsts.heightScale !='0|256|-2.1|1.01') {
            this.heightScale = AppConsts.heightScale;
        }
        else {
            this.heightScale = '0|256|-2.1|1.01';
        }

        if (AppConsts.IsUseCameraCode == undefined) {
            AppConsts.IsUseCameraCode = false;
        }
        if(AppConsts.IsUseCameraCode==true)
        {
            this.is_use_yushi_cameraCode=true;          
        } 
        else
        {
            this.is_use_yushi_cameraCode=false;           
        }
        if (AppConsts.IsHKCamera == undefined) {
            AppConsts.IsHKCamera = false;
        }
        if(AppConsts.IsHKCamera==true)
        {
            this.is_use_HK_cameraCode=true;          
        } 
        else
        {
            this.is_use_HK_cameraCode=false;           
        }
        if (AppConsts.peopleModelScale == undefined) {
            AppConsts.peopleModelScale = 2;
        }  
        if (AppConsts.HKCameraUrl == undefined) {
            AppConsts.HKCameraUrl = 'http://137.41.61.183:8889/cn/';
        }
        if (AppConsts.HKCameraUrl !='http://137.41.61.183:8889/cn/') {
            this.HKcameraService = AppConsts.HKCameraUrl;
        }
        else {
            this.HKcameraService = 'http://137.41.61.183:8889/cn/';
        }      
        this.peopleModelScale=AppConsts.peopleModelScale;
        
        //////console.log("generalDrawing:" + AppConsts.generalDrawing);
        if (AppConsts.generalDrawing == undefined) {
            AppConsts.generalDrawing = '室外';
        }
        if (AppConsts.generalDrawing !='室外') {
            this.currentSelectedModelName = AppConsts.generalDrawing;
        }
        else {
            this.currentSelectedModelName = '室外';
        }
        if(workTypeList.length>0)
        {
            this.aWorkType=[];
            let WorkTypeInfoList=workTypeList.split(",");
            for(let i = 0;i<WorkTypeInfoList.length;i++){
                let item =  WorkTypeInfoList[i];
                this.aWorkType.push({
                    id:i,
                    label:item
                });
            }
            ////////console.log(this.aWorkType);
        } 
        if(allAlarmList.length>0)
            {
                this.alarmTpyeList=[];
                let WorkTypeInfoList=allAlarmList.split(",");
                for(let i = 0;i<WorkTypeInfoList.length;i++){
                    let item =  WorkTypeInfoList[i];
                    this.alarmTpyeList.push({
                        id:i,
                        label:item
                    });
                }               
            }    
        //是否添加视频分析系统跳转按钮
        ////console.log("IsJumpVideoAnalysisSystem:"+AppConsts.IsJumpVideoAnalysisSystem);
        if(AppConsts.IsJumpVideoAnalysisSystem==undefined)
        {
            AppConsts.IsJumpVideoAnalysisSystem==false;
        }
        if(AppConsts.IsJumpVideoAnalysisSystem==true)
        {
            this.IsJumpVideoAnalysisSystem=true;          
        } 
        else
        {
            this.IsJumpVideoAnalysisSystem=false;           
        }
        //是否显示二道门数据
        //////console.log("IsShowFaceRecognition:"+AppConsts.IsShowFaceRecognition);
        if(AppConsts.IsShowFaceRecognition==undefined)
        {
            AppConsts.IsShowFaceRecognition==false;
        }
        if(AppConsts.IsShowFaceRecognition==true)
        {
            this.FaceRecognition=true;          
        } 
        else
        {
            this.FaceRecognition=false;           
        }
        if(this.IsJumpVideoAnalysisSystem==true){
            if (!(this.modelOperates.find(item => item.id === 10))) {
                this.modelOperates.push(this.contronlTool1);
            } 
        }   
        //////console.log("VideoAnalysisSystemURL:"+AppConsts.VideoAnalysisSystemURL);
        if(AppConsts.VideoAnalysisSystemURL!=undefined)
        {
             this.VideoAnalysisSystemURL=AppConsts.VideoAnalysisSystemURL;
        }    
        //////console.log("IsOpenDebug:" + AppConsts.IsOpenDebug);
        if (AppConsts.IsOpenDebug == undefined) {
            AppConsts.IsOpenDebug == false;
        }
        if (AppConsts.IsOpenDebug == true) {
            this.IsOpenDebug = true;
        }
        else {
            this.IsOpenDebug = false;
        }   
        let loadTimer = setInterval(() => {
            if (thisComponent.loadingPercent > 96) {
                clearInterval(loadTimer);
            }
            thisComponent.loadingPercent++;
        }, 1500);
         //A星算法
         this.getAStarData();
        //初始化摄像头列表
        this.getLayers();       
        // this.getIpCamerasInit(); 
        //////console.log("Is3DDisplay:"+AppConsts.Is3DDisplay);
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

        this.model_linklistinfos=[];
        if (AppConsts.linkList == undefined) {
            AppConsts.linkList = '张江法庭|http://137.56.205.2:8888|院本部|http://137.56.39.34:8888';
        }        
        var linkList=AppConsts.linkList;
         // 按 | 分割字符串
        const parts = linkList.split('|');
        
        // 每两个元素一组，生成对象
        for (let i = 0; i < parts.length; i += 2) {
            if (i + 1 < parts.length) {
            this.model_linklistinfos.push({
                label: parts[i],        // 显示文本
                value: parts[i + 1]     // 对应的值
            });
            }
        }
         if (AppConsts.linkListSelectIndex == undefined) {
            AppConsts.linkListSelectIndex = 1;
        }   
        // 设置默认选中项（可选）
        if (this.model_linklistinfos.length > 0) {
            this.currentSelcetlinkInfo = this.model_linklistinfos[AppConsts.linkListSelectIndex];
        }

        this.highDefinition=false;      
        this.getTreeDataFromServer(); 
        setTimeout(() => {
            if(this.Is3DDisplay==true)
                {           
                    //三维渲染
                    this.newload3dModels();    
                } 
                else
                {            
                    //二维渲染
                    this.initModelTwo();
                }  
        }, 3000); 
              
        this.aTitle_list_Factory.push({
            "id":'SW',
            "label": this.currentSelectedModelName,
            "show": true,
            "code": 0
         });
        //////console.log("ConvertPosition"+AppConsts.ConvertPosition);
        //是否打开总图坐标转换开关
        if(AppConsts.ConvertPosition==undefined)
        {
            AppConsts.ConvertPosition==false;
        }
        if(AppConsts.ConvertPosition==true)
        {
            this.SwitchZongtuFlag=true;          
        } 
        else
        {
            this.SwitchZongtuFlag=false;           
        }
        if(this.IsvideoServer)
        {
            this.initVideoServer();
        }
        else{
            this.initVideoServer1();
        }   
           
       
        this.getExpireDayByLight();  
        this.getCustomersList();         
        let thisComponent = this;  
        //近30天人员变化趋势图
        if(thisComponent.dataView){
          //  this.getEnergyStatic();
        }        
        this.isMac = /macintosh|mac os x/i.test(navigator.userAgent);
        this.markerImageUrl = abp.setting.get('MapMarker:ImageUrl');
        // 判断电脑系统
        this.isMac = /macintosh|mac os x/i.test(navigator.userAgent);
        this.showBrounds = abp.setting.get('AppConfig:CrossIsOpen') === 'true';
        setTimeout(() => { 
            this.getRealMarker();   
            if (thisComponent.dataView) {
                this.getAlarmInfoTypeCharts();

               // this.getInspectsCharts();
               // this.getWorkTypeCharts();
              
               // this.getCurrentDayAlarmCharts();
               // this.getAlarmNearlyDaysCharts();
                //部门统计
             //  this.drawDepartmentChart();
              //  this.handlerOverFlowPerson();

               this.getCustomersList();  
            }            
           
        }, 20000);
       
        this.getRealMarker();
        if (thisComponent.dataView) {
            this.getAlarmInfoTypeCharts();

          // this.getInspectsCharts();
          // this.getWorkTypeCharts();
          // this.getCurrentDayAlarmCharts();
           //this.getAlarmNearlyDaysCharts();
            this.getCustomersList();
            //部门统计
           //this.drawDepartmentChart();
          // this.handlerOverFlowPerson();
        }       
        this.loadTodayPersonTrace();
        this.getTodayCurrentCustomer();
        this.getAlarmHistories();
        let oriTimer = setInterval(() => {
           // if (this.router.url.substring(0,18) !== '/app/main/mapview') { return; }
            if (thisComponent.dataView){
                this.getAlarmInfoTypeCharts();

            //部门统计
          // this.drawDepartmentChart();
           //this.getWorkTypeCharts();
           //this.getCurrentDayAlarmCharts();
           //this.getInspectsCharts();
            this.getTreeDataFromServer();  
            this.getCustomersList();
            //定期更新人员数据
            this.updatePersonInfo();
            //定期获取访客是否有轨迹信息
            this.loadTodayPersonTrace();
            //定期更新访客在线情况
            this.getTodayCurrentCustomer();
            //更新历史报警
            this.getAlarmHistories();
            //获取今天黑名单以及报警人员对应mac
            this.getTodayBlackAndAlarmPerson(); 
            }           
        }, 1000 * 20);
        //休眠
        setInterval(() => {           
            this.getSleepingMarker();
        }, 1000 * 20);
        setInterval(() => {           
            this.onFilter();
        }, 1000 * 3);
        let orgtime=setInterval(()=>{
            if(this.displayOriMarker)
            {
                
                ////////console.log(this.onlineMarkers.length);
                let sss=_.cloneDeep(this.AllMarkOrg1);
                ////////console.log(sss.length);
                this.newworkersList.forEach(element1 => {                   
                    let onlineflag=false;  
                    let currentFeat = _.cloneDeep(this.AllMarkOrg1).find(item => item.id === element1.mac);
                    if (currentFeat !== undefined)
                    {                         
                        this.menuTree.setPointMac({mac:element1.mac,power:currentFeat.power});  
                    }else{
                        this.menuTree.offLine({mac:element1.mac});
                    }
                });
            }            
        },1000*5);  
        if (thisComponent.dataView) {
            this.getAlarmInfoTypeCharts();
          //  this.drawDepartmentChart();
          //  this.getWorkTypeCharts();
        }      
        
        // 实时获取位置信息
        abp.event.on(
            'app.locationService.locationReceived',
            (message) => { 
                if(thisComponent.Is3DDisplay==true){
                    thisComponent.dealMarkerLocation3D(message);
                }else{
                    thisComponent.dealMarkerLocation(message);
                } 
                //严控
                if (this.yankongMember) { 
                    let macAddr = message.macAddr.substring(3);                          
                    let mac = this.controlMarker['locationMaker']['identifyID'];  
                    if(macAddr==mac){
                        //////console.log(mac); 
                        message.location = typeof message.location === 'string' ? JSON.parse(message.location) : message.location;                    
                        let geo =  typeof message.location === 'string'
                                ? JSON.parse(message.location)
                                : message.location;
                        let x = parseFloat(geo.DataX) || 0,
                        y = parseFloat(geo.DataY) || 0;
                        let currentMapCode = parseInt(geo.MapCode);   
                        console.log(x+"   "+y+"  "+currentMapCode);
                        console.log(thisComponent.videoAreaGeoList);
                        let isCodeFull = thisComponent.videoAreaGeoList.find(
                            (item) =>
                                parseInt(thisComponent.getMapCode(item.map)) === currentMapCode+1
                        );                        
                        if(isCodeFull){ 
                            let newVideoAreaList=[];
                            for (let index = 0; index < thisComponent.videoAreaGeoList.length; index++) {
                                const element = thisComponent.videoAreaGeoList[index];
                                if(parseInt(thisComponent.getMapCode(element.map)) === currentMapCode+1){
                                    newVideoAreaList.push(element);
                                }
                            }
                            //console.log(newVideoAreaList);
                            //////console.log(x+" "+y); 
                            thisComponent.IsNotChange=true;  
                            if(thisComponent.is_use_yushi_cameraCode){
                                thisComponent.switchMonitorByCoordinate([x,y],newVideoAreaList);
                            }else{
                                thisComponent.switchMonitorByCoordinate1([x,y]);
                            }            
                           
                        }

                    }  
                }
            }
        );
       // 实时获取位置信息
       abp.event.on(
        'app.locationService.locationXinLvReceived',
        (message) => { 
            ////////console.log('心率信息：'+message);
            if(thisComponent.Is3DDisplay==true){                
            }else{
                message.xinLvInfo = typeof message.xinLvInfo === 'string' ? JSON.parse(message.xinLvInfo) : message.xinLvInfo;
                let geo =
                typeof message.xinLvInfo === 'string'
                    ? JSON.parse(message.xinLvInfo)
                    : message.xinLvInfo;
                    let macAddr = message.macAddr.substring(3); 
               //只针对二维
              // //////console.log(geo);
              // //////console.log(thisComponent.personXinLvInfo);
                thisComponent.personXinLvInfo.forEach(element => {
                    if(element.id==macAddr){
                        ////////console.log(element);
                        ////////console.log(geo);
                        element.temperature=geo.tiwenType+'度';
                        element.heartRate=geo.xinlvType;
                        element.isWear=geo.peidaiType;
                        thisComponent.THREE_APP.UpdatePersonInfoById(element);
                    }
                });
            } 
        }
    );
        // 离线
        abp.event.on(
            'abp.locationService.offlineMessageReceived',
            (message) => {
                let mac = message;
                thisComponent.offlineMarkerLocation(mac.macAddr);
            }
        );
        // SOS报警触发
        abp.event.on('abp.alalrm.sos', (message) => {
           if(this.AlarmFirst){
                // 严控缓存如果存在需要清除
                this.clearYkStorage();
                // 触发严控
                let markerTreeNode = thisComponent._olmapService.findTreeNodeRecursive(
                    thisComponent.markerTreeData[0],
                    message.mac,
                    PTreeFindIdType.MacID
                );
                //人和缓存中人进行比对 存在则严控
                if (markerTreeNode && markerTreeNode['data']) {
                    //console.log("SOS报警触发Mac"+markerTreeNode['data']);
                    thisComponent.setControl(markerTreeNode['data']);
                }
           }            
        });
        // 报警切换视频触发
        abp.event.on('abp.alalrm.monitor', (message) => {            
            //////console.log("报警切换视频触发");
            //////console.log(message);
            if(this.AlarmFirst){
                let geo = message;
                let alarmCoordinate = geo.alarmPoint
                    .split(',')
                    .map((item) => Number(item));
                let x = parseFloat(alarmCoordinate[0]) || 0,
                    y = parseFloat(alarmCoordinate[1]) || 0;
                // 判断报警code和摄像头code是否一致lMapId
                //////console.log(this.videoAreaGeoList);
                //////console.log(x+" "+y);
                let that=this;  
                let isCodeFull = that.videoAreaGeoList.find(
                    (item) =>
                        parseInt(that.getMapCode(item.map)) === parseInt(geo.peopleMapCode)+1
                );
                if(isCodeFull){ 
                    let newVideoAreaList=[];
                    for (let index = 0; index < that.videoAreaGeoList.length; index++) {
                        const element = that.videoAreaGeoList[index];
                        if(parseInt(that.getMapCode(element.map)) === parseInt(geo.peopleMapCode)+1){
                            newVideoAreaList.push(element);
                        }
                    }
                    //console.log(newVideoAreaList);
                    //////console.log(x+" "+y);               
                    //that.switchMonitorByCoordinate([x,y],newVideoAreaList);
                    if(that.is_use_yushi_cameraCode){
                        that.switchMonitorByCoordinate([x,y],newVideoAreaList);
                    }else{
                        that.switchMonitorByCoordinate1([x,y]);
                    }  
                }
            }            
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
                        // let msg = `[${
                        //     this.alarmType[alarmHistory.alarmType]
                        // }]-${alarmHistory.name}:${
                        //     alarmHistory.relateInfo
                        // }-${moment(alarmHistory.generateTime.format()).format(
                        //     'HH:mm:ss'
                        // )}`;
                    //    let msg=`<p>${moment(alarmHistory.generateTime.format()).format(
                    //         'HH:mm:ss'
                    //     )}</p><p>[${
                    //         this.alarmType[alarmHistory.alarmType]
                    //     }]</p><p>${
                    //         alarmHistory.relateInfo
                    //     }</p><p>查看监控</p>`;
                        //console.log(alarmHistory);
                        this.historyInfo.unshift(alarmHistory);
                        
                    });
                    this.historyInfo.sort((a, b) => {
                        const timeA = new Date(a.generateTime).getTime();
                        const timeB = new Date(b.generateTime).getTime();
                      
                        return timeB - timeA;
                      });  
                } else {
                    // //console.log(message);
                    // let aNoticeMsg = message.split('|'); 
                    // let alarmTypeInfo=aNoticeMsg.shift();
                    // let Atype=0;
                    // if(alarmTypeInfo=='[非法闯入]'){
                    //     Atype=0;
                    // }else if(alarmTypeInfo=='[非法闯出]'){
                    //     Atype=1;
                    // }else if(alarmTypeInfo=='[区域超员]'){
                    //     Atype=2;
                    // }else if(alarmTypeInfo=='[脱岗报警]'){
                    //     Atype=3;
                    // }else if(alarmTypeInfo=='[全域聚集]'){
                    //     Atype=4;
                    // }else if(alarmTypeInfo=='[SOS]'){
                    //     Atype=5;
                    // }else if(alarmTypeInfo=='[休眠报警]'){
                    //     Atype=6;
                    // }else if(alarmTypeInfo=='[越界报警]'){
                    //     Atype=8;
                    // }else if(alarmTypeInfo=='[滞留报警]'){
                    //     Atype=9;
                    // }else if(alarmTypeInfo=='[静默报警]'){
                    //     Atype=10;
                    // }
                    // let relateInfo=aNoticeMsg.shift();
                    // aNoticeMsg.shift();
                    // aNoticeMsg.shift();
                    // aNoticeMsg.shift();
                    // let generateTime=aNoticeMsg.shift();
                    // var json={
                    //     'generateTime':generateTime,
                    //     'alarmType':Atype,
                    //     'relateInfo':relateInfo
                    // }   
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
          //  //console.log(message);          
          //  if (thisComponent.router.url.substring(0,18) !== '/app/main/dataview') { return; }
            let otherInfoLabel = ['TotalCount', 'ElectricCount'];
            thisComponent.staticTreeData = [
                {
                    label: '总人数',
                    data: null,
                    expandedIcon: 'fa fa-folder-open',
                    collapsedIcon: 'fa fa-folder',
                    children: [],
                },
            ];
            let isSelectedDormat = thisComponent.selectedVlabelShows[4];           
            message.forEach((element: any) => {
                // if (!thisComponent.isSuperUser()) {
                //     let allMarks = element.allMarks;
                //     element['count'] = 0;
                //     if (thisComponent.markerTreeData) {
                //         if (allMarks) {
                //             for (let i = 0; i < allMarks.length; i++) {
                //                 let item = allMarks[i];
                //                 let geo = {
                //                     mapcode: Number(item.mapcode),
                //                     x: item.x,
                //                     y: item.y,
                //                 };
                //                 let markerTreeNode = thisComponent._olmapService.findTreeNodeRecursive(
                //                     thisComponent.markerTreeData[0],
                //                     item.macAddr.substring(3),
                //                     PTreeFindIdType.MacID
                //                 );                                
                //                 if (!isSelectedDormat && item['sleepMark'] === 1) {
                //                     continue;
                //                 }
                //                 if (thisComponent.isInitDisplay) {
                //                     let isBelong = thisComponent.disService.JudgeMacIsBelongDisplay(
                //                         markerTreeNode,
                //                         geo,
                //                         item.macAddr
                //                     );
                                   
                //                     isBelong
                //                         ? element['count']++
                //                         : thisComponent.offlineMarkerLocation(
                //                         item.macAddr,
                //                         false
                //                         );
                //                 }
                //             }
                //         }
                //     }
                //     element['value'] = element['count'];
                // }
               
                if (!otherInfoLabel.includes(element.label)) {
                    let tempNode = {
                        children: [],
                        expandedIcon: 'fa fa-folder-open',
                        collapsedIcon: 'fa fa-folder',
                    };
                    let sleep = isSelectedDormat ? 1 : 0;
                    if (true && element['allMarks']) {
                        if (isSelectedDormat) {
                            element['value'] = element['allMarks'].length;
                        } else {
                            element['value'] = element['allMarks']
                                ? element['allMarks'].filter(
                                    (p: any) => p.sleepMark === sleep
                                ).length
                                : 0;
                        }
                    }
                    tempNode['data'] = element['value'];
                    tempNode['floorInfo'] = element['floorLabel'];
                    tempNode['label'] = `${element['label']}`;
                  
                    thisComponent.staticTreeData[0].children.push(tempNode);
                } else {
                    if (element.label === otherInfoLabel[1]) {
                        if (element.value) {
                            let need_elec_count: number;
                            let need_elec_label: string;
                            let need_elec_person: any[];
                            if (!thisComponent.markerTreeData) { return; }
                            let need_elec = element['allMarks'].map(item => {
                                let markerTreeNode = thisComponent._olmapService.findTreeNodeRecursive(
                                    thisComponent.markerTreeData[0],
                                    item.macAddr.substring(3),
                                    PTreeFindIdType.MacID
                                );
                                ////console.log(markerTreeNode.data.locationMaker.identifyID);
                                item.name = markerTreeNode.label+"("+markerTreeNode.data.locationMaker.identifyID+")";
                                return item;
                            });
                          
                            if (isSelectedDormat) {
                                need_elec_count = need_elec.length;
                                need_elec_person = need_elec;
                                need_elec_label = need_elec_person.join(',');
                            } else {
                                need_elec_person = need_elec.filter(item => item.sleepMark === 0);
                                need_elec_count = need_elec_person.length;
                                need_elec_label = need_elec_person.map(item => item.name).join(',');
                            }
                            thisComponent.otherInfo[element.label] = need_elec_count;
                            thisComponent.otherInfo['ElectricPerson'] = need_elec_label;
                        }
                    } else {
                        thisComponent.otherInfo[element.label] =
                            element['value'];
                    }
                }
            });
             // second modify
            thisComponent.statisticsList=[];
            thisComponent.staticTreeData[0].children.forEach((e: any) => {
                thisComponent.statisticsList.push({
                    name: e.label,
                    value: Number(e.data),
                    floorInfo:e.floorInfo
                });
            });
            
            thisComponent.statisticsList.sort((a, b) => {
                const timeA = a.value;
                const timeB = b.value;              
                return timeB - timeA;
              }); 
            ////console.log(thisComponent.statisticsList);
            // second modify
            // thisComponent.pieChartData = [];
            // thisComponent.pieChartLabels = [];
            // thisComponent.staticTreeData[0].children.forEach((e: any) => {
            //     thisComponent.pieChartLabels.push(e.label);
            //     thisComponent.pieChartData.push({
            //         value: Number(e.data),
            //         name: e.label,
            //     });
            // });
            
            // let legend = thisComponent.pieChartData.map(item => item.name);
            // thisComponent.getLightOri(legend, thisComponent.pieChartData);
            // if (!thisComponent.cd['destroyed']) {
            //     thisComponent.cd.detectChanges();
            // }
        });
        abp.event.on('abp.locationService.statisticsMessage1', (message) => {            
           // if (thisComponent.router.url.substring(0,18) !== '/app/main/dataview') { return; }
            let otherInfoLabel = ['TotalCount', 'ElectricCount'];
            thisComponent.staticTreeData = [
                {
                    label: '总人数',
                    data: null,
                    expandedIcon: 'fa fa-folder-open',
                    collapsedIcon: 'fa fa-folder',
                    children: [],
                },
            ];
            let isSelectedDormat = thisComponent.selectedVlabelShows[4];           
            message.forEach((element: any) => {
                if (!thisComponent.isSuperUser()) {
                    let allMarks = element.allMarks;
                    element['count'] = 0;
                    if (thisComponent.markerTreeData) {
                        if (allMarks) {
                            for (let i = 0; i < allMarks.length; i++) {
                                let item = allMarks[i];
                                let geo = {
                                    mapcode: Number(item.mapcode),
                                    x: item.x,
                                    y: item.y,
                                };
                                let markerTreeNode = thisComponent._olmapService.findTreeNodeRecursive(
                                    thisComponent.markerTreeData[0],
                                    item.macAddr.substring(3),
                                    PTreeFindIdType.MacID
                                );                                
                                if (!isSelectedDormat && item['sleepMark'] === 1) {
                                    continue;
                                }
                                if (thisComponent.isInitDisplay) {
                                    let isBelong = thisComponent.disService.JudgeMacIsBelongDisplay(
                                        markerTreeNode,
                                        geo,
                                        item.macAddr
                                    );
                                   
                                    isBelong
                                        ? element['count']++
                                        : thisComponent.offlineMarkerLocation(
                                        item.macAddr,
                                        false
                                        );
                                }
                            }
                        }
                    }
                    element['value'] = element['count'];
                }
               
                if (!otherInfoLabel.includes(element.label)) {
                    let tempNode = {
                        children: [],
                        expandedIcon: 'fa fa-folder-open',
                        collapsedIcon: 'fa fa-folder',
                    };
                    let sleep = isSelectedDormat ? 1 : 0;
                    if (thisComponent.isSuperUser() && element['allMarks']) {
                        if (isSelectedDormat) {
                            element['value'] = element['allMarks'].length;
                        } else {
                            element['value'] = element['allMarks']
                                ? element['allMarks'].filter(
                                    (p: any) => p.sleepMark === sleep
                                ).length
                                : 0;
                        }
                    }
                    tempNode['data'] = element['value'];
                    tempNode['label'] = `${element['label']}`;
                  
                    thisComponent.staticTreeData[0].children.push(tempNode);
                } else {
                    if (element.label === otherInfoLabel[1]) {
                        if (element.value) {
                            let need_elec_count: number;
                            let need_elec_label: string;
                            let need_elec_person: any[];
                            if (!thisComponent.markerTreeData) { return; }
                            let need_elec = element['allMarks'].map(item => {
                                let markerTreeNode = thisComponent._olmapService.findTreeNodeRecursive(
                                    thisComponent.markerTreeData[0],
                                    item.macAddr.substring(3),
                                    PTreeFindIdType.MacID
                                );
                                item.name = markerTreeNode.label;
                                return item;
                            });
                          
                            if (isSelectedDormat) {
                                need_elec_count = need_elec.length;
                                need_elec_person = need_elec;
                                need_elec_label = need_elec_person.join(',');
                            } else {
                                need_elec_person = need_elec.filter(item => item.sleepMark === 0);
                                need_elec_count = need_elec_person.length;
                                need_elec_label = need_elec_person.map(item => item.name).join(',');
                            }
                            thisComponent.otherInfo[element.label] = need_elec_count;
                            thisComponent.otherInfo['ElectricPerson'] = need_elec_label;
                        }
                    } else {
                        thisComponent.otherInfo[element.label] =
                            element['value'];
                    }
                }
            });
            thisComponent.pieChartData = [];
            thisComponent.pieChartLabels = [];
            thisComponent.staticTreeData[0].children.forEach((e: any) => {
                thisComponent.pieChartLabels.push(e.label);
                thisComponent.pieChartData.push({
                    value: Number(e.data),
                    name: e.label,
                });
            });
            
            let legend = thisComponent.pieChartData.map(item => item.name);
            thisComponent.getLightOri(legend, thisComponent.pieChartData);
            if (!thisComponent.cd['destroyed']) {
                thisComponent.cd.detectChanges();
            }
        });
          // 二道门数据
          abp.event.on('abp.locationService.FaceRecognitionMessage', (message) => {
           //////console.log(message);
           thisComponent.FaceRecognitionSumNum=message.sumCountLabel;//人脸识别总人数
           thisComponent.FaceRecognitionStrangerbabyNum=message.strangerbabyCountLabel;//人脸识别陌生人数量
           thisComponent.FaceRecognitionCarNum=message.sumCarNumber;//内场车辆数量
        });
        // 监听是否更新组织机构，更新后更新缓存
        abp.event.on('abp.origin.update', (message) => {
            thisComponent.getTreeDataFromServer();
            ////////console.log('gengxin');
        });
        // 开启声光报警关闭装置
        abp.event.on('abp.light.open', () => {
            window.localStorage.setItem('light', '1');
            thisComponent.show_light_close = true;
        });
        SignalRHelper.initSignalR(() => {
            thisComponent._mapLocatonSignalrService.init();
        });
        this.router.events.subscribe((event) => {
           
            if(event['url']!='/app/main/dataview'){
                this.dataView=true;
            }else{
                this.dataView=true;
               // this.getInspectsCharts();
                //this.getWorkTypeCharts();
              //  this.getCurrentDayAlarmCharts();
               // this.getAlarmNearlyDaysCharts();
                //部门统计
               // this.drawDepartmentChart();
                //this.handlerOverFlowPerson();
                //this.getEnergyStatic();
            }
            // if (event.constructor.name === 't' && !('state' in event)) { // 当导航成功结束时执行
            //     // //////console.log('NavigationEnd:', event);
            //     if (event['url'].includes('dataview') && !thisComponent.isReloaded) {
            //         thisComponent.isReloaded = true;
            //         // tslint:disable-next-line:no-unused-expression
            //         thisComponent.THREE_APP.ReLoadThree();                   
            //     } else if (!event['url'].includes('dataview')) {
            //         thisComponent.isReloaded = false;
            //         // tslint:disable-next-line:no-unused-expression
            //         thisComponent.THREE_APP.ClearMemory();
            //     }
            // }
        //     if (event.constructor.name === 'NavigationEnd' && !('state' in event)) { // 当导航成功结束时执行
        //        // //////console.log('NavigationEnd:', event);
        //        if (event['url'].includes('dataview') && !thisComponent.isReloaded) {
        //            thisComponent.isReloaded = true;
        //           // //////console.log("ReLoadThree-------------");   
        //            // //////console.log(document.getElementById('container'));        
        //            //thisComponent.THREE_APP.ReLoadThree();
        //        } else if (!event['url'].includes('dataview')) {
        //            thisComponent.isReloaded = false;
        //           // //////console.log("ClearMemory-------------");                  
        //            //thisComponent.THREE_APP.ClearMemory();
        //        }
        //    }
        });
    }   
    initVideoServer() { 
        let thisComponent = this; 
        //////console.log(AppConsts.VideoServiceBaseUrl);
        //////console.log(AppConsts.Is3DDisplay);
        if(AppConsts.VideoServiceBaseUrl==undefined)
        {
            AppConsts.VideoServiceBaseUrl='127.0.0.1:9501';
        }
        thisComponent.videoServer = new VideoServer();
        thisComponent.videoServer.initVideoServer({
                container:"videoBox",
                ip:AppConsts.VideoServiceBaseUrl.split(':')[0], //视频服务后台ip地址
                port:parseInt(AppConsts.VideoServiceBaseUrl.split(':')[1]) //视频服务后台端口
            },function(res) {  
                //////console.log(res); 
               // thisComponent.shengxiangtouName=res.data[0];
            })
    }
    initVideoServer1() { 
        let thisComponent = this;  
        if(AppConsts.VideoServiceBaseUrl==undefined)
        {
            AppConsts.VideoServiceBaseUrl='127.0.0.1:9501';
        }
        thisComponent.monitorSocket = 'ws://'+AppConsts.VideoServiceBaseUrl;
        // thisComponent.videoServer = new VideoServer();
        // thisComponent.videoServer.initServer({
        //         ip:AppConsts.VideoServiceBaseUrl.split(':')[0],  //视频服务ip
        //         port:parseInt(AppConsts.VideoServiceBaseUrl.split(':')[1])  //视频服务端口
        //     },function(res){
        //         //////console.log(res)
        //     });
    }
    initModelTwo() {        
        let thisComponent = this;        
        if (!this.THREE_APP) {
            this.THREE_APP = new Starter2d();
            this.THREE_APP.initEngineContainer({
                container: 'container',
                basicPath: '../../../assets/src/',
                threshold:50
            }, function (res) {
                //console.log(res);
                // if (thisComponent.load_progress) {
                //     if (thisComponent.loadTimer) {
                //         clearInterval(thisComponent.loadTimer);
                //     }
                //     thisComponent.load_progress['innerText'] = '100';
                //     let tile_load = document.getElementsByClassName('tile_load');
                //     tile_load[0]['parentNode'].removeChild(tile_load[0]);
                // }  
                thisComponent.right_menu_close = true;
                thisComponent.left_menu_close = true;
                thisComponent.bottom_menu_close=true;
                thisComponent.loadingPercent = 100;
                thisComponent.showLoading = true;
                let tile_load = document.getElementsByClassName('tile_load');
                //tile_load[0]['parentNode'].removeChild(tile_load[0]);
                 for(let i=0;i<res.length;i++)
                 {
                    if (res[i].mapnum == 0) {
                        thisComponent.currentModelCode = res[i].name;
                        thisComponent.currentSelectedModel = res[i].mapnum;
                        thisComponent.currentSelectedModelName = res[i].name;
                    }
                     let n = res[i].name;
                     let map = res[i].mapnum;
                     thisComponent.aTile_list.push({
                         "id":map,
                         "label":n,
                         "show":true,
                         "code":'01'
                     });
                     thisComponent.my_model_px_switch.push({
                        "modelNum": map,
                        "pxNum": map
                    });
                 }
                 //////console.log(thisComponent.aTile_list);    
                                                      
            });   
        }       
    }
    updatePersonInfo(){
        let thisComponent = this;           
        let allPersonsGroupArr = thisComponent.markerTreeData[0].children;  
        for (let i = 0; i < allPersonsGroupArr.length; i++) {
                let group = allPersonsGroupArr[i].children;
                for (let z = 0; z < group.length; z++) {
                    let persons = group[z].children;
                    for (let y = 0; y < persons.length; y++) {
                        let person = persons[y].data.locationMaker;
                        let p_department = persons[y].data.original;
                        let p_name = person.name;
                        let p_sex = person.sex === 0 ? "男" : "女";
                        let p_phone = person.phoneNum;
                        let p_id = person.identifyID;
                        let p_typeOfWork = person.workType;
                        let p_avatar = person.imgUrl;
                        let personInfo = {
                            id: p_id,   //定位人员的id  
                            avatar: AppConsts.remoteServiceBaseUrl + p_avatar, // 头像路径
                            heightOffset: 1,
                            // label:{
                            // name:p_name,
                            // heightOffset:1
                            // },
                            info: [
                                { k: "mac", v: p_id },
                                { k: "姓名", v: p_name },
                                { k: "性别", v: p_sex },
                            //  { k: "电话", v: p_phone },
                                { k: "部门", v: p_department,lineHeightOffset:20 },
                                { k: "类别", v: p_typeOfWork },                               
                            ]
                        }; 
                        if(this.Is3DDisplay){
                            this.THREE_APP3D.updatePersonInfo(personInfo);
                            this.THREE_APP3D.updataLab({
                                id:p_id,
                                content:p_name
                            });
                        }                                      
                       
                }
            }
        }
    }
    newload3dModels(){
        let thisComponent = this; 
        // thisComponent.right_menu_close = true;
        // thisComponent.left_menu_close = true;
       //  thisComponent.bottom_menu_close=true;
        thisComponent.my_model_px_switch=[];
        thisComponent.aTile_list=[]; 
        thisComponent.model_listinfos=[];
            
        Htengine3dStarter.createStarter(
            {
                basicPath:"../../../assets/",
                decoderModel:{
                    model:0,
                    textStream:""
                }
            }
        )
        //console.log("this.THREE_APP3D"+this.THREE_APP3D);
        if (!this.THREE_APP3D){
            this.THREE_APP3D = Htengine3dStarter.Instance();  
            this.THREE_APP3D.preloadModel(); 
            
            //  人员标签预加载
            let personInfos = [];        
            let allPersonsGroupArr = thisComponent.markerTreeData[0].children;           
            thisComponent.allMarkInfoHeartRate=[];
            for (let i = 0; i < allPersonsGroupArr.length; i++) {
                 let group = allPersonsGroupArr[i].children;
                 for (let z = 0; z < group.length; z++) {
                     let persons = group[z].children;
                     for (let y = 0; y < persons.length; y++) {
                         let person = persons[y].data.locationMaker;
                         let p_department = persons[y].data.original;
                         let p_name = person.name;
                         let p_sex = person.sex === 0 ? "男" : "女";
                         let p_phone = person.phoneNum;
                         let p_id = person.identifyID;
                         let p_typeOfWork = person.workType;
                         let p_avatar = person.imgUrl;
                         let personInfo = {
                             id: p_id,   //定位人员的id  
                             avatar: AppConsts.remoteServiceBaseUrl + p_avatar, // 头像路径
                             heightOffset: thisComponent.peopleModelScale*2,
                             label:{
                                name:p_name,
                                heightOffset:thisComponent.peopleModelScale
                             },
                             info: [
                                 { k: "mac", v: p_id },
                                 { k: "姓名", v: p_name },
                                 { k: "性别", v: p_sex },
                                //  { k: "电话", v: p_phone },
                                 { k: "部门", v: p_department,lineHeightOffset:20 },
                                 { k: "类别", v: p_typeOfWork },                               
                             ]
                         };
                         let personInfo1 = {
                            id: 'mac'+p_id,   //定位人员的id  
                            avatar: AppConsts.remoteServiceBaseUrl + p_avatar, // 头像路径
                            heightOffset: thisComponent.peopleModelScale*2,
                            label:{
                               name:p_name,
                               heightOffset:thisComponent.peopleModelScale
                            },
                            info: [
                                { k: "mac", v: 'mac'+p_id },
                                { k: "姓名", v: p_name },
                                { k: "性别", v: p_sex },
                               //  { k: "电话", v: p_phone },
                                { k: "部门", v: p_department,lineHeightOffset:20 },
                                { k: "类别", v: p_typeOfWork },                               
                            ]
                        };
                         thisComponent.allMarkInfoHeartRate.push(personInfo);                     
                         personInfos.push(personInfo);
                        
                         thisComponent.allMarkInfoHeartRate.push(personInfo1);                     
                         personInfos.push(personInfo1);
                    }
                }
            }

            //console.log("=============================",thisComponent.cycleInterval)
            //console.log(personInfos);
             // 引擎初始化参数
             let initParam ={
                container:"container",  // 容器div id
                dev:thisComponent.IsOpenDebug, // 开发者模式  默认false
                interval:thisComponent.cycleInterval/1000,           // 定位周期
                heatMapColors:["#FFFF00","#FFA500","#FF0000"], // 定义热力图颜色分布
                zoomMax:1000,//default 2200
                monitor:1,//是否开启地图不动人动功能
                externalModels:[        // 外部自定义模型
                  {path:"location2.glb",scale:thisComponent.peopleModelScale,type:"location2"},
                  {path:"location3.glb",scale:thisComponent.peopleModelScale,type:"location3"},
                  {path:"location4.glb",scale:thisComponent.peopleModelScale,type:"location4"},
                  {path:"location5.glb",scale:thisComponent.peopleModelScale,type:"location5"},
                  {path:"location6.glb",scale:thisComponent.peopleModelScale,type:"location6"},
                  {path:"location12.glb",scale:thisComponent.peopleModelScale,type:"location12"},
                  {path:"camera.glb",scale:0.3,type:"location7"},                 
                ],
                personInfos:personInfos // 人员标签
              }              
              // 初始化引擎
              this.THREE_APP3D.initEngineContainer(initParam,function(res:any){
                console.log(res);
                thisComponent.loadingPercent = 100;
                thisComponent.showLoading = true;                
                //初始化完成
                res.data.forEach(item => {
                    if (item.map==0) {
                        thisComponent.my_model_px_switch.push({
                            "modelNum": item.map,
                            "pxNum": item.map
                        });
                        thisComponent.aTile_list.push({
                            "id": item.map,
                            "label": thisComponent.currentSelectedModelName,
                            "show": true,
                            "code": item.map
                        });
                    } else {
                        thisComponent.aTile_list.push({
                            "id": item.map,
                            "label": item.name,
                            "show": true,
                            "code": item.map
                        });
                        for (let y = 0; y < item.child.length; y++) {
                            let it = item.child[y];
                            thisComponent.my_model_px_switch.push({
                                "modelNum": it.map,
                                "pxNum": it.map
                            });
                            thisComponent.aTile_list.push({
                                "id": it.map,
                                "label": it.name,
                                "show": true,
                                "code": it.map
                            });
                        }
                    }
                });
              
                thisComponent.aTile_list.sort((a, b) => {   
                    return a.id - b.id;
                })    
                let newTitleList=[];
                if(thisComponent.modelTitleList.length==thisComponent.aTile_list.length){
                    for (let index = 0; index < thisComponent.modelTitleList.length; index++) {
                        const element = thisComponent.modelTitleList[index];
                        for (let index1 = 0; index1 < thisComponent.aTile_list.length; index1++) {
                            const element1 = thisComponent.aTile_list[index1];
                            if(element1.id==element){
                                newTitleList.push(element1);
                            }
                        }
                        
                    }
                    thisComponent.aTile_list=newTitleList;
                }
                           
                for (let index1 = 0; index1 < thisComponent.aTile_list.length; index1++) {
                    const element1 = thisComponent.aTile_list[index1];                    
                    thisComponent.model_listinfos = [
                        ...thisComponent.model_listinfos,
                        {
                            label:element1.label,
                            value: {                               
                                id: element1.id,                              
                                labelName: element1.label,
                            },
                        },
                    ];
                }
                console.log(thisComponent.model_listinfos);
                
                  console.log(thisComponent.aTile_list);
                 
                //   setTimeout(()=>{
                //     thisComponent.THREE_APP3D.topView();
                //    // thisComponent.THREE_APP3D.disableRotate();
                //   },1000)
                
              })
              //场景切换监听
              this.THREE_APP3D.addListener("sceneChange",function(res:any){
                console.log(res);        
                // if(res.data.sceneMap==0){
                //     thisComponent.THREE_APP3D.topView();
                // }else{
                //     thisComponent.THREE_APP3D.resetView();
                // }        
                let model = thisComponent.aTile_list.find(item => item.id === res.data.sceneMap);
                if (model && 'code' in model) {
                    thisComponent.currentModelCode = model.code;
                    thisComponent.currentSelectedModel = model.id;
                    thisComponent.mapScroll(thisComponent.currentSelectedModel);
                    thisComponent.currentSelectedModelName = model.label;    
                    console.log(thisComponent.currentSelectedModelName);  
                    
                    thisComponent.currentSelcetModelInfo={ 
                        label:model.label,
                        value: {
                            id: model.id,                           
                            labelName: model.label,
                        }
                    };
                }
              })
              //单击定位标签监听
              this.THREE_APP3D.addListener("onClickPerson",function(res:any){
                console.log(res);  
                if(res.code==0){
                    // let video = document.getElementById("videoCanvas5") as HTMLCanvasElement;
                    // let cxt = video.getContext("webgl");
                    //  // 清除颜色缓冲区和深度缓冲区
                    //  cxt.clearColor(0.0, 0.0, 0.0, 0.0); // 设置清除颜色为透明
                    //  cxt.clear(cxt.COLOR_BUFFER_BIT | cxt.DEPTH_BUFFER_BIT);
                    //  video = document.getElementById("videoCanvas6") as HTMLCanvasElement;
                    //  cxt = video.getContext("webgl");
                    //  // 清除颜色缓冲区和深度缓冲区
                    //  cxt.clearColor(0.0, 0.0, 0.0, 0.0); // 设置清除颜色为透明
                    //  cxt.clear(cxt.COLOR_BUFFER_BIT | cxt.DEPTH_BUFFER_BIT);
                    //  video = document.getElementById("videoCanvas7") as HTMLCanvasElement;
                    //  cxt = video.getContext("webgl");
                    //  // 清除颜色缓冲区和深度缓冲区
                    //  cxt.clearColor(0.0, 0.0, 0.0, 0.0); // 设置清除颜色为透明
                    //  cxt.clear(cxt.COLOR_BUFFER_BIT | cxt.DEPTH_BUFFER_BIT);
                    //  video = document.getElementById("videoCanvas8") as HTMLCanvasElement;
                    //  cxt = video.getContext("webgl");
                    //  // 清除颜色缓冲区和深度缓冲区
                    //  cxt.clearColor(0.0, 0.0, 0.0, 0.0); // 设置清除颜色为透明
                    //  cxt.clear(cxt.COLOR_BUFFER_BIT | cxt.DEPTH_BUFFER_BIT);                     
                    thisComponent.openNearFourVideo(res.data.id);
                    thisComponent.onShowNearFourVideo(res.data.id);
                }
                
              })
               //获取今天黑名单以及报警人员对应mac
                this.getTodayBlackAndAlarmPerson(); 
               //模型加载进度监听
               this.THREE_APP3D.addListener("loadProgress",function(res:any){
                console.log(res);  
              })
              //人员标签预加载完成监听
              this.THREE_APP3D.addListener("onLabelLoaded",function(res:any){
                console.log(res);  
              })
              //坐标监听
            //   this.THREE_APP3D.addListener("coordinate",function(res:any){
            //     console.log(res);  
            //   })
               //引擎状态监听
               this.THREE_APP3D.addListener("sceneState",function(res:any){
                console.log(res);  
              })
               //热力图点击监听
               this.THREE_APP3D.addListener("heatMapClick",function(res:any){
                console.log(res);  
              })
              //单击自定义模型监听
              thisComponent.THREE_APP3D.addListener('onClickModel', function (res) {                   
                console.log(res);
                if(res.data.id==thisComponent.videoHead||res.data.id==thisComponent.videoHead2||res.data.id==thisComponent.videoHead3||res.id==thisComponent.videoHead4){
                    alert('该视频已经被打开，请更换后重试');
                    return;
                }
                if(thisComponent.dialog_IsShow==false){                           
                    // let video = document.getElementById("videoCanvas1") as HTMLCanvasElement;
                    // let cxt = video.getContext("webgl");
                    //  // 清除颜色缓冲区和深度缓冲区
                    //  cxt.clearColor(0.0, 0.0, 0.0, 0.0); // 设置清除颜色为透明
                    //  cxt.clear(cxt.COLOR_BUFFER_BIT | cxt.DEPTH_BUFFER_BIT);
                    thisComponent.showVideoModel(res.data);
                }else if(thisComponent.dialog_IsShow2==false){
                    // let video = document.getElementById("videoCanvas2") as HTMLCanvasElement;
                    // let cxt = video.getContext("webgl");
                    //  // 清除颜色缓冲区和深度缓冲区
                    //  cxt.clearColor(0.0, 0.0, 0.0, 0.0); // 设置清除颜色为透明
                    //  cxt.clear(cxt.COLOR_BUFFER_BIT | cxt.DEPTH_BUFFER_BIT);
                    thisComponent.showVideoModel2(res.data);
                }else if(thisComponent.dialog_IsShow3==false){
                    // let video = document.getElementById("videoCanvas3") as HTMLCanvasElement;
                    // let cxt = video.getContext("webgl");
                    //  // 清除颜色缓冲区和深度缓冲区
                    //  cxt.clearColor(0.0, 0.0, 0.0, 0.0); // 设置清除颜色为透明
                    //  cxt.clear(cxt.COLOR_BUFFER_BIT | cxt.DEPTH_BUFFER_BIT);
                    thisComponent.showVideoModel3(res.data);
                }else if(thisComponent.dialog_IsShow4==false){
                    // let video = document.getElementById("videoCanvas4") as HTMLCanvasElement;
                    // let cxt = video.getContext("webgl");
                    //  // 清除颜色缓冲区和深度缓冲区
                    //  cxt.clearColor(0.0, 0.0, 0.0, 0.0); // 设置清除颜色为透明
                    //  cxt.clear(cxt.COLOR_BUFFER_BIT | cxt.DEPTH_BUFFER_BIT);
                    thisComponent.showVideoModel4(res.data);
                }else{
                    alert('请关闭一个视频后重试');
                }                    
            });
        }  
    }
    load3dModels(){
        let thisComponent = this; 
        thisComponent.my_model_px_switch=[];
        thisComponent.aTile_list=[];
        ////console.log('cycleInterval:'+thisComponent.cycleInterval);
        if (!this.THREE_APP3D){
            this.THREE_APP3D = new Starter();
            this.THREE_APP3D.initEngineContainer({
                container: 'container',
                basicPath: '../../../assets/EngineFile/src/',  
                setInterpolationInterval: 1000 * 60 * 10,  // 设置计算平滑插值数量周期   默认10分钟计算一次  单位：毫秒
                cycle: thisComponent.cycleInterval,
                turnDistance:3,
                dev: thisComponent.IsOpenDebug
            }, function (res) {
                ////console.log(res);
                thisComponent.THREE_APP3D.interpolationPoints(function (res) {
                    ////console.log(res);
                });
                 //对象初始化成功
                 if (Number(res.length) > 0){
                    thisComponent.right_menu_close = false;
                    thisComponent.left_menu_close = false;
                    thisComponent.bottom_menu_close=false;
                    thisComponent.loadingPercent = 100;
                    thisComponent.showLoading = true;
                    let tile_load = document.getElementsByClassName('tile_load');
                    tile_load[0]['parentNode'].removeChild(tile_load[0]);
                    // if (thisComponent.load_progress) {
                    //     if (thisComponent.loadTimer) {
                    //         clearInterval(thisComponent.loadTimer);
                    //     }
                    //     thisComponent.load_progress['innerText'] = '100';
                    //     let tile_load = document.getElementsByClassName('tile_load');
                    //     tile_load[0]['parentNode'].removeChild(tile_load[0]);
                    // }    
                    //初始化完成
                    res.forEach(item => {
                        if (item.isFirst) {
                            thisComponent.my_model_px_switch.push({
                                "modelNum": item.mapnum,
                                "pxNum": item.mapnum
                            });
                            thisComponent.aTile_list.push({
                                "id": item.mapnum,
                                "label": thisComponent.currentSelectedModelName,
                                "show": true,
                                "code": item.mapnum
                            });
                        } else {
                            thisComponent.aTile_list.push({
                                "id": item.mapnum,
                                "label": item.cn_name,
                                "show": true,
                                "code": item.mapnum
                            });
                            for (let y = 0; y < item.child.length; y++) {
                                let it = item.child[y];
                                thisComponent.my_model_px_switch.push({
                                    "modelNum": it.mapnum,
                                    "pxNum": it.mapnum
                                });
                                thisComponent.aTile_list.push({
                                    "id": it.mapnum,
                                    "label": it.cn_name,
                                    "show": true,
                                    "code": it.mapnum
                                });
                            }
                        }
                    });
                  
                    thisComponent.aTile_list.sort((a, b) => {   
                        return a.id - b.id;
                    })
                    let newTitleList=[];
                    if(thisComponent.modelTitleList.length==thisComponent.aTile_list.length){
                        for (let index = 0; index < thisComponent.modelTitleList.length; index++) {
                            const element = thisComponent.modelTitleList[index];
                            for (let index1 = 0; index1 < thisComponent.aTile_list.length; index1++) {
                                const element1 = thisComponent.aTile_list[index1];
                                if(element1.id==element){
                                    newTitleList.push(element1);
                                }
                            }
                            
                        }
                        thisComponent.aTile_list=newTitleList;
                    }
                   
                      console.log(thisComponent.aTile_list);
                    thisComponent.THREE_APP3D.addListener("sceneChange", function (res) {
                        ////console.log(res);
                        ////console.log(thisComponent.aTile_list);
                        let model = thisComponent.aTile_list.find(item => item.id === res.mapNum);
                        if (model && 'code' in model) {
                            thisComponent.currentModelCode = model.code;
                            thisComponent.currentSelectedModel = model.id;
                            thisComponent.mapScroll(thisComponent.currentSelectedModel);
                            thisComponent.currentSelectedModelName = model.label;
                            console.log(thisComponent.currentSelectedModel);
                        }
                    })
                    thisComponent.THREE_APP3D.addListener('onClickPerson', function (res) {                   
                        console.log(res);
                        if(res.id==thisComponent.videoHead||res.id==thisComponent.videoHead2||res.id==thisComponent.videoHead3||res.id==thisComponent.videoHead4){
                            alert('该视频已经被打开，请更换后重试');
                            return;
                        }
                        if(thisComponent.dialog_IsShow==false){                           
                            let video = document.getElementById("videoCanvas1") as HTMLCanvasElement;
                            let cxt = video.getContext("webgl");
                             // 清除颜色缓冲区和深度缓冲区
                             cxt.clearColor(0.0, 0.0, 0.0, 0.0); // 设置清除颜色为透明
                             cxt.clear(cxt.COLOR_BUFFER_BIT | cxt.DEPTH_BUFFER_BIT);
                            thisComponent.showVideoModel(res);
                        }else if(thisComponent.dialog_IsShow2==false){
                            let video = document.getElementById("videoCanvas2") as HTMLCanvasElement;
                            let cxt = video.getContext("webgl");
                             // 清除颜色缓冲区和深度缓冲区
                             cxt.clearColor(0.0, 0.0, 0.0, 0.0); // 设置清除颜色为透明
                             cxt.clear(cxt.COLOR_BUFFER_BIT | cxt.DEPTH_BUFFER_BIT);
                            thisComponent.showVideoModel2(res);
                        }else if(thisComponent.dialog_IsShow3==false){
                            let video = document.getElementById("videoCanvas3") as HTMLCanvasElement;
                            let cxt = video.getContext("webgl");
                             // 清除颜色缓冲区和深度缓冲区
                             cxt.clearColor(0.0, 0.0, 0.0, 0.0); // 设置清除颜色为透明
                             cxt.clear(cxt.COLOR_BUFFER_BIT | cxt.DEPTH_BUFFER_BIT);
                            thisComponent.showVideoModel3(res);
                        }else if(thisComponent.dialog_IsShow4==false){
                            let video = document.getElementById("videoCanvas4") as HTMLCanvasElement;
                            let cxt = video.getContext("webgl");
                             // 清除颜色缓冲区和深度缓冲区
                             cxt.clearColor(0.0, 0.0, 0.0, 0.0); // 设置清除颜色为透明
                             cxt.clear(cxt.COLOR_BUFFER_BIT | cxt.DEPTH_BUFFER_BIT);
                            thisComponent.showVideoModel4(res);
                        }else{
                            alert('请关闭一个视频后重试');
                        }                       
                    });
                    ////console.log(thisComponent.markerTreeData[0]);
                    let allPersonsGroupArr = thisComponent.markerTreeData[0].children;
                    ////console.log(allPersonsGroupArr);
                    thisComponent.allMarkInfoHeartRate=[];
                    for (let i = 0; i < allPersonsGroupArr.length; i++) {
                        let group = allPersonsGroupArr[i].children;
                        for (let z = 0; z < group.length; z++) {
                            let persons = group[z].children;
                            for (let y = 0; y < persons.length; y++) {
                                let person = persons[y].data.locationMaker;
                                let p_department = persons[y].data.original;
                                let p_name = person.name;
                                let p_sex = person.sex === 0 ? "男" : "女";
                                let p_phone = person.phoneNum;
                                let p_id = person.identifyID;
                                let p_typeOfWork = person.workType;
                                let p_avatar = person.imgUrl;
                                let personInfo = {
                                    id: p_id,   //定位人员的id  
                                    avatar: AppConsts.remoteServiceBaseUrl + p_avatar, // 头像路径
                                    heightOffset: 80,
                                    info: [
                                        { k: "mac", v: p_id },
                                        { k: "姓名", v: p_name },
                                        { k: "性别", v: p_sex },
                                        { k: "电话", v: p_phone },
                                        { k: "部门", v: p_department,lineHeightOffset:20 },
                                        { k: "类别", v: p_typeOfWork },
                                       // { k: "距离", v: '0.00'+'m',lineHeightOffset:20 },
                                        //{ k: "耗时", v: '0.00'+'s',lineHeightOffset:20 },
                                    ]
                                };
                                thisComponent.allMarkInfoHeartRate.push(personInfo);
                               // ////console.log(personInfo);
                                thisComponent.THREE_APP3D.setPersonInfo(personInfo);
                            }
                        }
                    }
                    //三维加载完成后 获取设备wifi位置 并显示
                    // thisComponent._ZH_WifiInfoServiceProxy
                    // .getAll(
                    //     '', 
                    //     '',
                    //     0,
                    //     1000
                    // )
                    // .subscribe((result) => {
                    //     ////console.log(result);
                    //     thisComponent.AllWifiInfo=[];
                    //     thisComponent.onlineWifis=[];
                    //     thisComponent.AllWifiInfo=result.items;
                    //     ////console.log(thisComponent.AllWifiInfo);
                    //     for (let y = 0; y < thisComponent.AllWifiInfo.length; y++) {
                    //         let person = thisComponent.AllWifiInfo[y];                           
                    //         let p_name = person.deviceName;   
                    //         let p_id = person.deviceMac;                         
                    //         let personInfo = {
                    //             id: p_id,   //定位人员的id 
                    //             avatar: '', // 头像路径
                    //             info: [
                    //                 { k: "mac", v: p_id },
                    //                 { k: "名称", v: p_name },
                    //                 { k: "SSID", v: person.ssid },
                    //                 { k: "RSSI", v: person.signalIntension },
                    //                 { k: "信道", v: person.channel },
                    //                 { k: "备注", v: person.remake }]
                    //         };                           
                    //        // ////console.log(personInfo);
                    //         thisComponent.THREE_APP3D.setPersonInfo(personInfo);
                    //         if (person.devicePointGeojsonStr) {                              
                    //             let regionGeo = JSON.parse(person.devicePointGeojsonStr);
                    //             //regionGeo['geometry']['coordinates'] = thisComponent.correctRegionY(regionGeo['geometry']['coordinates']);
                    //             // let feature = geojson.readFeature(JSON.stringify(regionGeo));
                    //             ////console.log(regionGeo['geometry']['coordinates']);
                    //             ////console.log(parseInt(regionGeo['geometry']['coordinates'][0]));
                    //             ////console.log(parseInt(regionGeo['geometry']['coordinates'][1]));
                    //             let deviceType="location5";
                    //             if(person.shapeSetting=='1'){
                    //                 if(person.colorSetting=='1'){
                    //                     deviceType="location5";
                    //                 }else if(person.colorSetting=='2'){
                    //                     deviceType="location6";
                    //                 }
                    //             }else if(person.shapeSetting=='2'){
                    //                 if(person.colorSetting=='1'){
                    //                     deviceType="location7";
                    //                 }else if(person.colorSetting=='2'){
                    //                     deviceType="location8";
                    //                 }
                    //             }
                               
                    //             let  pointObj = {
                    //                 id: p_id,
                    //                 type: deviceType,
                    //                 points: [{ x: parseInt(regionGeo['geometry']['coordinates'][0]), y: parseInt(regionGeo['geometry']['coordinates'][1]) }],
                    //                 height: 0,
                    //                 map: person.mapCode-1,
                    //                 connect: false
                    //             };     
                    //             ////console.log(pointObj);                 
                    //             thisComponent.THREE_APP3D.setPoints(pointObj); 
                               
                    //             let marker = {id: p_id, name: p_name,mapcode:person.mapCode-1};
                    //             thisComponent.onlineWifis.push(marker);                                
                    //         }
                            
                    //     }
                    // });
                    
                 }              
               
            });
        }
        // thisComponent.video_App = new VideoStarter();
        // thisComponent.video_App.initVideo({
        //     videoId:'videoCanvas' 
        // });
        
    }
    //获取AStar算法对应数组
    getAStarData(){
        const _this=this;
        _this.g_map2d=[];
        this._aStarDataService
        .getAllLIst()
        .subscribe(
            (result: AStarDataForViewDto[]) => {
                if (result) {                   
                    ////console.log(result);                    
                    result.forEach(element => {
                        //x y
                        var map2d = Array2D(element.byteYLength,element.byteXLength);
                        var astarinfo=element.aStarDataInfo;
                        for(var i=0;i<element.byteXLength;i++){
                            for(var j=0;j<element.byteYLength;j++){
                                map2d.data[j][i]=Number(astarinfo.slice(0,1));
                                astarinfo=astarinfo.slice(1);
                            }
                        }
                        map2d.showArray2D();
                        _this.g_map2d.push({
                            datainfo:element.aStarDataInfo,
                            gridSize:element.gridSize,
                            mapCode:element.mapCode,
                            byteYLength:element.byteYLength,
                            byteXLength:element.byteXLength
                        });
                    });
                }
            })
    };
    // 获取访客在线情况
    getTodayCurrentCustomer() {
        let self = this;
        this._dataViewService.getCustomerTodayInfo().subscribe((result) => {
           // console.log(result.todayAlarmCount);
            self.TodayCurrentCustomer=result;
        });
    }
    // 获取休眠标签
    getDormatMarker(checked: boolean) {
        let self = this;
        this._servicesHomeService.getSleepRealDataList().subscribe((result) => {
            self.dormatMarkers = result['values'];
             ////console.log(result);
            result['values'].forEach((element) => {
                if (!checked) {
                    if (self.poiFeature) {
                        if (self.poiFeature.getId() === element['macAddr']) {
                            self.cancelYanKong();
                        }
                    }
                    self.offlineMarkerLocation(element['macAddr'], false);
                } else {
                    self.dealMarkerLocation(element, true);
                }
            });
        });
    }
    // 获取休眠标签
    getSleepingMarker() {
        let self = this;
        this._servicesHomeService.getSleepRealDataList().subscribe((result) => {
            self.dormatMarkers = result['values'];
            //  ////console.log(result);
            //  ////console.log(result['values']); 
              //休眠设置
              self.dormatMarkers.forEach((element) => {
                let macAddr=element['macAddr'];
                let markerTreeNode = self._olmapService.findTreeNodeRecursive(
                    self.markerTreeData[0],
                    macAddr.substring(3),
                    PTreeFindIdType.MacID
                );  
                if (markerTreeNode){
                    // ////console.log(markerTreeNode.data['memberSleeping']);
                    if(markerTreeNode.data['memberDianliang']){
                        markerTreeNode.data['memberSleeping'] = 1;
                    }                    
                }  
            }); 
                
        });
    }
    onChartInit(event: any, type: number) {
        if (type === 1) {
            this.echartsIntance = event;
        } else if (type === 2) {
            this.gChartsIntance = event;
        } else if (type === 4) {
            this.echartsDepartmentInstance = event;
        } else if (type === 5) {
            this.aChartsInstance = event;
        } else if (type === 6) {
            this.alarmChartsInstance = event;
        } else if (type === 7) {
            this.lAlarmChartsInstance = event;
        } else if (type === 3) {
            this.lChartsInstance = event;
        }
    }
    // 过滤默认的日期显示格式
    formatDateTime(date: string) {
        let reg = RegExp(/1970|1969/);
        if (reg.exec(date)) {
            return '--';
        }
        return date;
    }
    getRealMarker() {
        // 清楚所有已经绘制的标签          
        let self = this;
        self.AllMarkOrg=[];
        this._servicesHomeService
            .getRealMarkerLocatoin()
            .subscribe((result) => {
                //////console.log(result);
                for (let i = 0; i < result['values'].length; i++) {                   
                    let macAddr = result['values'][i].macAddr.substring(3);  
                    let power=result['values'][i].location.dianLiang;                 
                    self.AllMarkOrg.push({"mac":macAddr,"power":power});
                    //self.dealMarkerLocation(result['values'][i], true);
                }
                //////console.log(JSON.stringify(self.AllMarkOrg));   
            });    
                
    }
    
    // 离线
    offlineMarkerLocation(mac: string, isDormat?: boolean) {
        let macAddr = mac.substring(3);      
        let self = this;
        let markerTreeNode = self._olmapService.findTreeNodeRecursive(
            self.markerTreeData[0],
            macAddr,
            PTreeFindIdType.MacID
        );
        for (let i = 0; i < this.onlineMarkers.length; i++) {
            if (this.onlineMarkers[i]['id'] === macAddr) {
                this.onlineMarkers.splice(i, 1);
                self.newOriginalMarker = [];
                if(self.Is3DDisplay==true){
                    ////console.log('下线：'+macAddr);
                    self.THREE_APP3D.offline({id: macAddr},function(res){                                       
                    });
                    if(self.SwitchZongtuFlag)
                    {                         
                        self.THREE_APP3D.offline({id: 'mac'+macAddr},function(res){                                       
                        });
                    } 
                }else{
                    self.THREE_APP.OffLine({id: macAddr});
                }                
                if(self.displayOriMarker)
                {
                    //console.log(macAddr);
                    self.menuTree.offLine({mac:macAddr});
                    self.lixianshuzu.push(macAddr);
                }  
                if(self.Is3DDisplay==true){
                    //console.log('下线：'+'mac'+macAddr);
                    self.THREE_APP3D.offline({id: 'mac'+macAddr},function(res){                                       
                    });
                    if(self.SwitchZongtuFlag)
                    {                         
                        self.THREE_APP3D.offline({id: 'mac'+macAddr},function(res){                                       
                        });
                    } 
                }else{
                    self.THREE_APP.OffLine({id: 'mac'+macAddr});
                }  
                break;
            }
        }
        for (let i = 0; i < this.AllMarkOrg1.length; i++) {
            if (this.AllMarkOrg1[i]['id'] === macAddr) {
                this.AllMarkOrg1.splice(i, 1);               
                break;
            }
        }
        // 判断是否严控，离线后清除严控缓存
        if (self.yankongMember) {                
            if(self.yankongMember['locationMaker']&&
            self.yankongMember['locationMaker']['identifyID']&&
            self.yankongMember['locationMaker']['identifyID']===macAddr)
            {                  
                self.modelOperates[self.modelOperates.length-1]['checked']=false;
                self.cacelContronl();                        
            }
        }
        if (markerTreeNode) {
        // 设置电量离线
        markerTreeNode.data['memberDianliang'] = null;
        markerTreeNode.data['memberSleeping'] = null;
        let parentTree: any, tParentTree: any, fParentTree: any;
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
        // this.p.offLine({mac:"mac"+mac});      
        // if(this.SwitchZongtuFlag)
        // {
        //     let macAddr = mac;
        //     let currentFeat = this.onlineMarkers.find(item => item.id === macAddr);            
        //     let self = this;
        //     if (currentFeat !== -1 && self.markerTreeData && self.markerTreeData[0]) {
        //         let markerTreeNode = self._olmapService.findTreeNodeRecursive(
        //             self.markerTreeData[0],
        //             macAddr,
        //             PTreeFindIdType.MacID
        //         );
        //         for (let i = 0; i < this.onlineMarkers.length; i++) {
        //             if (this.onlineMarkers[i]['id'] === macAddr) {
        //                 this.onlineMarkers.splice(i, 1);
        //                 self.newOriginalMarker = [];
        //                 self.THREE_APP.OffLine({id: macAddr});
        //                 break;
        //             }
        //         }                
        //         if (markerTreeNode  && !isDormat) {
        //             // 设置电量离线
        //             markerTreeNode.data['memberDianliang'] = null;
        //             let parentTree: any, tParentTree: any, fParentTree: any;
        //             let originalTree = self.expansionTreeData(self.markerTreeData);
        //             originalTree = self.setTreeInfo(originalTree);
        //             parentTree = originalTree.find(
        //                 (item) => item['id'] === markerTreeNode['data']['parentId']
        //             );
        //             let treeLabel = `${parentTree['displayName']}(${parentTree['onlineNum']}/${parentTree['totalNum']})`;
        //             let markerParentTreeNode = self._olmapService.findTreeNodeByID(
        //                 self.markerTreeData[0],
        //                 markerTreeNode.data.parentId
        //             );
        //             markerParentTreeNode['label'] = treeLabel;
        //             let tParentTreeNode = self._olmapService.findTreeNodeByID(
        //                 self.markerTreeData[0],
        //                 markerParentTreeNode.data.parentId
        //             );
        //             tParentTree = originalTree.find(
        //                 (item) =>
        //                     item['id'] === markerParentTreeNode['data']['parentId']
        //             );
        //             tParentTreeNode['label'] = `${tParentTree['displayName']}(${tParentTree['onlineNum']}/${tParentTree['totalNum']})`;
        //             let fParentTreeNode = self._olmapService.findTreeNodeByID(
        //                 self.markerTreeData[0],
        //                 tParentTreeNode.data.parentId
        //             );
        //             if (fParentTreeNode) {
        //                 fParentTree = originalTree.find(
        //                     (item) =>
        //                         item['id'] === tParentTreeNode['data']['parentId']
        //                 );
        //                 if (fParentTree) {
        //                     fParentTreeNode['label'] = `${fParentTree['displayName']}(${fParentTree['onlineNum']}/${fParentTree['totalNum']})`;
        //                 }
        //             }
        //             markerParentTreeNode.children.sort(
        //                 self._olmapService.isOnline('memberDianliang')
        //             );
        //         }
        //     }
        // }
        // let macAddr = mac.substring(3);
        // let currentFeat = this.onlineMarkers.find(item => item.id === macAddr);       
        // let self = this;
        // if (currentFeat !== -1 && self.markerTreeData && self.markerTreeData[0]) {
        //     let markerTreeNode = self._olmapService.findTreeNodeRecursive(
        //         self.markerTreeData[0],
        //         macAddr,
        //         PTreeFindIdType.MacID
        //     );
        //     for (let i = 0; i < this.onlineMarkers.length; i++) {
        //         if (this.onlineMarkers[i]['id'] === macAddr) {
        //             this.onlineMarkers.splice(i, 1);
        //             self.newOriginalMarker = [];
        //             self.THREE_APP.OffLine({id: macAddr});
        //             break;
        //         }
        //     }
        //     // 判断是否严控，离线后清除严控缓存
        //     if (self.yankongMember) {                
        //         if(self.yankongMember['locationMaker']&&
        //         self.yankongMember['locationMaker']['identifyID']&&
        //         self.yankongMember['locationMaker']['identifyID']===macAddr)
        //         {                  
        //             self.modelOperates[self.modelOperates.length-1]['checked']=false;
        //             self.cacelContronl();                        
        //         }
        //     }
        //     if (markerTreeNode  && !isDormat) {
        //         // 设置电量离线
        //         markerTreeNode.data['memberDianliang'] = null;
        //         let parentTree: any, tParentTree: any, fParentTree: any;
        //         let originalTree = self.expansionTreeData(self.markerTreeData);
        //         originalTree = self.setTreeInfo(originalTree);
        //         parentTree = originalTree.find(
        //             (item) => item['id'] === markerTreeNode['data']['parentId']
        //         );
        //         let treeLabel = `${parentTree['displayName']}(${parentTree['onlineNum']}/${parentTree['totalNum']})`;
        //         let markerParentTreeNode = self._olmapService.findTreeNodeByID(
        //             self.markerTreeData[0],
        //             markerTreeNode.data.parentId
        //         );
        //         markerParentTreeNode['label'] = treeLabel;
        //         let tParentTreeNode = self._olmapService.findTreeNodeByID(
        //             self.markerTreeData[0],
        //             markerParentTreeNode.data.parentId
        //         );
        //         tParentTree = originalTree.find(
        //             (item) =>
        //                 item['id'] === markerParentTreeNode['data']['parentId']
        //         );
        //         tParentTreeNode['label'] = `${tParentTree['displayName']}(${tParentTree['onlineNum']}/${tParentTree['totalNum']})`;
        //         let fParentTreeNode = self._olmapService.findTreeNodeByID(
        //             self.markerTreeData[0],
        //             tParentTreeNode.data.parentId
        //         );
        //         if (fParentTreeNode) {
        //             fParentTree = originalTree.find(
        //                 (item) =>
        //                     item['id'] === tParentTreeNode['data']['parentId']
        //             );
        //             if (fParentTree) {
        //                 fParentTreeNode['label'] = `${fParentTree['displayName']}(${fParentTree['onlineNum']}/${fParentTree['totalNum']})`;
        //             }
        //         }
        //         markerParentTreeNode.children.sort(
        //             self._olmapService.isOnline('memberDianliang')
        //         );
        //     }
        // }
    }
    
    // 将分图坐标投影成总图
    coordConversion(datalayer: any, coord: any) {
        console.log(datalayer);
        let mapAxis: IMapAxis = {
            leftTopX: datalayer['data']['lMap']['relatedLeftTopX'],
            leftTopY: datalayer['data']['lMap']['relatedLeftTopY'],
            rightBottomX: datalayer['data']['lMap']['relatedpRigthBottomX'],
            rightBottomY: datalayer['data']['lMap']['relatedpRigthBottomY'],
        };
        return this._calcService.GetMasterPoint(
            mapAxis,
            coord,
            datalayer['data']['lMap']['splitType'],
            datalayer['data']['lMap']['width'],
            datalayer['data']['lMap']['height']
        );
    }
    sss=0;
    // 将点位信息绘制到地图上
    dealMarkerLocation(message: any, dormat?: boolean) {       
        message.location = typeof message.location === 'string' ? JSON.parse(message.location) : message.location;
        let thisComponent = this;        
        let isExit = thisComponent.judgMarkerExitOriginal(message.macAddr);
        let MarkInfo=thisComponent.findMarkerParent(message.macAddr);
       
        let geo =
            typeof message.location === 'string'
                ? JSON.parse(message.location)
                : message.location;
        let currentMapCode = parseInt(geo.mapcode);        
        let macAddr = message.macAddr.substring(3);        
        if (isExit) {           
            thisComponent.newOriginalMarker = [];
            let geo = typeof message.location === 'string'
                ? JSON.parse(message.location)
                : message.location;
            let x = parseFloat(geo.x) || 0,
                y = parseFloat(geo.y) || 0;
            let markerTreeNode = thisComponent._olmapService.findTreeNodeRecursive(
                thisComponent.markerTreeData[0],
                macAddr,
                PTreeFindIdType.MacID
            );
            let mapC = parseInt(geo.mapcode);
            let mapCode_=mapC;           
            let markerIconUrl = MarkInfo['imgUrl']
            ? './assets/images' + MarkInfo['imgUrl']
            : thisComponent.markerImageUrl;           
            let pointType='';
            switch(markerIconUrl)
            {
                case './assets/images/R2.png':
                    pointType="type_1";
                    break;
                case './assets/images/People/1/1.png':
                    pointType="type_1";
                    break;
                case './assets/images/People/1/2.png':
                    pointType="type_2";
                    break;
                case './assets/images/People/1/3.png':
                    pointType="type_3";
                    break;
                case './assets/images/People/1/4.png':
                    pointType="type_4";
                    break;
                case './assets/images/People/1/5.png':
                    pointType="type_5";
                    break;
                case './assets/images/People/2/1.png':
                    pointType="type_6";
                    break;
                case './assets/images/People/2/2.png':
                    pointType="type_7";
                    break;
                case './assets/images/People/2/3.png':
                    pointType="type_8";
                    break;
                case './assets/images/People/2/4.png':
                    pointType="type_9";
                    break;
                case './assets/images/People/2/5.png':
                    pointType="type_10";
                    break;
                case './assets/images/People/3/1.png':
                    pointType="type_11";
                    break;
                case './assets/images/People/3/2.png':
                    pointType="type_12";
                    break;
                case './assets/images/People/3/3.png':
                    pointType="type_13";
                    break;
                case './assets/images/People/3/4.png':
                    pointType="type_14";
                    break;
                case './assets/images/People/3/5.png':
                    pointType="type_15";
                    break;
                default:
                    pointType="type_1";
                    break;
            }                      
            let pointObj = {
                map:mapCode_,
                mac:macAddr,
                position:{
                    x:x,
                    y:y
                },
                type:pointType
            } 
            thisComponent.THREE_APP.SetPoint(pointObj); 
            let isF = thisComponent.realMarkerList.find(item => item.id === macAddr);
        if (!isF) {
            thisComponent.realMarkerList.push({
                name: isExit.name,
                id: macAddr,
                mapcode: currentMapCode
            });
        }
        let isF1 = thisComponent.allMarkInfoHeartRate.find(x => x.id == macAddr);
        if (isF1) {
            if (thisComponent.IsOpenHeatRate == true) {  
                //心率信息              
            } else {
                thisComponent.allMarkInfoHeartRate.forEach(element => {
                    if (element.id == macAddr || element.id == 'mac' + macAddr) {
                        ////console.log(element.basicInfo);
                        let obj3 = {
                            id: element.id,
                            showName: element.showName,
                            basicInfo: [
                                { k: element.basicInfo[0].k, v: element.basicInfo[0].v },
                                //{k:element.basicInfo[1].k,v:element.basicInfo[1].v},
                                { k: element.basicInfo[1].k, v: element.basicInfo[1].v },
                                { k: element.basicInfo[2].k, v: (geo.dianLiang)*25 + '%' },
                                { k: element.basicInfo[3].k, v: element.basicInfo[3].v },
                                { k: element.basicInfo[4].k, v: element.basicInfo[4].v },
                            ],
                            avatar: element.avatar,
                            heightOffset: element.heightOffset
                        };
                        ////console.log(obj3);
                        thisComponent.THREE_APP.updatePersonInfoById(obj3);
                    }
                });
            }

        } 
        //加载左侧人员列表
        let isDormat =false;
        // let marker = thisComponent.findMarkerParent(message.macAddr);
        // let markerIconUrl = marker['imgUrl']
        // ? './assets/images' + marker['imgUrl']
        // : thisComponent.markerImageUrl;
       
        const mark = new Feature({
            type: 'icon',
            geometry: new Point([x, y]),
        });
        mark.setId(message.macAddr);
        mark.setStyle((feature) => {
            return thisComponent.styleFunction(
                feature,
                markerIconUrl,
                isDormat
            );
        });
        thisComponent.features.push(mark);
        thisComponent.vectorSource.addFeature(mark);
        // 在线排序
        mark.setProperties({
            mapcode: currentMapCode,
            markname: markerTreeNode.data.locationMaker.name,
            originCoordinate: [x, y],
        });
        if (markerTreeNode) {
            let parentTree: any, tParentTree: any, fParentTree: any;
            // 在线排序                       
            markerTreeNode.data['memberDianliang'] =
                geo.dianLiang < 0 ? 1 : geo.dianLiang;
            markerTreeNode.data['mapcode'] = currentMapCode;
            let originalTree = thisComponent.expansionTreeData(
                thisComponent.markerTreeData
            );
           // //console.log(originalTree);
            originalTree = this.setTreeInfo(originalTree);
            parentTree = originalTree.find(
                (item) =>
                    item['id'] ===
                    markerTreeNode['data']['parentId']
            );
            let treeLabel = `${parentTree['displayName']}(${parentTree['onlineNum']}/${parentTree['totalNum']})`;
            // //console.log(treeLabel)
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
            //人员在线 组织机构中加载        
            // if(thisComponent.displayOriMarker)
            // {
            //     let obj = {
            //         mac:macAddr,
            //         power:geo.dianLiang
            //     }                   
            //     thisComponent.menuTree.setPointMac(obj);                 
            // } 
            //人员在线显示标签
            if(thisComponent.modelOperates[6]['checked']==true)
            {                
                thisComponent.THREE_APP.ShowPersonTag({id:macAddr,name:markerTreeNode.label,color:'red'});
                thisComponent.THREE_APP.ShowPersonTag({id:'mac'+macAddr,name:markerTreeNode.label,color:'red'});
            }            
            //将分图坐标转换到总图上展示   
            if(thisComponent.SwitchZongtuFlag)
            { 
                if (mapCode_ === 0) {
                    thisComponent.THREE_APP.OffLine({id: 'mac'+macAddr});
                } else {
                    let datalayer = thisComponent.layerTreeData[0].children.find(
                        (p) => p.data.lMap.code === mapCode_+1
                    );                   
                    let coord = thisComponent.coordConversion(datalayer, [
                        x,
                        y,
                    ]);
                    x = coord[0];
                    y = coord[1];
                    let pointObj1 = {
                        map:0,
                        mac:"mac"+macAddr,
                        position:{
                            x:x,
                            y:y
                        },
                        type:"type_1"
                    }                  
                   thisComponent.THREE_APP.SetPoint(pointObj1);
                }                  
                
            }        
            
            //在线人数存储
            if (!thisComponent.onlineMarkers.find(item => item.id === macAddr)) {
                let marker = {id: macAddr, name: markerTreeNode.label,mapcode:mapCode_};
                thisComponent.onlineMarkers.push(marker);
            }            
            if (!thisComponent.AllMarkOrg1.find(item => item.id === macAddr)) {
                let marker = {id: macAddr, name: markerTreeNode.label,mapcode:mapCode_,power:geo.dianLiang};
                thisComponent.AllMarkOrg1.push(marker);
            }else{
                for (let i = 0; i < this.AllMarkOrg1.length; i++) {
                    if (this.AllMarkOrg1[i]['id'] === macAddr) {
                        this.AllMarkOrg1.splice(i, 1);               
                        break;
                    }
                }
                let marker = {id: macAddr, name: markerTreeNode.label,mapcode:mapCode_,power:geo.dianLiang};
                thisComponent.AllMarkOrg1.push(marker);
            }
            //转总图后存储
            if(thisComponent.SwitchZongtuFlag)
            {
                if (!thisComponent.onlineMarkers.find(item => item.id === "mac"+macAddr)) {
                    let marker = {id: "mac"+macAddr, name: markerTreeNode.label,mapcode:0};
                    thisComponent.onlineMarkers.push(marker);
                }
            }
        }
    }
    showZongtuFuc(mapCode_,macAddr,x,y,deviceType){
        let thisComponent=this;
        if(thisComponent.SwitchZongtuFlag)
            { 
                if (mapCode_ === 0) {
                    thisComponent.THREE_APP3D.offline({id: 'mac'+macAddr},function(res){                                       
                    });
                } else {
                    console.log(thisComponent.layerTreeData[0].children);
                    console.log(mapCode_);
                    let datalayer = thisComponent.layerTreeData[0].children.find(
                        (p) => p.data.lMap.code === mapCode_+1
                    );                   
                    let coord = thisComponent.coordConversion(datalayer, [
                        x,
                        y,
                    ]);
                    x = coord[0];
                    y = coord[1];                     
                    let pointObj = {
                        id: "mac"+macAddr,
                        type: deviceType,
                        points: [{ x: x, y: y }],
                        height: 0,
                        map: 0,
                        connect: false
                    };            
                    this.THREE_APP3D.setPoints(pointObj);
                }                  
                
            }     
    }
   
    // 将点位信息绘制到地图上
    dealMarkerLocation3D(message: any, dormat?: boolean) {
      
        let modelHeight=0.3;      
     
        message.location = typeof message.location === 'string' ? JSON.parse(message.location) : message.location;
        let thisComponent = this;      
        let isExit = thisComponent.judgMarkerExitOriginal(message.macAddr);
        // let MarkInfo=thisComponent.findMarkerParent(message.macAddr);
        let markInfoContainsColor=thisComponent.findMarkerInfo(message.macAddr.substring(3));
        let distanceInfo= message.location.DistanceNumber;
        let OperationTime= message.location.OperationTime;
        //console.log( message.location);
        //console.log(distanceInfo);
        //console.log(OperationTime);
        // console.log(markInfoContainsColor);
        let deviceType="location2";
        if(markInfoContainsColor!=undefined){
            if(markInfoContainsColor['shapeSetting']=='1'){
                if(markInfoContainsColor['colorSetting']=='1'){
                    deviceType="location2";
                }else if(markInfoContainsColor['colorSetting']=='2'){
                    deviceType="location3";
                }
            }else if(markInfoContainsColor['shapeSetting']=='2'){
                if(markInfoContainsColor['colorSetting']=='1'){
                    deviceType="location4";
                }else if(markInfoContainsColor['colorSetting']=='2'){
                    deviceType="location5";
                }
            }
        } 
        let geo =
            typeof message.location === 'string'
                ? JSON.parse(message.location)
                : message.location;
        let currentMapCode = parseInt(geo.MapCode) - 1;
        
        let macAddr1 = message.macAddr.substring(3);        
        if (isExit) {
           
            thisComponent.newOriginalMarker = [];
            let geo = typeof message.location === 'string'
                ? JSON.parse(message.location)
                : message.location;
            let x1 = parseFloat(geo.DataX) || 0,
                y1 = parseFloat(geo.DataY) || 0,
                z1 = parseFloat(geo.DataZ) || 0;                
            let markerTreeNode = thisComponent._olmapService.findTreeNodeRecursive(
                thisComponent.markerTreeData[0],
                macAddr1,
                PTreeFindIdType.MacID
            );
            let mapC = parseInt(geo.MapCode);
            let mapCode_1;   
                
            for (let i = 0; i < thisComponent.my_model_px_switch.length; i++) {
                if (thisComponent.my_model_px_switch[i].pxNum == mapC) {
                    mapCode_1 = thisComponent.my_model_px_switch[i].modelNum;
                    //MacInMapName = thisComponent.aTile_list.find(item => item.code == mapCode_).label;
                    break;
                }
            }
            let data={
                mapCode_:mapCode_1,
                x:x1,
                y:y1,
                macAddr:macAddr1,
                IsJump:geo.IsJump,
                AllMarks:geo.AllMarks,
                g_map2d:this.g_map2d
             };
             let x = data.x;
            let y = data.y;
            let macAddr = data.macAddr;
            let astarinfo = data.g_map2d;
            let IsJump=data.IsJump;
            let mapCode_=data.mapCode_;
            let AllMarks=data.AllMarks;
            // let g_map2d = []; // A星算法数组
           
            if (this.g_map2d_section.length != astarinfo.length) {                
                astarinfo.forEach(element => {
                    var map2d = Array2D(element.byteYLength, element.byteXLength);
                    var astarinfo = element.datainfo;
                    for (var i = 0; i < element.byteXLength; i++) {
                        for (var j = 0; j < element.byteYLength; j++) {
                            map2d.data[j][i] = Number(astarinfo.slice(0, 1));
                            astarinfo = astarinfo.slice(1);
                        }
                    }           
                    this.g_map2d_section.push({
                        datainfo: map2d,
                        gridSize: element.gridSize,
                        mapCode: element.mapCode,
                        byteYLength: element.byteYLength,
                        byteXLength: element.byteXLength
                    });
                })
            }
            let min1 = 0;
            let max1 = 256;
            let min2 = -2.1;
            let max2 = 1.01;
            let locationInfo = this.heightScale.split('|'); 
            min1=parseFloat(locationInfo[0]);
            max1=parseFloat(locationInfo[1]);
            min2=parseFloat(locationInfo[2]);
            max2=parseFloat(locationInfo[3]);
          
            // 线性映射公式
            const mappedValue = min2 + (z1 - min1) * (max2 - min2) / (max1 - min1);
            //前台A星算法逻辑
            if (this.g_map2d_section.length == 0) {
                //不存在A星算法数组 发什么数据显示什么数据        
                let pointObj = {
                    id: macAddr,
                    type: deviceType,
                    points: [{ x: x, y: y }],
                    height: mappedValue,
                    map: mapCode_,
                    connect: true
                };
                if (IsJump) {
                    pointObj = {
                        id: macAddr,
                        type: deviceType,
                        points: [{ x: x, y: y }],
                        height: mappedValue,
                        map: mapCode_,
                        connect: false
                    };
                }
                ////console.log(JSON.stringify(pointObj));
                // 传入人员位置信息接口  
                //3.worker线程以消息的方式将结果通知主线程
                //this.postMessage(pointObj);
                console.log(JSON.stringify(pointObj));
                this.showZongtuFuc(pointObj.map,pointObj.id,pointObj.points[0].x,pointObj.points[0].y,pointObj.type);
                this.THREE_APP3D.setPoints(pointObj);
            } else {
                
                //存在A星算法数组 判断是否有该图数组
                var containFlag = false;
                var datainfo = null;
                var gridSize = null;
                var byteYLength = null;
                var byteXLength = null;
                this.g_map2d_section.forEach(element => {                   
                    if (element.mapCode == mapCode_) {
                        containFlag = true;
                        datainfo = element.datainfo;
                        gridSize = element.gridSize;
                        byteYLength = element.byteYLength;
                        byteXLength = element.byteXLength;
                    }
                });               
                if (containFlag) {                 
                    //A星算法存在该图数组
                    var currentPosition = GetCurrentPOsition(x, y, gridSize);//获取当前数组坐标                  
                    //判断该点是否为模型
                    if (datainfo.data[currentPosition.x][currentPosition.y] == 1) {
                        //该点为模型
                        var resultCurrentPoint = GetRightPosition(datainfo, currentPosition.x, currentPosition.y, byteYLength, byteXLength);
                        ////console.log(resultCurrentPoint);
                        //判断是否需要跳转
                        if (IsJump) {
                            let pointObj = {
                                id: macAddr,
                                type: deviceType,
                                points: [{ x: resultCurrentPoint.x * gridSize + gridSize / 2, y: resultCurrentPoint.y * gridSize + gridSize / 2 }],
                                height: modelHeight,
                                map: mapCode_,
                                connect: false//不平滑
                            };
                        // //console.log(JSON.stringify(pointObj));
                            //3.worker线程以消息的方式将结果通知主线程
                            //console.log(JSON.stringify(pointObj));
                            this.showZongtuFuc(pointObj.map,pointObj.id,pointObj.points[0].x,pointObj.points[0].y,pointObj.type);
                            this.THREE_APP3D.setPoints(pointObj);
                        } else {
                            if (AllMarks != null) {
                                if (AllMarks[0].mapcode == mapCode_) {
                                    var prePosition = GetCurrentPOsition(AllMarks[0].loc_x, AllMarks[0].loc_y, gridSize);//获取上一点数组坐标 同一张图
                                    //console.log(prePosition);
                                    let isF = thisComponent.JumpPersonInfo.find(item => item.id === macAddr);
                                    if(isF){
                                        for (let i = 0; i < thisComponent.JumpPersonInfo.length; i++){
                                            if(thisComponent.JumpPersonInfo[i].id==macAddr){
                                                prePosition.x=thisComponent.JumpPersonInfo[i].prePositionX;   
                                                prePosition.y=thisComponent.JumpPersonInfo[i].prePositionY;                                
                                            }
                                        }
                                        //console.log(prePosition);
                                    }
                                    //判断上一点是否为模型
                                    if (datainfo.data[prePosition.x][prePosition.y] == 1) {
                                        //该点为模型
                                        prePosition = GetRightPosition(datainfo, prePosition.x, prePosition.y, byteYLength, byteXLength);
                                    }
                                    //判断两点间是否存在模型
                                    var calresult = Calculate(prePosition.x * gridSize + gridSize / 2, byteXLength * gridSize - prePosition.y * gridSize + gridSize / 2, resultCurrentPoint.x * gridSize + gridSize / 2, byteXLength * gridSize - resultCurrentPoint.y * gridSize + gridSize / 2);
                                    var IsExitModel = false;
                                // //console.log(calresult.kvalue + " " + calresult.bvalue);
                                    if (calresult.kvalue != -1 && calresult.bvalue != -1) {
                                        if (prePosition.x * gridSize + gridSize / 2 < resultCurrentPoint.x * gridSize + gridSize / 2) {
                                            var oX = prePosition.x * gridSize + gridSize / 2;
                                            while (resultCurrentPoint.x * gridSize + gridSize / 2 > oX) {
                                                oX = oX + 1;
                                                var oy = byteXLength * gridSize - Math.trunc(calresult.kvalue * oX + calresult.bvalue);
                                                var geoPos = GetCurrentPOsition(oX, oy, gridSize);
                                                if (datainfo.data[geoPos.x][geoPos.y] == 1) {
                                                    IsExitModel = true;
                                                    break;
                                                }
                                            }
                                        } else {
                                            var oX = resultCurrentPoint.x * gridSize + gridSize / 2;
                                            while (prePosition.x * gridSize + gridSize / 2 > oX) {
                                                oX = oX + 1;
                                                var oy = byteXLength * gridSize - Math.trunc(calresult.kvalue * oX + calresult.bvalue);
                                                var geoPos = GetCurrentPOsition(oX, oy, gridSize);
                                                if (datainfo.data[geoPos.x][geoPos.y] == 1) {
                                                    IsExitModel = true;
                                                    break;
                                                }
                                            }
                                        }
                                    } else {
                                        IsExitModel = true;
                                    }
                                    if (IsExitModel) {
                                        //两点间存在模型 使用A星算法
                                        //使用A星算法
                                        var aStar = AStar(datainfo, Point1(prePosition.x, prePosition.y), Point1(resultCurrentPoint.x, resultCurrentPoint.y));
                                    //  //console.log(prePosition.x + " " + prePosition.y + " " + resultCurrentPoint.x + " " + resultCurrentPoint.y);
                                        var pathList = aStar.start();
                                        let points = [];
                                       // console.log(pathList);
                                        if(pathList == null){
                                            let pointObj = {
                                                id: macAddr,
                                                type: deviceType,
                                                points: [{ x: resultCurrentPoint.x * gridSize + gridSize / 2, y: resultCurrentPoint.y * gridSize + gridSize / 2 }],
                                                height: modelHeight,
                                                map: mapCode_,
                                                connect: false//不平滑
                                            };
                                            //console.log(JSON.stringify(pointObj));
                                            this.showZongtuFuc(pointObj.map,pointObj.id,pointObj.points[0].x,pointObj.points[0].y,pointObj.type);
                                            this.THREE_APP3D.setPoints(pointObj);
                                        }else{
                                            if (pathList.length == 0 || pathList.length > 15) {
                                                let pointObj = {
                                                    id: macAddr,
                                                    type: deviceType,
                                                    points: [{ x: resultCurrentPoint.x * gridSize + gridSize / 2, y: resultCurrentPoint.y * gridSize + gridSize / 2 }],
                                                    height: modelHeight,
                                                    map: mapCode_,
                                                    connect: false//不平滑
                                                };
                                                if(pathList.length > 15){
                                                    ////console.log(thisComponent.JumpPersonInfo);
                                                    let isF = thisComponent.JumpPersonInfo.find(item => item.id === macAddr);
                                                    if(isF){
                                                        for (let i = 0; i < thisComponent.JumpPersonInfo.length; i++){
                                                            if(thisComponent.JumpPersonInfo[i].id==macAddr){
                                                                thisComponent.JumpPersonInfo[i].JumpCount=thisComponent.JumpPersonInfo[i].JumpCount+1;                                                           
                                                                ////console.log(macAddr+':'+thisComponent.JumpPersonInfo[i].JumpCount);
                                                                if(thisComponent.JumpPersonInfo[i].JumpCount>3){
                                                                    this.showZongtuFuc(pointObj.map,pointObj.id,pointObj.points[0].x,pointObj.points[0].y,pointObj.type);
                                                                    this.THREE_APP3D.setPoints(pointObj);
                                                                    thisComponent.JumpPersonInfo[i].JumpCount=0;
                                                                    thisComponent.JumpPersonInfo.splice(i, 1);
                                                                    ////console.log(thisComponent.JumpPersonInfo);
                                                                }
                                                            }
                                                        }
                                                    }else{
                                                        thisComponent.JumpPersonInfo.push({'id':macAddr,'JumpCount':1,'prePositionX':prePosition.x,'prePositionY':prePosition.y});
                                                        ////console.log(thisComponent.JumpPersonInfo);
                                                    }               
                                                }else{
                                                    //console.log(JSON.stringify(pointObj));
                                                    this.showZongtuFuc(pointObj.map,pointObj.id,pointObj.points[0].x,pointObj.points[0].y,pointObj.type);
                                                    this.THREE_APP3D.setPoints(pointObj);
                                                }                                                                         
                                                //////console.log(JSON.stringify(pointObj));
                                                //3.worker线程以消息的方式将结果通知主线程
                                                // this.THREE_APP3D.setPoints(pointObj);
                                            } else {
                                                for (var point2 of pathList) {
                                                    points.push({ x: point2.x * gridSize + gridSize / 2, y: point2.y * gridSize + gridSize / 2 });
                                                }
                                                let pointObj = {
                                                    id: macAddr,
                                                    type: deviceType,
                                                    points: points,
                                                    height: modelHeight,
                                                    map: mapCode_,
                                                    connect: true//平滑
                                                };
                                                let isF = thisComponent.JumpPersonInfo.find(item => item.id === macAddr);
                                                if(isF){
                                                    for (let i = 0; i < thisComponent.JumpPersonInfo.length; i++){
                                                        if(thisComponent.JumpPersonInfo[i].id==macAddr){
                                                            thisComponent.JumpPersonInfo.splice(i, 1);
                                                        }
                                                    }
                                                }
                                                //console.log(JSON.stringify(pointObj));
                                                //////console.log(JSON.stringify(pointObj));
                                                //3.worker线程以消息的方式将结果通知主线程
                                                this.showZongtuFuc(pointObj.map,pointObj.id,pointObj.points[0].x,pointObj.points[0].y,pointObj.type);
                                                this.THREE_APP3D.setPoints(pointObj);
                                            }
                                        }
                                        
                                    } else {
                                        //两点间不存在模型 直接直线移动
                                        let pointObj = {
                                            id: macAddr,
                                            type: deviceType,
                                            points: [{ x: resultCurrentPoint.x * gridSize + gridSize / 2, y: resultCurrentPoint.y * gridSize + gridSize / 2 }],
                                            height: modelHeight,
                                            map: mapCode_,
                                            connect: true//平滑
                                        };
                                        let isF = thisComponent.JumpPersonInfo.find(item => item.id === macAddr);
                                            if(isF){
                                                for (let i = 0; i < thisComponent.JumpPersonInfo.length; i++){
                                                    if(thisComponent.JumpPersonInfo[i].id==macAddr){
                                                        thisComponent.JumpPersonInfo.splice(i, 1);
                                                    }
                                                }
                                            }
                                    // ////console.log(JSON.stringify(pointObj));
                                        //3.worker线程以消息的方式将结果通知主线程
                                        //console.log(JSON.stringify(pointObj));
                                        this.showZongtuFuc(pointObj.map,pointObj.id,pointObj.points[0].x,pointObj.points[0].y,pointObj.type);
                                        this.THREE_APP3D.setPoints(pointObj);
                                    }
                                } else {
                                    //不同地图
                                    let pointObj = {
                                        id: macAddr,
                                        type: deviceType,
                                        points: [{ x: resultCurrentPoint.x * gridSize + gridSize / 2, y: resultCurrentPoint.y * gridSize + gridSize / 2 }],
                                        height: modelHeight,
                                        map: mapCode_,
                                        connect: false//不平滑
                                    };                                    
                                // ////console.log(JSON.stringify(pointObj));
                                    //3.worker线程以消息的方式将结果通知主线程
                                    //console.log(JSON.stringify(pointObj));
                                    this.showZongtuFuc(pointObj.map,pointObj.id,pointObj.points[0].x,pointObj.points[0].y,pointObj.type);
                                    this.THREE_APP3D.setPoints(pointObj);
                                }
                            }
                        }

                    } else {
                        //该点位为正常非模型点位
                        //判断是否需要跳转
                        if (IsJump) {
                            let pointObj = {
                                id: macAddr,
                                type: deviceType,
                                points: [{ x: currentPosition.x * gridSize + gridSize / 2, y: currentPosition.y * gridSize + gridSize / 2 }],
                                height: modelHeight,
                                map: mapCode_,
                                connect: false//不平滑
                            };
                            //////console.log(JSON.stringify(pointObj));
                            //3.worker线程以消息的方式将结果通知主线程
                            // //console.log(JSON.stringify(pointObj));
                            this.showZongtuFuc(pointObj.map,pointObj.id,pointObj.points[0].x,pointObj.points[0].y,pointObj.type);
                            this.THREE_APP3D.setPoints(pointObj);
                        } else {
                            if (AllMarks != null) {
                            // ////console.log(AllMarks[0]);
                                if (AllMarks[0].mapcode == mapCode_) {
                                    var prePosition = GetCurrentPOsition(AllMarks[0].loc_x, AllMarks[0].loc_y, gridSize);//获取上一点数组坐标 同一张图
                                    ////console.log(prePosition);
                                    let isF = thisComponent.JumpPersonInfo.find(item => item.id === macAddr);
                                    if(isF){
                                        for (let i = 0; i < thisComponent.JumpPersonInfo.length; i++){
                                            if(thisComponent.JumpPersonInfo[i].id==macAddr){
                                                prePosition.x=thisComponent.JumpPersonInfo[i].prePositionX;   
                                                prePosition.y=thisComponent.JumpPersonInfo[i].prePositionY;                                
                                            }
                                        }
                                        ////console.log(prePosition);
                                    }
                                    //判断上一点是否为模型
                                    if (datainfo.data[prePosition.x][prePosition.y] == 1) {
                                        //该点为模型
                                        prePosition = GetRightPosition(datainfo, prePosition.x, prePosition.y, byteYLength, byteXLength);
                                    }
                                    //判断两点间是否存在模型
                                    var calresult = Calculate(prePosition.x * gridSize + gridSize / 2, byteXLength * gridSize - prePosition.y * gridSize + gridSize / 2, currentPosition.x * gridSize + gridSize / 2, byteXLength * gridSize - currentPosition.y * gridSize + gridSize / 2);
                                    var IsExitModel = false;
                                // ////console.log(calresult.kvalue + " " + calresult.bvalue);
                                    if (calresult.kvalue != -1 && calresult.bvalue != -1) {
                                        if (prePosition.x * gridSize + gridSize / 2 < currentPosition.x * gridSize + gridSize / 2) {
                                            var oX = prePosition.x * gridSize + gridSize / 2;
                                            while (currentPosition.x * gridSize + gridSize / 2 > oX) {
                                                oX = oX + 1;
                                                var oy = byteXLength * gridSize - Math.trunc(calresult.kvalue * oX + calresult.bvalue);
                                                var geoPos = GetCurrentPOsition(oX, oy, gridSize);
                                                if (datainfo.data[geoPos.x][geoPos.y] == 1) {
                                                    IsExitModel = true;
                                                    break;
                                                }
                                            }
                                        } else {
                                            var oX = currentPosition.x * gridSize + gridSize / 2;
                                            while (prePosition.x * gridSize + gridSize / 2 > oX) {
                                                oX = oX + 1;
                                                var oy = byteXLength * gridSize - Math.trunc(calresult.kvalue * oX + calresult.bvalue);
                                                var geoPos = GetCurrentPOsition(oX, oy, gridSize);
                                                if (datainfo.data[geoPos.x][geoPos.y] == 1) {
                                                    IsExitModel = true;
                                                    break;
                                                }
                                            }
                                        }
                                    } else {
                                        IsExitModel = true;
                                    }
                                    if (IsExitModel) {
                                        //两点间存在模型 使用A星算法
                                        //使用A星算法
                                        var aStar = AStar(datainfo, Point1(prePosition.x, prePosition.y), Point1(currentPosition.x, currentPosition.y));
                                    //  ////console.log(prePosition.x + " " + prePosition.y + " " + currentPosition.x + " " + currentPosition.y);
                                        var pathList = aStar.start();
                                        let points = [];
                                    //   ////console.log(pathList);
                                    if(pathList == null){
                                        let pointObj = {
                                            id: macAddr,
                                            type: deviceType,
                                            points: [{ x: currentPosition.x * gridSize + gridSize / 2, y: currentPosition.y * gridSize + gridSize / 2 }],
                                            height: modelHeight,
                                            map: mapCode_,
                                            connect: false//不平滑
                                        };
                                        //console.log(JSON.stringify(pointObj));
                                        this.showZongtuFuc(pointObj.map,pointObj.id,pointObj.points[0].x,pointObj.points[0].y,pointObj.type);
                                        this.THREE_APP3D.setPoints(pointObj);
                                    }
                                    else{
                                        if (pathList.length == 0 || pathList.length > 15) {
                                            let pointObj = {
                                                id: macAddr,
                                                type: deviceType,
                                                points: [{ x: currentPosition.x * gridSize + gridSize / 2, y: currentPosition.y * gridSize + gridSize / 2 }],
                                                height: modelHeight,
                                                map: mapCode_,
                                                connect: false//不平滑
                                            };
                                            if(pathList.length > 15){
                                                ////console.log(thisComponent.JumpPersonInfo);
                                                let isF = thisComponent.JumpPersonInfo.find(item => item.id === macAddr);
                                                if(isF){
                                                    for (let i = 0; i < thisComponent.JumpPersonInfo.length; i++){
                                                        if(thisComponent.JumpPersonInfo[i].id==macAddr){
                                                            thisComponent.JumpPersonInfo[i].JumpCount=thisComponent.JumpPersonInfo[i].JumpCount+1;
                                                            ////console.log(macAddr+':'+thisComponent.JumpPersonInfo[i].JumpCount);
                                                            if(thisComponent.JumpPersonInfo[i].JumpCount>3){
                                                                this.showZongtuFuc(pointObj.map,pointObj.id,pointObj.points[0].x,pointObj.points[0].y,pointObj.type);
                                                                this.THREE_APP3D.setPoints(pointObj);
                                                                thisComponent.JumpPersonInfo[i].JumpCount=0;
                                                                thisComponent.JumpPersonInfo.splice(i, 1);
                                                            }
                                                        }
                                                    }
                                                }else{
                                                    thisComponent.JumpPersonInfo.push({'id':macAddr,'JumpCount':1,'prePositionX':prePosition.x,'prePositionY':prePosition.y});
                                                    ////console.log(thisComponent.JumpPersonInfo);
                                                }               
                                            }else{
                                                //console.log(JSON.stringify(pointObj));
                                                this.showZongtuFuc(pointObj.map,pointObj.id,pointObj.points[0].x,pointObj.points[0].y,pointObj.type);
                                                this.THREE_APP3D.setPoints(pointObj);
                                            }   
                                        //   ////console.log(JSON.stringify(pointObj));
                                            //3.worker线程以消息的方式将结果通知主线程
                                            // this.THREE_APP3D.setPoints(pointObj);
                                        } else {
                                            for (var point2 of pathList) {
                                                points.push({ x: point2.x * gridSize + gridSize / 2, y: point2.y * gridSize + gridSize / 2 });
                                            }
                                            let pointObj = {
                                                id: macAddr,
                                                type: deviceType,
                                                points: points,
                                                height: modelHeight,
                                                map: mapCode_,
                                                connect: true//平滑
                                            };
                                        //   ////console.log(JSON.stringify(pointObj));
                                            //3.worker线程以消息的方式将结果通知主线程
                                            let isF = thisComponent.JumpPersonInfo.find(item => item.id === macAddr);
                                            if(isF){
                                                for (let i = 0; i < thisComponent.JumpPersonInfo.length; i++){
                                                    if(thisComponent.JumpPersonInfo[i].id==macAddr){
                                                        thisComponent.JumpPersonInfo.splice(i, 1);
                                                    }
                                                }
                                            }
                                            //console.log(JSON.stringify(pointObj));
                                            this.showZongtuFuc(pointObj.map,pointObj.id,pointObj.points[0].x,pointObj.points[0].y,pointObj.type);
                                            this.THREE_APP3D.setPoints(pointObj);
                                        }
                                    }
                                       
                                    } else {                              
                                        //两点间不存在模型
                                        let pointObj = {
                                            id: macAddr,
                                            type: deviceType,
                                            points: [{ x: currentPosition.x * gridSize + gridSize / 2, y: currentPosition.y * gridSize + gridSize / 2 }],
                                            height: modelHeight,
                                            map: mapCode_,
                                            connect: true//平滑
                                        };
                                    // ////console.log(JSON.stringify(pointObj));
                                        //3.worker线程以消息的方式将结果通知主线程
                                        let isF = thisComponent.JumpPersonInfo.find(item => item.id === macAddr);
                                            if(isF){
                                                for (let i = 0; i < thisComponent.JumpPersonInfo.length; i++){
                                                    if(thisComponent.JumpPersonInfo[i].id==macAddr){
                                                        thisComponent.JumpPersonInfo.splice(i, 1);
                                                    }
                                                }
                                            }
                                        //console.log(JSON.stringify(pointObj));
                                        this.showZongtuFuc(pointObj.map,pointObj.id,pointObj.points[0].x,pointObj.points[0].y,pointObj.type);
                                        this.THREE_APP3D.setPoints(pointObj);
                                    }


                                } else {
                                    //不同地图
                                    let pointObj = {
                                        id: macAddr,
                                        type: deviceType,
                                        points: [{ x: currentPosition.x * gridSize + gridSize / 2, y: currentPosition.y * gridSize + gridSize / 2 }],
                                        height: modelHeight,
                                        map: mapCode_,
                                        connect: false//不平滑
                                    };
                                // ////console.log(JSON.stringify(pointObj));
                                        let isF = thisComponent.JumpPersonInfo.find(item => item.id === macAddr);
                                            if(isF){
                                                for (let i = 0; i < thisComponent.JumpPersonInfo.length; i++){
                                                    if(thisComponent.JumpPersonInfo[i].id==macAddr){
                                                        thisComponent.JumpPersonInfo.splice(i, 1);
                                                    }
                                                }
                                            }
                                    //console.log(JSON.stringify(pointObj));
                                    //3.worker线程以消息的方式将结果通知主线程
                                    this.showZongtuFuc(pointObj.map,pointObj.id,pointObj.points[0].x,pointObj.points[0].y,pointObj.type);
                                    this.THREE_APP3D.setPoints(pointObj);
                                }
                            }
                        }
                    }
                } else {
                    let pointObj = {
                        id: macAddr,
                        type: deviceType,
                        points: [{ x: x, y: y }],
                        height: modelHeight,
                        map: mapCode_,
                        connect: true
                    };
                    if (IsJump) {
                        pointObj = {
                            id: macAddr,
                            type: deviceType,
                            points: [{ x: x, y: y }],
                            height: modelHeight,
                            map: mapCode_,
                            connect: false
                        };
                    }
                    // if(pointObj.id=='000000000176'){
                    //     ////console.log(JSON.stringify(pointObj));
                    // }
                    let isF = thisComponent.JumpPersonInfo.find(item => item.id === macAddr);
                    if(isF){
                        for (let i = 0; i < thisComponent.JumpPersonInfo.length; i++){
                            if(thisComponent.JumpPersonInfo[i].id==macAddr){
                                thisComponent.JumpPersonInfo.splice(i, 1);
                            }
                        }
                    }
                    console.log(JSON.stringify(pointObj));
                    //3.worker线程以消息的方式将结果通知主线程
                    this.showZongtuFuc(pointObj.map,pointObj.id,pointObj.points[0].x,pointObj.points[0].y,pointObj.type);
                    this.THREE_APP3D.setPoints(pointObj);
                }
            }            
            
            //  for (let i = 0; i < this.allMarkInfo.length; i++) {
            //     if (this.allMarkInfo[i].p_id == macAddr) {
            //         if (geo.dianLiang == 1) {
            //             this.allMarkInfo[i].p_phone = '25%';
            //         } else if (geo.dianLiang == 2) {
            //             this.allMarkInfo[i].p_phone = '50%';
            //         } else if (geo.dianLiang == 3) {
            //             this.allMarkInfo[i].p_phone = '75%';
            //         } else if (geo.dianLiang == 4) {
            //             this.allMarkInfo[i].p_phone = '100%';
            //         } else {
            //             this.allMarkInfo[i].p_phone = geo.dianLiang + '%';
            //         }

            //         this.THREE_APP3D.UpdatePersonInfoById(this.allMarkInfo[i], function (res) { })
            //         break;
            //     }
            // }  
            // let markerIconUrl = MarkInfo['imgUrl']
            // ? './assets/images' + MarkInfo['imgUrl']
            // : thisComponent.markerImageUrl;            
            // let pointType='';
            // switch(markerIconUrl)
            // {
            //     case './assets/images/R2.png':
            //         pointType="type_1";
            //         break;
            //     case './assets/images/People/1/1.png':
            //         pointType="type_1";
            //         break;
            //     case './assets/images/People/1/2.png':
            //         pointType="type_2";
            //         break;
            //     case './assets/images/People/1/3.png':
            //         pointType="type_3";
            //         break;
            //     case './assets/images/People/1/4.png':
            //         pointType="type_4";
            //         break;
            //     case './assets/images/People/1/5.png':
            //         pointType="type_5";
            //         break;
            //     case './assets/images/People/2/1.png':
            //         pointType="type_6";
            //         break;
            //     case './assets/images/People/2/2.png':
            //         pointType="type_7";
            //         break;
            //     case './assets/images/People/2/3.png':
            //         pointType="type_8";
            //         break;
            //     case './assets/images/People/2/4.png':
            //         pointType="type_9";
            //         break;
            //     case './assets/images/People/2/5.png':
            //         pointType="type_10";
            //         break;
            //     case './assets/images/People/3/1.png':
            //         pointType="type_11";
            //         break;
            //     case './assets/images/People/3/2.png':
            //         pointType="type_12";
            //         break;
            //     case './assets/images/People/3/3.png':
            //         pointType="type_13";
            //         break;
            //     case './assets/images/People/3/4.png':
            //         pointType="type_14";
            //         break;
            //     case './assets/images/People/3/5.png':
            //         pointType="type_15";
            //         break;
            //     default:
            //         pointType="type_1";
            //         break;
            // }          
            // let pointObj = {
            //     id: macAddr,
            //     x,
            //     y,
            //     map: mapCode_,
            //     type:pointType
            // };      
            // //////console.log(pointObj);      
            // thisComponent.THREE_APP3D.SetPoint(pointObj);
            //人员在线 组织机构中加载        
            // if(thisComponent.displayOriMarker)
            // {
            //     let obj = {
            //         mac:macAddr,
            //         power:geo.dianLiang
            //     }                   
            //     thisComponent.menuTree.setPointMac(obj);                 
            // } 
            //更新标签数据
            ////console.log(thisComponent.allMarkInfoHeartRate);
            // thisComponent.allMarkInfoHeartRate.forEach(element => {              
            //     if (element.id == macAddr1 || element.id == 'mac' + macAddr1) {                  
            //         let obj3 = {
            //             id: element.id,
            //             avatar: element.avatar,                              
            //             info: [
            //                 { k: element.info[0].k, v: element.info[0].v },                                    
            //                 { k: element.info[1].k, v: element.info[1].v },
            //                 { k: element.info[2].k, v: element.info[2].v },
            //                 { k: element.info[3].k, v: element.info[3].v },
            //                 { k: element.info[4].k, v: element.info[4].v,lineHeightoffset:40  },
            //                 { k: element.info[5].k, v: element.info[5].v },
            //                // { k: element.info[6].k, v: distanceInfo+'m',lineHeightoffset:40  },
            //                // { k: element.info[7].k, v: OperationTime+'s',lineHeightoffset:40  },
            //             ],                               
            //             heightOffset: element.heightOffset
            //         };
            //         ////console.log(obj3);
            //         thisComponent.THREE_APP3D.setPersonInfo(obj3,function(res){});
            //     }
            // });
            //人员在线显示标签
            if(thisComponent.modelOperates[6]['checked']==true)
            { 
                let marker = {id: macAddr, name: markerTreeNode.label};     
                console.log(marker);          
                thisComponent.THREE_APP3D.showPersonLabel(marker, function (res) {
                    //console.log(res);
                });
            }              
             //在线人数存储
             if (!thisComponent.onlineMarkers.find(item => item.id === macAddr)) {
                //console.log(markerTreeNode);
                let marker = {id: macAddr, name: markerTreeNode.label,mapcode:mapCode_};
                thisComponent.onlineMarkers.push(marker);
            }            
            if (!thisComponent.AllMarkOrg1.find(item => item.id === macAddr)) {
                let marker = {id: macAddr, name: markerTreeNode.label,mapcode:mapCode_,power:geo.dianLiang};
                thisComponent.AllMarkOrg1.push(marker);
            }else{
                for (let i = 0; i < thisComponent.AllMarkOrg1.length; i++) {
                    if (thisComponent.AllMarkOrg1[i]['id'] === macAddr) {
                        thisComponent.AllMarkOrg1.splice(i, 1);               
                        break;
                    }
                }
                let marker = {id: macAddr, name: markerTreeNode.label,mapcode:mapCode_,power:geo.dianLiang};
                thisComponent.AllMarkOrg1.push(marker);
            }
            //转总图后存储
            if(thisComponent.SwitchZongtuFlag)
            {
                if (!thisComponent.onlineMarkers.find(item => item.id === "mac"+macAddr)) {
                    let marker = {id: "mac"+macAddr, name: markerTreeNode.label,mapcode:0};
                    thisComponent.onlineMarkers.push(marker);
                }                
            }
            //加载左侧人员列表
            let isDormat =false;
            let marker = thisComponent.findMarkerParent(message.macAddr);
            // //console.log(marker);
            let markerIconUrl='./assets/images/People/1/2.png';
            if(marker!=undefined){
                markerIconUrl = marker['imgUrl']
                ? './assets/images' + marker['imgUrl']
                : thisComponent.markerImageUrl;
            }
            const mark = new Feature({
                type: 'icon',
                geometry: new Point([x, y]),
            });
            mark.setId(message.macAddr);
            mark.setStyle((feature) => {
                return thisComponent.styleFunction(
                    feature,
                    markerIconUrl,
                    isDormat
                );
            });
            thisComponent.features.push(mark);
            thisComponent.vectorSource.addFeature(mark);
            // 在线排序
            mark.setProperties({
                mapcode: currentMapCode,
                markname: markerTreeNode.data.locationMaker.name,
                originCoordinate: [x, y],
            });
            if (markerTreeNode) {
                let parentTree: any, tParentTree: any, fParentTree: any;
                // 在线排序                       
                markerTreeNode.data['memberDianliang'] =
                    geo.dianLiang < 0 ? 1 : geo.dianLiang;
                markerTreeNode.data['memberSleeping'] = null;
                markerTreeNode.data['mapcode'] = currentMapCode;
                let originalTree = thisComponent.expansionTreeData(
                    thisComponent.markerTreeData
                );
               // ////console.log(originalTree);
                originalTree = this.setTreeInfo(originalTree);
                parentTree = originalTree.find(
                    (item) =>
                        item['id'] ===
                        markerTreeNode['data']['parentId']
                );
                let treeLabel = `${parentTree['displayName']}(${parentTree['onlineNum']}/${parentTree['totalNum']})`;
                // ////console.log(treeLabel)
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
                // // ////console.log(tTreeLabel)
                tParentTreeNode['label'] = tTreeLabel;
                let fParentTreeNode = thisComponent._olmapService.findTreeNodeByID(
                    thisComponent.markerTreeData[0],
                    tParentTreeNode.data.parentId
                );
                if (fParentTreeNode) {
                    // ////console.log(fParentTreeNode)
                    fParentTree = originalTree.find(
                        (item) =>
                            item['id'] ===
                            tParentTreeNode['data']['parentId']
                    );
                    // ////console.log(fParentTree)
                    if (fParentTree) {
                        let fTreeLabel = `${fParentTree['displayName']}(${fParentTree['onlineNum']}/${fParentTree['totalNum']})`;
                        // ////console.log(fTreeLabel)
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
    }
    // 将点位信息绘制到地图上
    dealMarkerLocation3D11(message: any, dormat?: boolean) {
        message.location = typeof message.location === 'string' ? JSON.parse(message.location) : message.location;
        let thisComponent = this;      
        let isExit = thisComponent.judgMarkerExitOriginal(message.macAddr);
        let MarkInfo=thisComponent.findMarkerParent(message.macAddr);
        let geo =
            typeof message.location === 'string'
                ? JSON.parse(message.location)
                : message.location;
        let currentMapCode = parseInt(geo.MapCode) - 1;
        
        let macAddr = message.macAddr.substring(3);
        if (isExit) {
           
            thisComponent.newOriginalMarker = [];
            let geo = typeof message.location === 'string'
                ? JSON.parse(message.location)
                : message.location;
            let x = parseFloat(geo.DataX) || 0,
                y = parseFloat(geo.DataY) || 0;
            let markerTreeNode = thisComponent._olmapService.findTreeNodeRecursive(
                thisComponent.markerTreeData[0],
                macAddr,
                PTreeFindIdType.MacID
            );
            let mapC = parseInt(geo.MapCode);
            let mapCode_;   
            ////console.log(mapC); 
            //console.log(thisComponent.my_model_px_switch);      
            for (let i = 0; i < thisComponent.my_model_px_switch.length; i++) {
                if (thisComponent.my_model_px_switch[i].pxNum == mapC) {
                    mapCode_ = thisComponent.my_model_px_switch[i].modelNum;
                    //MacInMapName = thisComponent.aTile_list.find(item => item.code == mapCode_).label;
                    break;
                }
            }
            var w;     
             if(typeof(Worker) !== "undefined") {
                 if(typeof(w) == "undefined") {
                     w = new Worker("../../../assets/EngineFile/js/workers.js");                    
                 }
                 let workerInfo={
                    mapCode_:mapCode_,
                    x:x,
                    y:y,
                    macAddr:macAddr,
                    IsJump:geo.IsJump,
                    AllMarks:geo.AllMarks,
                    g_map2d:this.g_map2d
                 };
                 w.postMessage(workerInfo);
                 w.onmessage = function(event) {
                     //console.log(JSON.stringify(event.data));  
                     thisComponent.THREE_APP3D.setPoints(event.data);
                     w.terminate();                                 
                 };
             } else {
                 //console.log("Sorry! No Web Worker support.");                           
             }   
            //  for (let i = 0; i < this.allMarkInfo.length; i++) {
            //     if (this.allMarkInfo[i].p_id == macAddr) {
            //         if (geo.dianLiang == 1) {
            //             this.allMarkInfo[i].p_phone = '25%';
            //         } else if (geo.dianLiang == 2) {
            //             this.allMarkInfo[i].p_phone = '50%';
            //         } else if (geo.dianLiang == 3) {
            //             this.allMarkInfo[i].p_phone = '75%';
            //         } else if (geo.dianLiang == 4) {
            //             this.allMarkInfo[i].p_phone = '100%';
            //         } else {
            //             this.allMarkInfo[i].p_phone = geo.dianLiang + '%';
            //         }

            //         this.THREE_APP3D.UpdatePersonInfoById(this.allMarkInfo[i], function (res) { })
            //         break;
            //     }
            // }  
            // let markerIconUrl = MarkInfo['imgUrl']
            // ? './assets/images' + MarkInfo['imgUrl']
            // : thisComponent.markerImageUrl;            
            // let pointType='';
            // switch(markerIconUrl)
            // {
            //     case './assets/images/R2.png':
            //         pointType="type_1";
            //         break;
            //     case './assets/images/People/1/1.png':
            //         pointType="type_1";
            //         break;
            //     case './assets/images/People/1/2.png':
            //         pointType="type_2";
            //         break;
            //     case './assets/images/People/1/3.png':
            //         pointType="type_3";
            //         break;
            //     case './assets/images/People/1/4.png':
            //         pointType="type_4";
            //         break;
            //     case './assets/images/People/1/5.png':
            //         pointType="type_5";
            //         break;
            //     case './assets/images/People/2/1.png':
            //         pointType="type_6";
            //         break;
            //     case './assets/images/People/2/2.png':
            //         pointType="type_7";
            //         break;
            //     case './assets/images/People/2/3.png':
            //         pointType="type_8";
            //         break;
            //     case './assets/images/People/2/4.png':
            //         pointType="type_9";
            //         break;
            //     case './assets/images/People/2/5.png':
            //         pointType="type_10";
            //         break;
            //     case './assets/images/People/3/1.png':
            //         pointType="type_11";
            //         break;
            //     case './assets/images/People/3/2.png':
            //         pointType="type_12";
            //         break;
            //     case './assets/images/People/3/3.png':
            //         pointType="type_13";
            //         break;
            //     case './assets/images/People/3/4.png':
            //         pointType="type_14";
            //         break;
            //     case './assets/images/People/3/5.png':
            //         pointType="type_15";
            //         break;
            //     default:
            //         pointType="type_1";
            //         break;
            // }          
            // let pointObj = {
            //     id: macAddr,
            //     x,
            //     y,
            //     map: mapCode_,
            //     type:pointType
            // };      
            // ////console.log(pointObj);      
            // thisComponent.THREE_APP3D.SetPoint(pointObj);
            //人员在线 组织机构中加载        
            // if(thisComponent.displayOriMarker)
            // {
            //     let obj = {
            //         mac:macAddr,
            //         power:geo.dianLiang
            //     }                   
            //     thisComponent.menuTree.setPointMac(obj);                 
            // } 
            //人员在线显示标签
            if(thisComponent.modelOperates[6]['checked']==true)
            { 
                let marker = {id: macAddr, name: markerTreeNode.label};               
                thisComponent.THREE_APP3D.showPersonLabel(marker, function (res) {
                });
            }              
             //在线人数存储
             if (!thisComponent.onlineMarkers.find(item => item.id === macAddr)) {
                let marker = {id: macAddr, name: markerTreeNode.label,mapcode:mapCode_};
                thisComponent.onlineMarkers.push(marker);
            }            
            if (!thisComponent.AllMarkOrg1.find(item => item.id === macAddr)) {
                let marker = {id: macAddr, name: markerTreeNode.label,mapcode:mapCode_,power:geo.dianLiang};
                thisComponent.AllMarkOrg1.push(marker);
            }else{
                for (let i = 0; i < thisComponent.AllMarkOrg1.length; i++) {
                    if (thisComponent.AllMarkOrg1[i]['id'] === macAddr) {
                        thisComponent.AllMarkOrg1.splice(i, 1);               
                        break;
                    }
                }
                let marker = {id: macAddr, name: markerTreeNode.label,mapcode:mapCode_,power:geo.dianLiang};
                thisComponent.AllMarkOrg1.push(marker);
            }
            //转总图后存储
            if(thisComponent.SwitchZongtuFlag)
            {
                if (!thisComponent.onlineMarkers.find(item => item.id === "mac"+macAddr)) {
                    let marker = {id: "mac"+macAddr, name: markerTreeNode.label,mapcode:0};
                    thisComponent.onlineMarkers.push(marker);
                }
            }
            //加载左侧人员列表
            let isDormat =false;
            let marker = thisComponent.findMarkerParent(message.macAddr);
            let markerIconUrl = marker['imgUrl']
            ? './assets/images' + marker['imgUrl']
            : thisComponent.markerImageUrl;
           
            const mark = new Feature({
                type: 'icon',
                geometry: new Point([x, y]),
            });
            mark.setId(message.macAddr);
            mark.setStyle((feature) => {
                return thisComponent.styleFunction(
                    feature,
                    markerIconUrl,
                    isDormat
                );
            });
            thisComponent.features.push(mark);
            thisComponent.vectorSource.addFeature(mark);
            // 在线排序
            mark.setProperties({
                mapcode: currentMapCode,
                markname: markerTreeNode.data.locationMaker.name,
                originCoordinate: [x, y],
            });
            if (markerTreeNode) {
                let parentTree: any, tParentTree: any, fParentTree: any;
                // 在线排序                       
                markerTreeNode.data['memberDianliang'] =
                    geo.dianLiang < 0 ? 1 : geo.dianLiang;
               
                    

                markerTreeNode.data['mapcode'] = currentMapCode;
                let originalTree = thisComponent.expansionTreeData(
                    thisComponent.markerTreeData
                );
               // //console.log(originalTree);
                originalTree = this.setTreeInfo(originalTree);
                parentTree = originalTree.find(
                    (item) =>
                        item['id'] ===
                        markerTreeNode['data']['parentId']
                );
                let treeLabel = `${parentTree['displayName']}(${parentTree['onlineNum']}/${parentTree['totalNum']})`;
                // //console.log(treeLabel)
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
    }
    updateMarkersPoint(mac: string, key: string, value: any) {
        for (let i = 0; i < this.aMarkerPrePoint.length; i++) {
            let item = this.aMarkerPrePoint[i];
            if (item['mac'] === mac) {
                item[key] = value;
                break;
            }
        }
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
    showElectricModel() {
        let temp = this.otherInfo['ElectricPerson'];
        this.displayElectronModel = true;
        this.electronTemp = temp || '暂无人员';
    }
    showVideoModel(videoInfo:any){   
        let _this=this; 
        let selectLabel = _this.videoAreaGeoList.find(
            (item) => item.name === videoInfo.id
        );  
        if(selectLabel==undefined){
            return;
        }  
        console.log(selectLabel);      
        const draggable = document.getElementById("dialog_video");
        let isDragging = false;
        let offset = { x: 0, y: 0 };    
        draggable.addEventListener("mousedown", (e) => {
            isDragging = true;
            offset.x = e.clientX - draggable.getBoundingClientRect().left;
            offset.y = e.clientY - draggable.getBoundingClientRect().top;
        }); 

        document.addEventListener("mousemove", (e) => {
            if (isDragging) {
                let x = e.clientX - offset.x;
                let y = e.clientY - offset.y;
    
                x = Math.max(0, Math.min(window.innerWidth - draggable.offsetWidth, x));
                y = Math.max(0, Math.min(window.innerHeight - draggable.offsetHeight, y));
    
                draggable.style.left = x + "px";
                draggable.style.top = y + "px";
            }
        });    
        document.addEventListener("mouseup", () => {
            isDragging = false;
        });   
       
        document.getElementById('dialog_video_close').addEventListener("click", () => {
            console.log('11111');
            _this.onHideVideo();
        });    
        console.log(videoInfo);
        this.onShowVideo();
        this.videoHead=videoInfo.id;
        this.displayVideoModel=true;
        console.log(_this.videoAreaGeoList);
         if(this.is_use_yushi_cameraCode==true){
            this.showVideoByName(selectLabel.cameraCode);
         }else{
            this.showVideoByName(selectLabel.urlAddress);
         }
        
    }
    showVideoModel2(videoInfo:any){   
        let _this=this; 
        let selectLabel = _this.videoAreaGeoList.find(
            (item) => item.name === videoInfo.id
        );  
        if(selectLabel==undefined){
            return;
        }  
        console.log(selectLabel);      
        const draggable = document.getElementById("dialog_video2");
        let isDragging = false;
        let offset = { x: 0, y: 0 };    
        draggable.addEventListener("mousedown", (e) => {
            isDragging = true;
            offset.x = e.clientX - draggable.getBoundingClientRect().left;
            offset.y = e.clientY - draggable.getBoundingClientRect().top;
        }); 

        document.addEventListener("mousemove", (e) => {
            if (isDragging) {
                let x = e.clientX - offset.x;
                let y = e.clientY - offset.y;
    
                x = Math.max(0, Math.min(window.innerWidth - draggable.offsetWidth, x));
                y = Math.max(0, Math.min(window.innerHeight - draggable.offsetHeight, y));
    
                draggable.style.left = x + "px";
                draggable.style.top = y + "px";
            }
        });    
        document.addEventListener("mouseup", () => {
            isDragging = false;
        });   
       
        document.getElementById('dialog_video_close2').addEventListener("click", () => {
            console.log('11111');
            _this.onHideVideo2();
        });    
        console.log(videoInfo);
        this.onShowVideo2();
        this.videoHead2=videoInfo.id;
        this.displayVideoModel=true;
        console.log(_this.videoAreaGeoList);
        if(this.is_use_yushi_cameraCode==true){
            this.showVideoByName2(selectLabel.cameraCode);
         }else{
            this.showVideoByName2(selectLabel.urlAddress);
         }
    }
    showVideoModel3(videoInfo:any){   
        let _this=this; 
        let selectLabel = _this.videoAreaGeoList.find(
            (item) => item.name === videoInfo.id
        );  
        if(selectLabel==undefined){
            return;
        }  
        console.log(selectLabel);      
        const draggable = document.getElementById("dialog_video3");
        let isDragging = false;
        let offset = { x: 0, y: 0 };    
        draggable.addEventListener("mousedown", (e) => {
            isDragging = true;
            offset.x = e.clientX - draggable.getBoundingClientRect().left;
            offset.y = e.clientY - draggable.getBoundingClientRect().top;
        }); 

        document.addEventListener("mousemove", (e) => {
            if (isDragging) {
                let x = e.clientX - offset.x;
                let y = e.clientY - offset.y;
    
                x = Math.max(0, Math.min(window.innerWidth - draggable.offsetWidth, x));
                y = Math.max(0, Math.min(window.innerHeight - draggable.offsetHeight, y));
    
                draggable.style.left = x + "px";
                draggable.style.top = y + "px";
            }
        });    
        document.addEventListener("mouseup", () => {
            isDragging = false;
        });   
       
        document.getElementById('dialog_video_close3').addEventListener("click", () => {
            console.log('11111');
            _this.onHideVideo3();
        });    
        console.log(videoInfo);
        this.onShowVideo3();
        this.videoHead3=videoInfo.id;
        this.displayVideoModel=true;
        console.log(_this.videoAreaGeoList);
        if(this.is_use_yushi_cameraCode==true){
            this.showVideoByName3(selectLabel.cameraCode);
         }else{
            this.showVideoByName3(selectLabel.urlAddress);
         }
    }
    showVideoModel4(videoInfo:any){   
        let _this=this; 
        let selectLabel = _this.videoAreaGeoList.find(
            (item) => item.name === videoInfo.id
        );  
        if(selectLabel==undefined){
            return;
        }  
        console.log(selectLabel);      
        const draggable = document.getElementById("dialog_video4");
        let isDragging = false;
        let offset = { x: 0, y: 0 };    
        draggable.addEventListener("mousedown", (e) => {
            isDragging = true;
            offset.x = e.clientX - draggable.getBoundingClientRect().left;
            offset.y = e.clientY - draggable.getBoundingClientRect().top;
        }); 

        document.addEventListener("mousemove", (e) => {
            if (isDragging) {
                let x = e.clientX - offset.x;
                let y = e.clientY - offset.y;
    
                x = Math.max(0, Math.min(window.innerWidth - draggable.offsetWidth, x));
                y = Math.max(0, Math.min(window.innerHeight - draggable.offsetHeight, y));
    
                draggable.style.left = x + "px";
                draggable.style.top = y + "px";
            }
        });    
        document.addEventListener("mouseup", () => {
            isDragging = false;
        });   
       
        document.getElementById('dialog_video_close4').addEventListener("click", () => {
            console.log('11111');
            _this.onHideVideo4();
        });    
        console.log(videoInfo);
        this.onShowVideo4();
        this.videoHead4=videoInfo.id;
        this.displayVideoModel=true;
        console.log(_this.videoAreaGeoList);
        if(this.is_use_yushi_cameraCode==true){
            this.showVideoByName4(selectLabel.cameraCode);
         }else{
            this.showVideoByName4(selectLabel.urlAddress);
         }       
    }
    ngAfterViewInit() {    
        this.getIpCamerasInit();        
        
        // let load_container = document.createElement('div');
        // load_container.classList.add('tile_load');
        // this.load_progress = document.createElement('span');
        // this.load_progress.innerText = '30';
        // this.load_progress.classList.add('load_progress');
        // load_container.appendChild(this.load_progress);
        // document.body.appendChild(load_container);


        // this.loadTimer = setInterval(() => {
        //     let innerText = this.load_progress['innerText'];
        //     let value = Number(innerText) + 5;
        //     if (value > 90) {
        //         //document.body.removeChild(load_container);
        //         clearInterval(this.loadTimer);
        //         return;
        //     } else {        
        //         value = value >= 100 ? 90 : value;
        //         this.load_progress['innerText'] = value;
        //     }
        // }, 666);
        //this.getTreeDataFromServer();
        // tslint:disable-next-line:no-unused-expression        
              
    }
    // 人员标签自定义右键菜单
    // contextMenu(event: any, node: any) {
    //     //console.log(node);
    //     const { isMarker } = node['data'];
    //     if (isMarker) {
    //         this.contextItems = [
    //             {
    //                 label: '严控',
    //                 icon: 'fa fa-eye',
    //                 disabled: node['data']['memberDianliang'],
    //                 command: () => this.setControl(node['data']),
    //             },
    //             {
    //                 label: '详细信息',
    //                 icon: 'fa fa-address-card',
    //                 command: () => this.showMarkerModel(node['data']),
    //             },
    //             {
    //                 label: '查看当日轨迹',
    //                 icon: 'pi pi-search',
    //                 command: () => this.toLocHistory(node),
    //             },
    //         ];
    //     } else {
    //         this.contextItems = [];
    //     }
    // }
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
    getIpCameras() {
        let self = this;
        this._ipCamerasServiceProxy
            .getAll('', '', '', 0, 9999)
            .subscribe((result) => {
                self.videoAreaGeoList = result.items.map((item) => {
                    item.ipCamera['map'] = item.lMapName;
                    return item.ipCamera;
                });
                // 准备摄像头下拉框数据
                self.monitors = result.items.map((item) => {
                    let obj = {
                        label: item.ipCamera.name,
                        value: item.ipCamera.name,
                        url: item.ipCamera.urlAddress,
                        code:item.ipCamera.cameraCode
                    };
                    if (item.ipCamera.isDefault === 1) {
                        self.defaultMonitor.push(obj);
                        self.selectedMonitor = obj.label;
                    }
                    return obj;
                });
                if (self.monitors.length === 0) {
                    self.isClient = '暂无摄像头';
                    return;
                } 
                if(self.Is3DDisplay==true){                  
                    self.drawVideoPolygon3D(self.videoAreaGeoList, '#ff9f80');
                }else{
                    self.drawVideoPolygon(self.videoAreaGeoList, '#ff9f80');
                }   
            });
    }  
    getExamineArea() {
        let self = this;
        this._ExamineAreaSettingServiceProxy
            .getAll( '', 0, 9999)
            .subscribe((result) => {
                self.ExamineAreaGeoList = result.items.map((item) => {
                    item['map'] = item.lMapName;
                    return item;
                });
                if(self.Is3DDisplay==true){
                    self.drawExaminePolygon3D(self.ExamineAreaGeoList, '#ff9f80');
                }  
            });
    }  
    getIpCamerasInit() {
        let self = this;
        this._ipCamerasServiceProxy
            .getAll('', '', '', 0, 9999)
            .subscribe((result) => {
                self.videoAreaGeoList = result.items.map((item) => {
                    item.ipCamera['map'] = item.lMapName;
                    return item.ipCamera;
                });
                
                // 准备摄像头下拉框数据
                self.monitors = result.items.map((item) => {
                    let obj = {
                        label: item.ipCamera.name,
                        value: item.ipCamera.name,
                        url: item.ipCamera.urlAddress,
                        code:item.ipCamera.cameraCode
                    };
                    //console.log(item);
                    if (item.ipCamera.isDefault === 1) {
                        self.defaultMonitor.push(obj);
                        self.selectedMonitor = obj.label;
                    }
                    return obj;
                });
                if (self.monitors.length === 0) {
                    self.isClient = '暂无摄像头';
                    return;
                }  

                self.showVideo();
            });
    } 
    //摄像头区域2D展示 
    drawVideoPolygon(polygon: any[], color: string = '#F05353') {
        let origin = [];
        this.videoOrigin = polygon;        
        for (let i = 0; i < polygon.length; i++) {
            let item = polygon[i];            
            let regionGeo = JSON.parse(item.geoRegionString);           
            let alarmCoords = regionGeo['geometry']['coordinates'][0].map(coords => {
                return [coords[0],coords[1]];
            });
            let code = parseInt(this.getMapCode(item.map))-1; 
            let obj = {id: '摄像头区域-'+item.name, map: code, color: color, width:5, points: alarmCoords};
            origin.push(obj);
            
        }
        origin.forEach(item => {                  
            this.THREE_APP.DrowFence(item);
        });
    }
    drawExaminePolygon3D(polygon: any[], color: string = '#F05353') {
        let origin = [];
        this.videoOrigin = polygon;        
        for (let i = 0; i < polygon.length; i++) {
            let item = polygon[i];  
            let geoArr=item.regionGeojsonStr.split("$");
            let ss=0;
            geoArr.forEach(element => {
                if(element!=''){
                    let regionGeo = JSON.parse(element);
                    let alarmCoords = regionGeo['geometry']['coordinates'][0].map(coords => {
                        return {x: coords[0], y: coords[1]};
                    });
                    let code = parseInt(this.getMapCode(item.map))-1;  
                    if(item.colorSetting==1){
                        color='#eed955';
                    }else if(item.colorSetting==2){
                        color='#d54932';
                    }else if(item.colorSetting==3){
                        color='#88c0dd';
                    }else if(item.colorSetting==4){
                        color='#dadada';
                    }else if(item.colorSetting==5){
                        color='#db31f8';
                    }
                    ss=ss+1;
                    let obj = {id: '考核区域-'+item.name+(ss).toString(), map: code, color: color, fenceHeight: 150, points: alarmCoords, opacity:0.55,h_posistion_offset:10};
                   //console.log(obj);
                    origin.push(obj);
                }
                
            });        
            
            
        }
        origin.forEach(item => {            
            this.THREE_APP3D.openFence(item,function(res){console.log(res);});
        });
    }
    //摄像头区域3D展示
    drawVideoPolygon3D(polygon: any[], color: string = '#F05353') {
        let origin = [];
        let videoList=[];
        this.videoOrigin = polygon;  
        let _this=this;      
        for (let i = 0; i < polygon.length; i++) {
            let item = polygon[i];   
            console.log(item);         
            let regionGeo = JSON.parse(item.geoRegionString);   
            let videoGeo = JSON.parse(item.geoVideoString);
             videoGeo['geometry']['coordinates'] = _this.correctRegionY(videoGeo['geometry']['coordinates']);          
            let alarmCoordsX =parseInt(videoGeo['geometry']['coordinates'][0]);
            let alarmCoordsY = parseInt(videoGeo['geometry']['coordinates'][1]);

            let alarmCoords = regionGeo['geometry']['coordinates'][0].map(coords => {
                return {x: coords[0], y: coords[1]};
            });
            let code = parseInt(this.getMapCode(item.map))-1;           
            // let mapCode_;
            // for(let i = 0;i<model_px_switch.length;i++){
            //     if(model_px_switch[i].pxNum == code){
            //         mapCode_ = model_px_switch[i].modelNum;
            //         break;
            //     }
            // }
          
            let videoPoint = {
                id: item.name,
                type: "location7",
                point: { x: alarmCoordsX, y: alarmCoordsY },
                height: item.cameraHeight,
                map: code,
                rotatex:item.cameraRotateAngle,
                rotatey:0
            };  
            videoList.push(videoPoint);
           
            let obj = {id: '摄像头区域-'+item.name, map: code, color: color, fenceHeight: 5, points: alarmCoords, opacity:0.55,h_posistion_offset:0};
           console.log(obj);
            origin.push(obj);
            
        }
        origin.forEach(item => {            
            this.THREE_APP3D.openFence(item,function(res){console.log(res);});
        });
        videoList.forEach(item => {     
            _this.THREE_APP3D.setModelOnScene(item);
            console.log(item);
            //显示摄像头名称
            // let marker = {id: item.id, name: item.id};
            // _this.THREE_APP3D.showPersonLabel(marker, function (res) {
            // })
        });
    }
    //显示摄像头位置
    drawVideoPosition(polygon: any[]) {
        let origin = [];
        this.videoOrigin = polygon;        
        for (let i = 0; i < polygon.length; i++) {
            let item = polygon[i];    
            //console.log(item.geoVideoString);        
            let regionGeo = JSON.parse(item.geoVideoString);          
            let alarmCoordsX =parseInt(regionGeo['geometry']['coordinates'][0]);
            let alarmCoordsY = parseInt(regionGeo['geometry']['coordinates'][1]);
            let code = parseInt(this.getMapCode(item.map))-1;           
            
            //console.log('摄像头位置：'+alarmCoordsX+' '+alarmCoordsY);
            let pointObj = {
                id: item.name,
                x:alarmCoordsX,
                y:alarmCoordsY,
                map: code,
                type:"type_15"
            };      
            ////console.log(pointObj);      
            this.THREE_APP3D.SetPoint(pointObj);
        }
       
    }
    // 播放视频
    showVideo(){
        if(this.is_use_yushi_cameraCode==true){
            console.log('showVideo');
            console.log(this.defaultMonitor);
            if (this.defaultMonitor.length === 1) {
                if(this.defaultMonitor[0].code){    
                    if(this.shengxiangtouName==this.defaultMonitor[0].value)    
                    {
                        console.log('相同摄像头');
                        return;
                    }  
                    this.shengxiangtouName=this.defaultMonitor[0].value;
                    let src='../../../assets/demo1/app/demo.html?cameraCode='+this.defaultMonitor[0].code;
                     if(this.is_use_HK_cameraCode==true){
                        src=this.HKcameraService+'realDataVideo.html?cameraCode='+this.defaultMonitor[0].code;
                    }
                    console.log(src);
                    document.getElementById('myIframe_real').setAttribute('src', src);
                }            
            } else {
                this.isClient = '未设置默认摄像头！';
            }  
        }else{
            if (this.defaultMonitor.length === 1) {
                this.selectMonitor(this.defaultMonitor[0]);
            } else {
                this.isClient = '未设置默认摄像头！';
            }    
            console.log('showvideo');  
            this.closeWsavcClient();       
            let canvas = document.getElementById('videoCanvas');
            let video = document.getElementById("videoCanvas") as HTMLCanvasElement;
            let cxt = video.getContext("webgl");
            //console.log(cxt);
            this.wsavc = new WSAvcPlayer(canvas, 'webgl', 1, 35);
            this.wsavc['connect'](this.monitorSocket);       
            let videoTimer =setTimeout(() => {
                ////console.log(this.wsavc);
                if ('uid' in this.wsavc) {
                    this.isClient = '视频流连接成功:)';
                    this.isInstallServer = true;
                    console.log(this.defaultMonitor);
                    if (this.defaultMonitor.length === 1) {
                        //this.selectMonitor(this.defaultMonitor[0]);
                        let url = this.defaultMonitor[0]['url'];
                        if (url && this.wsavc && 'uid' in this.wsavc) {
                            this.switchMonitorSrc(url, this.wsavc['uid']); 
                        }
                    } else {
                        this.isClient = '未设置默认摄像头！';
                    }
                } else {
                    setTimeout(() => {
                        this.isClient = '视频流连接失败:(';
                        this.isInstallServer = false;
                    }, 1500);
                }           
            }, 1500);
        }
        
    }
    // showVideo() {        
    //     if (this.defaultMonitor.length === 1) {
    //         this.selectMonitor(this.defaultMonitor[0]);
    //     } else {
    //         this.isClient = '未设置默认摄像头！';
    //     }    
    //     console.log('showvideo');  
    //     this.closeWsavcClient();       
    //     let canvas = document.getElementById('videoCanvas');
    //     let video = document.getElementById("videoCanvas") as HTMLCanvasElement;
    //     let cxt = video.getContext("webgl");
    //      //console.log(cxt);
    //     this.wsavc = new WSAvcPlayer(canvas, 'webgl', 1, 35);
    //     this.wsavc['connect'](this.monitorSocket);       
    //     let videoTimer =setTimeout(() => {
    //         ////console.log(this.wsavc);
    //         if ('uid' in this.wsavc) {
    //             this.isClient = '视频流连接成功:)';
    //             this.isInstallServer = true;
    //             console.log(this.defaultMonitor);
    //             if (this.defaultMonitor.length === 1) {
    //                 //this.selectMonitor(this.defaultMonitor[0]);
    //                 let url = this.defaultMonitor[0]['url'];
    //                 if (url && this.wsavc && 'uid' in this.wsavc) {
    //                     this.switchMonitorSrc(url, this.wsavc['uid']); 
    //                 }
    //             } else {
    //                 this.isClient = '未设置默认摄像头！';
    //             }
    //         } else {
    //             setTimeout(() => {
    //                 this.isClient = '视频流连接失败:(';
    //                 this.isInstallServer = false;
    //             }, 1500);
    //         }           
    //     }, 1500);
    // }
    // 播放视频
    showVideoByName(url:string) {  
        if(this.is_use_yushi_cameraCode==true){
            if(url){  
                let src='../../../assets/demo_real1/app/demo.html?cameraCode='+url;
                if(this.is_use_HK_cameraCode==true){
                    src=this.HKcameraService+'realDataVideo1.html?cameraCode='+url;
                }
                console.log(src);
                document.getElementById('myIframe_real1').setAttribute('src', src);
            }  
        }else{
            this.closeWsavc1Client();           
            let canvas = document.getElementById('videoCanvas1');
            let video = document.getElementById("videoCanvas1") as HTMLCanvasElement;
            let cxt = video.getContext("webgl");
            console.log(cxt);       
            this.wsavc1 = new WSAvcPlayer(canvas, 'webgl', 1, 35);        
            this.wsavc1['connect'](this.monitorSocket);   
            console.log(this.wsavc1);
            setTimeout(() => {
                console.log(this.wsavc1['uid']);    
                this.switchMonitorSrc1(url, this.wsavc1['uid']);
            }, 1500); 
        }              
    }
    // 播放视频
    showVideoByName2(url:string) {
        if(this.is_use_yushi_cameraCode==true){
            if(url){  
                let src='../../../assets/demo_real2/app/demo.html?cameraCode='+url;
                if(this.is_use_HK_cameraCode==true){
                    src=this.HKcameraService+'realDataVideo2.html?cameraCode='+url;
                }
                console.log(src);
                document.getElementById('myIframe_real2').setAttribute('src', src);
            }  
        }else{
            this.closeWsavc2Client();           
            let canvas = document.getElementById('videoCanvas2');
            let video = document.getElementById("videoCanvas2") as HTMLCanvasElement;
            let cxt = video.getContext("webgl");
            console.log(cxt);
            this.wsavc2 = new WSAvcPlayer(canvas, 'webgl', 1, 35);        
            this.wsavc2['connect'](this.monitorSocket);   
            console.log(this.wsavc2);
            setTimeout(() => {
                console.log(this.wsavc2['uid']);    
                this.switchMonitorSrc2(url, this.wsavc2['uid']);
            }, 1500);
        }     
    }
     // 播放视频
     showVideoByName3(url:string) { 
        if(this.is_use_yushi_cameraCode==true){
            if(url){  
                let src='../../../assets/demo_real3/app/demo.html?cameraCode='+url;
                if(this.is_use_HK_cameraCode==true){
                    src=this.HKcameraService+'realDataVideo3.html?cameraCode='+url;
                }
                console.log(src);
                document.getElementById('myIframe_real3').setAttribute('src', src);
            }  
        }else{
            this.closeWsavc3Client();           
            let canvas = document.getElementById('videoCanvas3');
            let video = document.getElementById("videoCanvas3") as HTMLCanvasElement;
            let cxt = video.getContext("webgl");
            console.log(cxt);
            this.wsavc3 = new WSAvcPlayer(canvas, 'webgl', 1, 35);        
            this.wsavc3['connect'](this.monitorSocket);   
            console.log(this.wsavc3);
            setTimeout(() => {
                console.log(this.wsavc3['uid']);    
                this.switchMonitorSrc3(url, this.wsavc3['uid']);
            }, 1500); 
        } 
              
    }
     // 播放视频
     showVideoByName4(url:string) {  
        if(this.is_use_yushi_cameraCode==true){
            if(url){  
                let src='../../../assets/demo_real4/app/demo.html?cameraCode='+url;
                if(this.is_use_HK_cameraCode==true){
                    src=this.HKcameraService+'realDataVideo4.html?cameraCode='+url;
                }
                console.log(src);
                document.getElementById('myIframe_real4').setAttribute('src', src);
            }  
        }else{
            this.closeWsavc4Client();           
            let canvas = document.getElementById('videoCanvas4');
            let video = document.getElementById("videoCanvas4") as HTMLCanvasElement;
            let cxt = video.getContext("webgl");
            console.log(cxt);
            this.wsavc4 = new WSAvcPlayer(canvas, 'webgl', 1, 35);        
            this.wsavc4['connect'](this.monitorSocket);   
            console.log(this.wsavc4);
            setTimeout(() => {
                console.log(this.wsavc4['uid']);    
                this.switchMonitorSrc4(url, this.wsavc4['uid']);
            }, 1500); 
        }
              
    }
    // 播放视频
    showVideoByName5(url:string) {
        if(this.is_use_yushi_cameraCode==true){
            if(url){  
                let src='../../../assets/demo_real5/app/demo.html?cameraCode='+url;
                if(this.is_use_HK_cameraCode==true){
                    src=this.HKcameraService+'realDataVideo5.html?cameraCode='+url;
                }
                console.log(src);
                document.getElementById('myIframe_real5').setAttribute('src', src);
            }  
        }else{
            this.closeWsavc5Client();           
            let canvas = document.getElementById('videoCanvas5');
            let video = document.getElementById("videoCanvas5") as HTMLCanvasElement;
            let cxt = video.getContext("webgl");
            console.log(cxt);
            this.wsavc5 = new WSAvcPlayer(canvas, 'webgl', 1, 35);        
            this.wsavc5['connect'](this.monitorSocket);   
            console.log(this.wsavc5);
            setTimeout(() => {
                console.log(this.wsavc5['uid']);    
                this.switchMonitorSrc5(url, this.wsavc5['uid']);
            }, 1500);  
        }   
    }
    // 播放视频
    showVideoByName6(url:string) { 
        if(this.is_use_yushi_cameraCode==true){
            if(url){  
                let src='../../../assets/demo_real6/app/demo.html?cameraCode='+url;
                if(this.is_use_HK_cameraCode==true){
                    src=this.HKcameraService+'realDataVideo6.html?cameraCode='+url;
                }
                console.log(src);
                document.getElementById('myIframe_real6').setAttribute('src', src);
            }  
        }else{
            this.closeWsavc6Client();           
            let canvas = document.getElementById('videoCanvas6');
            let video = document.getElementById("videoCanvas6") as HTMLCanvasElement;
            let cxt = video.getContext("webgl");
            console.log(cxt);
            this.wsavc6 = new WSAvcPlayer(canvas, 'webgl', 1, 35);        
            this.wsavc6['connect'](this.monitorSocket);   
            console.log(this.wsavc6);
            setTimeout(() => {
                console.log(this.wsavc6['uid']);    
                this.switchMonitorSrc6(url, this.wsavc6['uid']);
            }, 1500); 
        }               
    }
    // 播放视频
    showVideoByName7(url:string) { 
        if(this.is_use_yushi_cameraCode==true){
            if(url){  
                let src='../../../assets/demo_real7/app/demo.html?cameraCode='+url;
                if(this.is_use_HK_cameraCode==true){
                    src=this.HKcameraService+'realDataVideo7.html?cameraCode='+url;
                }
                console.log(src);
                document.getElementById('myIframe_real7').setAttribute('src', src);
            }  
        }else{
            this.closeWsavc7Client();           
            let canvas = document.getElementById('videoCanvas7');
            let video = document.getElementById("videoCanvas7") as HTMLCanvasElement;
            let cxt = video.getContext("webgl");
            console.log(cxt);
            this.wsavc7 = new WSAvcPlayer(canvas, 'webgl', 1, 35);        
            this.wsavc7['connect'](this.monitorSocket);   
            console.log(this.wsavc7);
            setTimeout(() => {
                console.log(this.wsavc7['uid']);    
                this.switchMonitorSrc7(url, this.wsavc7['uid']);
            }, 1500); 
        }              
    }
    // 播放视频
    showVideoByName8(url:string) {
        if(this.is_use_yushi_cameraCode==true){
            if(url){  
                let src='../../../assets/demo_real8/app/demo.html?cameraCode='+url;
                if(this.is_use_HK_cameraCode==true){
                    src=this.HKcameraService+'realDataVideo8.html?cameraCode='+url;
                }
                console.log(src);
                document.getElementById('myIframe_real8').setAttribute('src', src);
            }  
        }else{
            this.closeWsavc8Client();           
            let canvas = document.getElementById('videoCanvas8');
            let video = document.getElementById("videoCanvas8") as HTMLCanvasElement;
            let cxt = video.getContext("webgl");
            console.log(cxt);
            this.wsavc8 = new WSAvcPlayer(canvas, 'webgl', 1, 35);        
            this.wsavc8['connect'](this.monitorSocket);   
            console.log(this.wsavc8);
            setTimeout(() => {
                console.log(this.wsavc8['uid']);    
                this.switchMonitorSrc8(url, this.wsavc8['uid']);
            }, 1500);       
        } 
    }
    // 播放视频
    showVideoByName9(url:string) {  
        this.closeWsavc9Client();           
        let canvas = document.getElementById('videoCanvas9');
        let video = document.getElementById("videoCanvas9") as HTMLCanvasElement;
        let cxt = video.getContext("webgl");
        console.log(cxt);
        this.wsavc9 = new WSAvcPlayer(canvas, 'webgl', 1, 35);        
        this.wsavc9['connect'](this.monitorSocket);   
        console.log(this.wsavc9);
        setTimeout(() => {
            console.log(this.wsavc9['uid']);    
            this.switchMonitorSrc9(url, this.wsavc9['uid']);
        }, 1500);       
    }
    // 请求切换监控指令
    private switchMonitorSrc1(
        url: string,
        uid: number       
    ): void {
        const _this = this;
        console.log(url, uid);
        if ('uid' in this.wsavc1) {
            this._monitorService
                .switchMonitor(url, uid)
                .subscribe((result: void) => {
                    console.log(result);
                    _this.wsavc1['switchStream']();                   
                    // let selectLabel = _this.videoAreaGeoList.find(
                    //     (item) => item.id === featureID
                    // );
                    // if (selectLabel) {
                    //     _this.selectedMonitor = selectLabel.name;
                    // }
                    // _this.isClient = '视频流切换中……';
                });
        } else {
            // _this.isClient = '视频流连接失败!';
        }
    }
    // 请求切换监控指令
    private switchMonitorSrc2(
        url: string,
        uid: number       
    ): void {
        const _this = this;
        console.log(url, uid);
        if ('uid' in this.wsavc2) {
            this._monitorService
                .switchMonitor(url, uid)
                .subscribe((result: void) => {
                    console.log(result);
                    _this.wsavc2['switchStream']();                   
                    // let selectLabel = _this.videoAreaGeoList.find(
                    //     (item) => item.id === featureID
                    // );
                    // if (selectLabel) {
                    //     _this.selectedMonitor = selectLabel.name;
                    // }
                    // _this.isClient = '视频流切换中……';
                });
        } else {
            // _this.isClient = '视频流连接失败!';
        }
    }
     // 请求切换监控指令
     private switchMonitorSrc3(
        url: string,
        uid: number       
    ): void {
        const _this = this;
        console.log(url, uid);
        if ('uid' in this.wsavc3) {
            this._monitorService
                .switchMonitor(url, uid)
                .subscribe((result: void) => {
                    console.log(result);
                    _this.wsavc3['switchStream']();                   
                    // let selectLabel = _this.videoAreaGeoList.find(
                    //     (item) => item.id === featureID
                    // );
                    // if (selectLabel) {
                    //     _this.selectedMonitor = selectLabel.name;
                    // }
                    // _this.isClient = '视频流切换中……';
                });
        } else {
            // _this.isClient = '视频流连接失败!';
        }
    }
     // 请求切换监控指令
     private switchMonitorSrc4(
        url: string,
        uid: number       
    ): void {
        const _this = this;
        console.log(url, uid);
        if ('uid' in this.wsavc4) {
            this._monitorService
                .switchMonitor(url, uid)
                .subscribe((result: void) => {
                    console.log(result);
                    _this.wsavc4['switchStream']();                   
                    // let selectLabel = _this.videoAreaGeoList.find(
                    //     (item) => item.id === featureID
                    // );
                    // if (selectLabel) {
                    //     _this.selectedMonitor = selectLabel.name;
                    // }
                    // _this.isClient = '视频流切换中……';
                });
        } else {
            // _this.isClient = '视频流连接失败!';
        }
    }
      // 请求切换监控指令
      private switchMonitorSrc5(
        url: string,
        uid: number       
    ): void {
        const _this = this;
        console.log(url, uid);
        if ('uid' in this.wsavc5) {
            this._monitorService
                .switchMonitor(url, uid)
                .subscribe((result: void) => {
                    console.log(result);
                    _this.wsavc5['switchStream']();                   
                    // let selectLabel = _this.videoAreaGeoList.find(
                    //     (item) => item.id === featureID
                    // );
                    // if (selectLabel) {
                    //     _this.selectedMonitor = selectLabel.name;
                    // }
                    // _this.isClient = '视频流切换中……';
                });
        } else {
            // _this.isClient = '视频流连接失败!';
        }
    }
      // 请求切换监控指令
      private switchMonitorSrc6(
        url: string,
        uid: number       
    ): void {
        const _this = this;
        console.log(url, uid);
        if ('uid' in this.wsavc6) {
            this._monitorService
                .switchMonitor(url, uid)
                .subscribe((result: void) => {
                    console.log(result);
                    _this.wsavc6['switchStream']();                   
                    // let selectLabel = _this.videoAreaGeoList.find(
                    //     (item) => item.id === featureID
                    // );
                    // if (selectLabel) {
                    //     _this.selectedMonitor = selectLabel.name;
                    // }
                    // _this.isClient = '视频流切换中……';
                });
        } else {
            // _this.isClient = '视频流连接失败!';
        }
    }
      // 请求切换监控指令
      private switchMonitorSrc7(
        url: string,
        uid: number       
    ): void {
        const _this = this;
        console.log(url, uid);
        if ('uid' in this.wsavc7) {
            this._monitorService
                .switchMonitor(url, uid)
                .subscribe((result: void) => {
                    console.log(result);
                    _this.wsavc7['switchStream']();                   
                    // let selectLabel = _this.videoAreaGeoList.find(
                    //     (item) => item.id === featureID
                    // );
                    // if (selectLabel) {
                    //     _this.selectedMonitor = selectLabel.name;
                    // }
                    // _this.isClient = '视频流切换中……';
                });
        } else {
            // _this.isClient = '视频流连接失败!';
        }
    }
      // 请求切换监控指令
      private switchMonitorSrc8(
        url: string,
        uid: number       
    ): void {
        const _this = this;
        console.log(url, uid);
        if ('uid' in this.wsavc8) {
            this._monitorService
                .switchMonitor(url, uid)
                .subscribe((result: void) => {
                    console.log(result);
                    _this.wsavc8['switchStream']();                   
                    // let selectLabel = _this.videoAreaGeoList.find(
                    //     (item) => item.id === featureID
                    // );
                    // if (selectLabel) {
                    //     _this.selectedMonitor = selectLabel.name;
                    // }
                    // _this.isClient = '视频流切换中……';
                });
        } else {
            // _this.isClient = '视频流连接失败!';
        }
    }
     // 请求切换监控指令
     private switchMonitorSrc9(
        url: string,
        uid: number       
    ): void {
        const _this = this;
        console.log(url, uid);
        if ('uid' in this.wsavc9) {
            this._monitorService
                .switchMonitor(url, uid)
                .subscribe((result: void) => {
                    console.log(result);
                    _this.wsavc9['switchStream']();                   
                    // let selectLabel = _this.videoAreaGeoList.find(
                    //     (item) => item.id === featureID
                    // );
                    // if (selectLabel) {
                    //     _this.selectedMonitor = selectLabel.name;
                    // }
                    // _this.isClient = '视频流切换中……';
                });
        } else {
            // _this.isClient = '视频流连接失败!';
        }
    }
    closeWsavc1Client() {        
        if (this.wsavc1 && 'uid' in this.wsavc1) {           
            this.killMonitorProcess(this.wsavc1['uid']);
           // this.isInstallServer = false;
            this.wsavc1['disconnect']();
           // this.isClient = '视频流已断开';
        }
    }
    closeWsavc2Client() {
        if (this.wsavc2 && 'uid' in this.wsavc2) {           
            this.killMonitorProcess(this.wsavc2['uid']);
           // this.isInstallServer = false;
            this.wsavc2['disconnect']();
           // this.isClient = '视频流已断开';
        }
    }
    closeWsavc3Client() {
        if (this.wsavc3 && 'uid' in this.wsavc3) {           
            this.killMonitorProcess(this.wsavc3['uid']);
           // this.isInstallServer = false;
            this.wsavc3['disconnect']();
           // this.isClient = '视频流已断开';
        }
    }
    closeWsavc4Client() {
        if (this.wsavc4 && 'uid' in this.wsavc4) {           
            this.killMonitorProcess(this.wsavc4['uid']);
           // this.isInstallServer = false;
            this.wsavc4['disconnect']();
           // this.isClient = '视频流已断开';
        }
    }
    closeWsavc5Client() {
        if (this.wsavc5 && 'uid' in this.wsavc5) {           
            this.killMonitorProcess(this.wsavc5['uid']);
           // this.isInstallServer = false;
            this.wsavc5['disconnect']();
           // this.isClient = '视频流已断开';
        }
    }
    closeWsavc6Client() {
        if (this.wsavc6 && 'uid' in this.wsavc6) {           
            this.killMonitorProcess(this.wsavc6['uid']);
           // this.isInstallServer = false;
            this.wsavc6['disconnect']();
           // this.isClient = '视频流已断开';
        }
    }
    closeWsavc7Client() {
        if (this.wsavc7 && 'uid' in this.wsavc7) {           
            this.killMonitorProcess(this.wsavc7['uid']);
           // this.isInstallServer = false;
            this.wsavc7['disconnect']();
           // this.isClient = '视频流已断开';
        }
    }
    closeWsavc8Client() {
        if (this.wsavc8 && 'uid' in this.wsavc8) {           
            this.killMonitorProcess(this.wsavc8['uid']);
           // this.isInstallServer = false;
            this.wsavc8['disconnect']();
           // this.isClient = '视频流已断开';
        }
    }
    closeWsavc9Client() {
        if (this.wsavc9 && 'uid' in this.wsavc9) {           
            this.killMonitorProcess(this.wsavc9['uid']);
           // this.isInstallServer = false;
            this.wsavc9['disconnect']();
           // this.isClient = '视频流已断开';
        }
    }
     // 双击视频放大
     showMergVideo(): void {
        this.displayModal = true;
        let canvas = document.getElementById("videoBox");
        canvas.classList.remove("normal-canvas");
        canvas.classList.add("large-canvas");
    }
    // 双击视频放大
    showMergVideo9(): void {
        this.displayModal9 = true;
        let canvas = document.getElementById("videoBox9");
        canvas.classList.remove("normal-canvas");
        canvas.classList.add("large-canvas");
        document.getElementById('myIframe').setAttribute('src', this.g_src1);
    }
    // 关闭大屏监控
    onHide(): void {
        this.displayModal = false;
        let canvas = document.getElementById("videoBox");
        canvas.classList.remove("large-canvas");
        canvas.classList.add("normal-canvas");
    }
     // 关闭大屏监控
     onHide9(): void {
        this.displayModal9 = false;
        let canvas = document.getElementById("videoBox9");
        canvas.classList.remove("large-canvas");
        canvas.classList.add("normal-canvas");
        document.getElementById('myIframe').setAttribute('src', this.g_src);
    }
    // 关闭大屏监控
    onHideVideo(): void {  
        this.videoHead=''; 
        let canvas = document.getElementById("dialog_video");
        canvas.classList.remove("large_dialog_video");
        canvas.classList.add("normal_dialog_video");  
        this.dialog_IsShow=false;     
    }
    // 关闭大屏监控
    onHideVideo2(): void {   
        this.videoHead2='';
        let canvas = document.getElementById("dialog_video2");
        canvas.classList.remove("large_dialog_video2");
        canvas.classList.add("normal_dialog_video2");  
        this.dialog_IsShow2=false;     
    }
    // 关闭大屏监控
    onHideVideo3(): void { 
        this.videoHead3='';  
        let canvas = document.getElementById("dialog_video3");
        canvas.classList.remove("large_dialog_video3");
        canvas.classList.add("normal_dialog_video3");  
        this.dialog_IsShow3=false;     
    }
    // 关闭大屏监控
    onHideVideo4(): void {   
        this.videoHead4='';
        let canvas = document.getElementById("dialog_video4");
        canvas.classList.remove("large_dialog_video4");
        canvas.classList.add("normal_dialog_video4");  
        this.dialog_IsShow4=false;     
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
    //关闭当前人员最近的四个摄像机
    onHideNearFourVideo(): void { 
        this.alarminfoId = -1; 
        if(this.is_use_yushi_cameraCode==true){
            document.getElementById('myIframe_real5').setAttribute('src', '');  
            document.getElementById('myIframe_real6').setAttribute('src', '');  
            document.getElementById('myIframe_real7').setAttribute('src', '');  
            document.getElementById('myIframe_real8').setAttribute('src', ''); 
        }
                 
        let canvas = document.getElementById("dialog_video_NearFourVideo");
        canvas.classList.remove("large_dialog_NearFourVideo");
        canvas.classList.add("normal_dialog_NearFourVideo"); 
    }
    //开启当前人员最近的四个摄像机
    onShowNearFourVideo(mac:string): void {
        let canvas = document.getElementById("dialog_video_NearFourVideo");
        canvas.classList.remove("normal_dialog_NearFourVideo");
        canvas.classList.add("large_dialog_NearFourVideo"); 
    }
    onShowVideo(): void { 
        if(this.is_use_yushi_cameraCode==true){
            document.getElementById('myIframe_real1').setAttribute('src', '');   
        }  
       
        let canvas = document.getElementById("dialog_video");
        canvas.classList.remove("normal_dialog_video");
        canvas.classList.add("large_dialog_video");
        this.dialog_IsShow=true; 
    }
    onShowVideo2(): void {  
        if(this.is_use_yushi_cameraCode==true){
            document.getElementById('myIframe_real2').setAttribute('src', '');    
        }
       
        let canvas = document.getElementById("dialog_video2");
        canvas.classList.remove("normal_dialog_video2");
        canvas.classList.add("large_dialog_video2");
        this.dialog_IsShow2=true; 
    }
    onShowVideo3(): void {  
        if(this.is_use_yushi_cameraCode==true){
            document.getElementById('myIframe_real3').setAttribute('src', '');   
        }
        
        let canvas = document.getElementById("dialog_video3");
        canvas.classList.remove("normal_dialog_video3");
        canvas.classList.add("large_dialog_video3");
        this.dialog_IsShow3=true; 
    }
    onShowVideo4(): void { 
        if(this.is_use_yushi_cameraCode==true){
            document.getElementById('myIframe_real4').setAttribute('src', '');   
        }
        
        let canvas = document.getElementById("dialog_video4");
        canvas.classList.remove("normal_dialog_video4");
        canvas.classList.add("large_dialog_video4");
        this.dialog_IsShow4=true; 
    }
    clearCanvas() {
        let video: any = document.getElementById(
            "videoCanvas"
        ) as HTMLCanvasElement;
        let cxt = video.getContext("webgl");
         //console.log(cxt);
        //console.log(video);
        cxt.canvas.width = 215;
        cxt.canvas.height = 158;
        // video.height = video.height;
    }
    //调取当前人员最近的四个摄像机
    openNearFourVideo(mac:string){
        let _this=this;
        this._dataViewService.getPersonPositionFourIpCamera(mac).subscribe((res: IpCameraDto[]) => {
            console.log(res);
          if(res.length!=0){   
            if(res.length==1){   
                if(_this.is_use_yushi_cameraCode==true){
                    _this.showVideoByName5(res[0].cameraCode);
                }else{
                     _this.showVideoByName5(res[0].urlAddress);
                } 
            }else if(res.length==2){   
                if(_this.is_use_yushi_cameraCode==true){
                    _this.showVideoByName5(res[0].cameraCode);
                    _this.showVideoByName6(res[1].cameraCode);
                }else{
                     _this.showVideoByName5(res[0].urlAddress);
                    _this.showVideoByName6(res[1].urlAddress);
                } 
            }else if(res.length==3){  
                if(_this.is_use_yushi_cameraCode==true){
                    _this.showVideoByName5(res[0].cameraCode);
                    _this.showVideoByName6(res[1].cameraCode);
                    _this.showVideoByName7(res[2].cameraCode);
                }else{
                    _this.showVideoByName5(res[0].urlAddress);
                    _this.showVideoByName6(res[1].urlAddress);
                    _this.showVideoByName7(res[2].urlAddress);               
                } 
            }else if(res.length==4){   
                if(_this.is_use_yushi_cameraCode==true){
                    _this.showVideoByName5(res[0].cameraCode);
                    _this.showVideoByName6(res[1].cameraCode);
                    _this.showVideoByName7(res[2].cameraCode);
                    _this.showVideoByName8(res[3].cameraCode);
                }else{
                    _this.showVideoByName5(res[0].urlAddress);
                    _this.showVideoByName6(res[1].urlAddress);
                    _this.showVideoByName7(res[2].urlAddress);
                    _this.showVideoByName8(res[3].urlAddress);
                } 
            }      
           
          }else{
            alert('该人员附近无摄像头！！');
          }
        });
    }
    //查看历史回放视频 报警前10s
    checkHistoryVideo(aid: number,generationTime:string){
        //报警id
        console.log(aid);
        console.log(generationTime);       
        
        let _this=this;
        this._dataViewService.getAlarmPositionIpCamera(aid).subscribe((urlAddress: string) => {
            console.log(urlAddress);
            if(urlAddress!=null){
                //_this.showVideoByName9(urlAddress);
                if(urlAddress=='')
                {
                    alert('无回放数据！！');                    
                }else{
                    let cameraCode=urlAddress;
                    let end=moment(generationTime).clone().add(20, 'seconds').format('YYYY-MM-DD HH:mm:ss');
                     // 减去10秒
                    let timeMinus10Seconds = moment(generationTime).clone().subtract(20, 'seconds');
                    let start=timeMinus10Seconds.format('YYYY-MM-DD HH:mm:ss');
                    _this.g_src='../../../assets/demo/app/demo.html?cameraCode='+cameraCode+'&start='+start+'&end='+end;
                    _this.g_src1='../../../assets/demo/app/demo1.html?cameraCode='+cameraCode+'&start='+start+'&end='+end;
                    if(this.is_use_HK_cameraCode==true){                       
                        _this.g_src=this.HKcameraService+'ReViewVideo.html?cameraCode='+cameraCode+'&start='+start+'&end='+end;
                        _this.g_src1=this.HKcameraService+'ReViewVideo.html?cameraCode='+cameraCode+'&start='+start+'&end='+end;
                    }
                    console.log(_this.g_src);
                    let canvas = document.getElementById("videoBox9");
                    if (canvas) {
                        if (canvas.classList.contains('normal-canvas')) {
                          console.log('元素存在 "normal-canvas" 这个类');
                          document.getElementById('myIframe').setAttribute('src', _this.g_src);
                        } else {
                          console.log('元素不存在 "normal-canvas" 这个类');
                          document.getElementById('myIframe').setAttribute('src', _this.g_src1);
                        }
                      } else {
                        console.log('元素不存在');
                      }
                   
                }                
            }else{
                alert('无回放数据！！'); 
            }
        });
    }
    checkVideo(videoInfo:any){
        console.log(videoInfo);
        console.log(this.onlineMarkers);
        let currentFeat = this.onlineMarkers.find(item => item.name === videoInfo.relateInfo); 
        console.log(currentFeat);
        if(currentFeat!=undefined){
            abp.event.trigger('abp.alalrm.sos',{mac:currentFeat.id});
            let _this=this;
            this._dataViewService.getPersonPositionIpCamera(videoInfo.relateInfo).subscribe((res: IpCameraDto) => {
                console.log(res);
              if(res.urlAddress!=null){
                if(_this.dialog_IsShow==false){
                    _this.showVideoModel({id:res.name});
                }else{
                    alert('请关闭视频弹窗后重试');
                }  
              }else{
                alert('该人员附近无摄像头！！');
              }
            });
        }else{
            alert('人员已离线，无法查看！');
        }  
    }
    // 选择监控视频
    selectMonitor(e: any) {
        //console.log(this.IsvideoServer);
        if(this.IsvideoServer==true)
        {
            //成飞的视频服务
            let that=this;
            //console.log(e); 
            if(this.IsNotChange==true)
            {  
                that.pMessage.add({severity: 'warn', summary: '提示！', detail: '摄像头处于严控下自动切换中,请取消严控后重试！'}); 
                that.showRtspSelect = false;
                return;
            } 
            if(that.shengxiangtouName==e.value)    
            {
                //console.log('相同摄像头');
                return;
            }        
            if(that.shengxiangtouSwitch){
                that.shengxiangtouSwitch=false;
                that.shengxiangtouName=e.value;
                that.showRtspSelect = false;           
                that.videoServer.switchCamera(e.url,function(res){
                    if(res.code==0){
                        //切换成功
                        that.shengxiangtouSwitch=true;
                        //console.log("成功")
                    }else{
                        //切换失败
                        that.shengxiangtouSwitch=true;
                        //console.log("失败")
                    }
                });
            }else{
                that.showRtspSelect = false;
                that.pMessage.add({severity: 'warn', summary: '提示！', detail: '摄像头切换中，请勿操作！'});
            }
        }
        else
        {
            //金池的视频服务
            this.showRtspSelect = false;
            if(this.shengxiangtouName==e.value)    
            {
                console.log('相同摄像头');
                return;
            }  
            this.shengxiangtouName=e.value;
            let monitor = this.monitors.find((item) => item.value === e.value);
            console.log(monitor); 
            console.log(monitor['code']);
            if(this.is_use_yushi_cameraCode==true){
                if(monitor['code']){
                    let src='../../../assets/demo1/app/demo.html?cameraCode='+monitor['code'];
                    if(this.is_use_HK_cameraCode==true){
                        src=this.HKcameraService+'realDataVideo.html?cameraCode='+monitor['code'];
                    }
                    console.log(src);
                    document.getElementById('myIframe_real').setAttribute('src', src);
                } 
            }else{
                let url = monitor['url'];
                if (url && this.wsavc && 'uid' in this.wsavc) {
                    this.switchMonitorSrc(url, this.wsavc['uid']);               
                }
            } 
            
           
        }       
    }
     // 选择监控视频
     selectMonitor1(e: any) {
        if(this.IsvideoServer==true)
        {
            let that=this;
            //console.log(e); 
            if(that.shengxiangtouName==e.value)    
            {
                //console.log('相同摄像头');
                return;
            }        
            if(that.shengxiangtouSwitch){
                that.shengxiangtouSwitch=false;
                that.shengxiangtouName=e.value;
                that.showRtspSelect = false;           
                that.videoServer.switchCamera(e.url,function(res){
                    if(res.code==0){
                        //切换成功
                        that.shengxiangtouSwitch=true;
                        //console.log("成功")
                    }else{
                        //切换失败
                        that.shengxiangtouSwitch=true;
                        //console.log("失败")
                    }
                });
            }else{
                that.showRtspSelect = false;
                that.pMessage.add({severity: 'warn', summary: '提示！', detail: '摄像头切换中，请勿操作！'});
            }  
        }
        else
        {
            //金池的视频服务
            this.showRtspSelect = false;
            this.shengxiangtouName=e.value;
            let monitor = this.monitors.find((item) => item.value === e.value);
            let url = monitor['url'];
            if (url && this.wsavc && 'uid' in this.wsavc) {
                //this.switchMonitorSrc(url, this.wsavc['uid']);
                let obj = {
                    url:url,
                    uid:this.wsavc['uid']
                };  
                //console.log(obj);          
                this.videoServer.switchVideo(obj);
            }
        }
        
    }
    // 请求切换监控指令
    private switchMonitorSrc(
        url: string,
        uid: number,
        featureID?: number
    ): void {
        const _this = this;
        ////console.log(url, uid)
        if ('uid' in this.wsavc) {
            this._monitorService
                .switchMonitor(url, uid)
                .subscribe((result: void) => {
                    _this.wsavc['switchStream']();                   
                    let selectLabel = _this.videoAreaGeoList.find(
                        (item) => item.id === featureID
                    );
                    if (selectLabel) {
                        _this.selectedMonitor = selectLabel.name;
                    }
                    _this.isClient = '视频流切换中……';
                });
        } else {
            _this.isClient = '视频流连接失败!';
        }
    }
    private killMonitorProcess(uid: number): void {
        const _this = this;
        this._monitorService.killMonitor(uid).subscribe((result: void) => {
            _this.isKill = true;
        });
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
    setMarkFocus1(data:any){
        // 遍历所有元素并移除一个类
        var elements=document.getElementsByClassName('person_chen');
        for (var i = 0; i < elements.length; i++) {
            elements[i].classList.remove('your-class-name');
        }
        document.getElementsByClassName(data.bindTime)[0].classList.add('your-class-name');
        if(this.isOnline(data)){
            this.setMarkFocus(data);
        }
    }
    setMarkFocus(data:any){
        //严控
        console.log(data);
        let thisComponent=this;
        let currentTrace=this.HistoryMarkInfos.find(item=>item.identityCardId===data.identityCardId&&item.bindTime==data.bindTime&&item.personName==data.personName);   
        let currentFeat=this.onlineMarkers.find(item => item.id === currentTrace.mac);             
        if(!currentFeat)
        {
            this.pMessage.add({severity: 'warn', summary: '提示！', detail: '人员离线，无法操作！'});
            return;
        }          
       // 触发严控
       let markerTreeNode = thisComponent._olmapService.findTreeNodeRecursive(
            thisComponent.markerTreeData[0],
            currentTrace.mac,
            PTreeFindIdType.MacID
        );
        //人和缓存中人进行比对 存在则严控
        if (markerTreeNode && markerTreeNode['data']) {          
            thisComponent.setControl(markerTreeNode['data']);
        }
    }
    //显示4个摄像机
    setShowFourCamera(data:any){
        let thisComponent=this;
        let currentTrace=this.HistoryMarkInfos.find(item=>item.identityCardId===data.identityCardId&&item.bindTime==data.bindTime&&item.personName==data.personName);  
        console.log(currentTrace);
        thisComponent.onShowNearFourVideo(currentTrace.mac);
        this.openNearFourVideo(currentTrace.mac);
    }
    loadTodayPersonTrace(){
        let that=this; 
        this._dataViewService.getCustomerIsHaveTrace()
        .subscribe((res: HistoryMarkInfo[]) => {
           //console.log(res); 
           that.HistoryMarkInfos=res;   
           //console.log(that.onlineMarkers);                      
        });  

    }
    targetLocation(data:any){
          // 将时间字符串转换为Date对象         
        const compareTime = new Date(data.generateTime);       
        // 排序数组
        this.HistoryMarkInfos.sort((b, a) => new Date(a.bindTime).getTime() - new Date(b.bindTime).getTime());
      
        // 查找满足条件的第一个元素
        const currentTrace = this.HistoryMarkInfos.find(item => 
        item.personName === data.relateInfo && new Date(item.bindTime) < compareTime
        );       
        // let currentTrace=this.HistoryMarkInfos.find(item=>item.personName===data.relateInfo&&item.bindTime<data.generateTime);
        if(!currentTrace)
        {
            return '无';
        }     
        return currentTrace.accessAddr;
    }
    isHaveTrace(data:any){       
       let currentTrace=this.HistoryMarkInfos.find(item=>item.identityCardId===data.identityCardId&&item.bindTime==data.bindTime&&item.personName==data.personName); 
        return currentTrace;
    }
    isOnline(data:any){
        // var hour = moment(data.bindTime).hour();
        // var currentHour = moment().hour();
        // if (currentHour > 12) {
        //     if(hour<12){
        //         return false;
        //     }
        // }   
        //console.log(data);
        if(data.isLeave){
            return false;
        } 
        let currentTrace=this.HistoryMarkInfos.find(item=>item.identityCardId===data.identityCardId&&item.bindTime==data.bindTime&&item.personName==data.personName);
       // console.log(currentTrace);  
        if(currentTrace){
            let currentFeat = this.onlineMarkers.find(item => item.id === currentTrace.mac);    
            return currentFeat;  
        }     
        return false;
        
    }
    // 加载电子围栏
    initRegionData() {
        let self = this;
        if(self.Is3DDisplay==true){
            self._alarmInfoServiceProxy
            .getAll('', -1, null, null, '', '', 0, 99)
            .subscribe((result) => {
                //三维电子围栏
                self.drawAlarmPolygon3D(result.items);
            });
        }else{
            self._alarmInfoServiceProxy
            .getAll('', -1, null, null, '', '', 0, 99)
            .subscribe((result) => {
                //二维电子围栏
                self.drawAlarmPolygon(result.items);
            });
        }        
    }
    //2D电子围栏加载
    drawAlarmPolygon(polygon: any[]) {
        let origin = [];
        this.alarmOrigin = polygon;       
        for (let i = 0; i < polygon.length; i++) {
            let item = polygon[i];
             //console.log(item);
            const {locAlarm} = item;
            let polygonColor='#0000CD';
            if(locAlarm.colorSetting=='1')
            {
                polygonColor='#eed955';
            }
            if(locAlarm.colorSetting=='2')
            {
                polygonColor='#d54932';
            }
            if(locAlarm.colorSetting=='3')
            {
                polygonColor='#88c0dd';
            }
            if(locAlarm.colorSetting=='4')
            {
                polygonColor='#dadada';
            }
            if(locAlarm.colorSetting=='5')
            {
                polygonColor='#db31f8';
            }
            let regionGeo = JSON.parse(locAlarm.regionGeojsonStr);
            //console.log(regionGeo);
            let alarmCoords = regionGeo['geometry']['coordinates'][0].map(coords => {
                return [coords[0],coords[1]];
            });
            let code = parseInt(this.getMapCode(item.lMapName))-1;            
            let obj = {id: '电子围栏-'+locAlarm.name, map: code, color: polygonColor, width:5, points: alarmCoords};
            origin.push(obj);
        }
        origin.forEach(item => {           
            this.THREE_APP.DrowFence(item);
        });
    }
    //3D电子围栏加载
    drawAlarmPolygon3D(polygon: any[]) {
        let origin = [];
        this.alarmOrigin = polygon;
       // console.log(this.alarmOrigin);
        for (let i = 0; i < polygon.length; i++) {
            let item = polygon[i];           
            const {locAlarm} = item;
           // console.log(locAlarm);
            let polygonColor="#0000CD";
            if(locAlarm.colorSetting=='1')
            {
                polygonColor="#eed955";
            }
            if(locAlarm.colorSetting=='2')
            {
                polygonColor="#d54932";
            }
            if(locAlarm.colorSetting=='3')
            {
                polygonColor="#88c0dd";
            }
            if(locAlarm.colorSetting=='4')
            {
                polygonColor="#dadada";
            }
            if(locAlarm.colorSetting=='5')
            {
                polygonColor="#db31f8";
            }
            let regionGeo = JSON.parse(locAlarm.regionGeojsonStr); 
                 
            let alarmCoords = regionGeo['geometry']['coordinates'][0].map(coords => {               
                return {x: coords[0], y: coords[1]};
            });
            let code = parseInt(this.getMapCode(item.lMapName))-1;
            // let mapCode_;
            // for(let i = 0;i<model_px_switch.length;i++){
            //     if(model_px_switch[i].pxNum == code){
            //         mapCode_ = model_px_switch[i].modelNum;
            //         break;
            //     }
            // }
            let obj = {id: '电子围栏-'+locAlarm.name, map: code, color: polygonColor,  opacity:locAlarm.fenceOpacity, fenceHeight:locAlarm.fenceHeight,h_posistion_offset:locAlarm.FenceOffset, points: alarmCoords};
            //console.log(obj);
            origin.push(obj);
        }       
        origin.forEach(item => {    
            console.log(item);        
            this.THREE_APP3D.openFence(item,function(res){console.log(res);});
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
    closeWsavcClient() {
        if (this.wsavc && 'uid' in this.wsavc) {           
            this.killMonitorProcess(this.wsavc['uid']);
            this.isInstallServer = false;
            this.wsavc['disconnect']();
            this.isClient = '视频流已断开';
        }
    }
    private getLayers(): void {
        this.layerTreeData = [
            {
                label: '总图',
                data: null,
                expandedIcon: 'fa fa-folder-open',
                collapsedIcon: 'fa fa-folder',
                children: [],
            },
        ];
        let self = this;
        this._lMapsServiceProxy.getMapList().subscribe((res) => {
            self.spinner.hide();
            if (res.length < 1) {
                return;
            }
            res.sort((a, b) => a.lMap.code - b.lMap.code).forEach((lyr) => {
                if (lyr.lMap.type !== 0) {
                    this.layerTreeData[0].children.push({
                        label: lyr.lMap.name,
                        data: lyr,
                        expandedIcon: 'fa fa-folder-open',
                        collapsedIcon: 'fa fa-folder',
                    });
                } else {
                    this.layerTreeData[0].label = lyr.lMap.name;
                    this.layerTreeData[0].data = lyr;
                }
            });
            window.localStorage.setItem(
                'layerTreeData',
                JSON.stringify(this.layerTreeData)
            );
        });
    }
    // 左右切换地图
    mapScroll(orient: any) {
        let el = this.footMapList.nativeElement as HTMLElement;
        let deltaY = 60;
        let MAX_MAP = this.aTile_list.length;
        if (orient === 'r') {
            el.scrollLeft += deltaY;
            // tslint:disable-next-line:no-unused-expression
            this.selectMap < MAX_MAP && this.selectMap++;
        } else if (orient === 'l') {
            el.scrollLeft -= deltaY;
            // tslint:disable-next-line:no-unused-expression
            this.selectMap > 0 && this.selectMap--;
        }  else{
                let tk = 0;
                let slable = "";               
                this.aTile_list.forEach((item)=>{
    
                    if(item.id === orient)
                    {
                        el.scrollLeft = 13 * (slable.length + tk);
                        //console.log(item.id);
    
                    }
                    tk += 1;
                    slable = slable + item.label;
                });
        }
        //this.switchScene(this.aModelsTag[this.selectMap]);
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

   
    private getExpireDayByLight():void{
        let self = this;
        self._ExpireDayService
        .getExpireDayByLight()
        .subscribe(result=>{
            //console.log(result);
            if(result<7&&result!=-1)
            {
                this.message.info('该项目还有'+result+'天到期，到期后人员将无法定位，请联系管理员处理！！','提示');
            }
            // else
            // {
            //     this.message.info('该项目还有'+result+'天到期，到期后人员将无法定位，请联系管理员处理！！','提示');
            // }
        })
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
            .getOrganizationUnitsWithMarkers()
            .subscribe(
                (result: ListResultDtoOfMarkerOrganizationUnitViewDto) => {
                    if (result) {
                        ////console.log(result);
                        result.items.forEach((item) => {
                            if (item.id === 0) {
                                // 收集mac地址，用于判断返回标签的合法性
                                self.aOriginalMarker.push({
                                    mac:
                                        'mac' +
                                        item['locationMaker']['identifyID'],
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
                                workersList.push({name:item.locationMaker.name,mac:item.locationMaker.identifyID,organizeName:item.parentId,organizeId:item.parentId,colorSetting:item.locationMaker.colorSetting,shapeSetting:item.locationMaker.shapeSetting});
                                   ////console.log(item.locationMaker.name+' '+AppConsts.remoteServiceBaseUrl+item.locationMaker.imgUrl) 
                                   
                                                                                       
                                let obj={name:item.locationMaker.name,
                                    sex:item.locationMaker.sex==0?'男':'女',
                                    phone:item.locationMaker.phoneNum,
                                    id:item.locationMaker.identifyID,
                                    typerOfWork: item.locationMaker.workType,
                                    department:item.parentId,
                                    avatar:AppConsts.remoteServiceBaseUrl+item.locationMaker.imgUrl,
                                    describe:item.locationMaker.workType,
                                    temperature:"",
                                    heartRate : "",
                                    idCard:item.locationMaker.idNumber,
                                    grantTime : self.formatDateTime(
                                        item.locationMaker.eduTime
                                            ? moment(item.locationMaker.eduTime).format('YYYY-MM-DD HH:mm')
                                            : '--'
                                    ),
                                    recoveryTime : self.formatDateTime(
                                        item.locationMaker.jiaoDiTime
                                            ? moment(item.locationMaker.jiaoDiTime).format('YYYY-MM-DD HH:mm')
                                            : '--'
                                    ), 
                                    isWear :"",
                                    information:item.locationMaker.otherInfo
                                };
                                    let aaa= JSON.parse(JSON.stringify(item));
                                let obj1={name:aaa.locationMaker.name,
                                    sex:aaa.locationMaker.sex==0?'男':'女',
                                    phone:aaa.locationMaker.phoneNum,
                                    id:'mac'+aaa.locationMaker.identifyID,
                                    typerOfWork: item.locationMaker.workType,
                                    department:aaa.parentId,
                                    avatar:AppConsts.remoteServiceBaseUrl+item.locationMaker.imgUrl,
                                    describe:item.locationMaker.workType,
                                    temperature:"",
                                    heartRate : "",
                                    idCard:item.locationMaker.idNumber,
                                    grantTime : self.formatDateTime(
                                        item.locationMaker.eduTime
                                            ? moment(item.locationMaker.eduTime).format('YYYY-MM-DD HH:mm')
                                            : '--'
                                    ),
                                    recoveryTime : self.formatDateTime(
                                        item.locationMaker.jiaoDiTime
                                            ? moment(item.locationMaker.jiaoDiTime).format('YYYY-MM-DD HH:mm')
                                            : '--'
                                    ), 
                                    isWear :"",
                                    information:item.locationMaker.otherInfo
                                };
                                    objArr.push(obj); 
                                    objArr.push(obj1);                     
                                self.personTagInfo.push({
                                    id:item.locationMaker.identifyID,
                                    name:item.locationMaker.name,
                                    color:"red"
                                });
                                self.personTagInfo.push({
                                    id:'mac'+item.locationMaker.identifyID,
                                    name:item.locationMaker.name,
                                    color:"red"
                                });                               
                            }
                        });                      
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
                        //二维初始化人员弹框信息  
                        if(this.Is3DDisplay==false)
                        {   
                            if (this.IsOpenHeatRate == true) {
                                objArr.forEach(sss => {
                                    self.parentOrgChen.forEach(item1 => {

                                        if (item1.id === sss.department) {
                                            sss.department = item1.name;
                                            let obj3 = {
                                                id: sss.id,
                                                showName: sss.name,
                                                basicInfo: [
                                                    { k: "编号", v: sss.id },
                                                    //{k:"姓名",v:sss.name},
                                                    { k: "性别", v: sss.sex },
                                                    { k: "电量", v: '' },
                                                    { k: "人员类别", v: sss.typerOfWork },
                                                    { k: "部门", v: sss.department },
                                                    { k: "心率", v: '-次/分钟' },
                                                    { k: "收缩压", v: '-mmHg' },
                                                    { k: "舒张压", v: '-mmHg' },
                                                    { k: "血氧", v: '-毫升%' },
                                                ],
                                                avatar: sss.avatar,
                                                heightOffset: 10
                                            }
                                            self.allMarkInfoHeartRate.push(obj3);
                                            self.THREE_APP.setPersonInfo(obj3);
                                        }
                                    });
                                })
                            } else {
                                objArr.forEach(sss => {
                                    self.parentOrgChen.forEach(item1 => {

                                        if (item1.id === sss.department) {
                                            sss.department = item1.name;
                                            let obj3 = {
                                                id: sss.id,
                                                showName: sss.name,
                                                basicInfo: [
                                                    { k: "编号", v: sss.id },
                                                    //{k:"姓名",v:sss.name},
                                                    { k: "性别", v: sss.sex },
                                                    { k: "电量", v: '' },
                                                    { k: "人员类别", v: sss.typerOfWork },
                                                    { k: "部门", v: sss.department },
                                                ],
                                                avatar: sss.avatar,
                                                heightOffset: 10
                                            }
                                            self.allMarkInfoHeartRate.push(obj3);
                                           // console.log(obj3);
                                            //self.THREE_APP.setPersonInfo(obj3);
                                        }
                                    });
                                })
                            }  
                        }                    
                                             
                        workersList.forEach(sss=>{                            
                            self.parentOrgChen.forEach(item1 => {                               
                                if(item1.id===sss.organizeName)
                                {                                    
                                    sss.organizeName=item1.name;                                   
                                    self.newworkersList.push(sss);
                                }
                            }); 
                        })                        
                        //self.InitOrg();                        
                    }
                }
            );
           
    }
    // 统计在线人数/总人数
    setTreeInfo(data: any) {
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

    /**
     * TODO 获取近30天人数变化趋势
     */
    getEnergyStatic() {
        const _this = this;
        const colorList=["#0091fe", '#00c7d3', '#12c37b', '#ff9000', '#9732ec',"#0091fe", '#00c7d3', '#12c37b', '#ff9000', '#9732ec',"#0091fe", '#00c7d3', '#12c37b', '#ff9000', '#9732ec',"#0091fe", '#00c7d3', '#12c37b', '#ff9000', '#9732ec',];
        this._dataViewService.getPersonCountChangeList().subscribe(res => {
            // //console.log(res);
            if (!res[0]) {
                return false;
            }
            let legend = res[0]['personTypeDtos'].map(item => item.label);
            let xData = res.map(item => String(item.dateInfo).slice(4, 8));
            let initSeries = res.map(item => item.personTypeDtos);
            let aSeries = [];
            // //console.log(initSeries);
            for (let i = 0; i < initSeries.length; i++) {
                let aItem = initSeries[i];
                let j=0;
                if (i === 0) {
                    aItem.forEach(item => {
                        aSeries.push({
                            name: item.label,
                            type: 'line',
                            yAxisIndex: 0,
                            data: [item.labelCount],
                            smooth: true,
                            symbol: 'none',
                            itemStyle: {
                                normal: {
                                    lineStyle: {
                                        width: 1
                                    },
                                    color: colorList[j],
                                    borderColor: colorList[j]
                                }
                            }
                        });
                        j++;
                    });
                } else {
                    aItem.forEach((item, index) => {
                        aSeries[index]['data'].push(item.labelCount);
                    });
                }
            }
            // //console.log(aSeries);
            _this.lChartsInstance.setOption({
                
                series: aSeries,
                legend: {
                    type: 'scroll',
                    data: legend,
                    icon: 'rect',
                    top: '0%',
                    right:'10%',
                    left:'5%',                    
                    itemWidth: 10,
                    itemHeight: 10,
                    textStyle: {
                        color: '#62799f'
                    },
                    pageIconColor: '#fff', //翻页下一页的三角按钮颜色
                    pageIconInactiveColor: '#2F4554', //翻页（即翻页到头时）
                    //pageIconSize: 11, //翻页按钮大小
                    //pageFormatter: '',//隐藏翻页的数字
                    //pageButtonItemGap: -6,//翻页按钮的两个之间的间距
                },
                grid: {
                  top: '10%',
                    bottom: '20%'
                },
                tooltip: {
                    trigger: 'axis',
                    axisPointer: {
                        type: 'cross',
                        animation: false,
                        label: {
                            backgroundColor: '#ccc',
                            borderColor: '#aaa',
                            borderWidth: 1,
                            shadowBlur: 0,
                            shadowOffsetX: 0,
                            shadowOffsetY: 0,
                            color: '#222'
                        }
                    }
                },
                xAxis: {
                    data: xData,
                    axisPointer: {
                        type: 'shadow'
                    },
                    axisLabel: {
                        // inside: true,
                        textStyle: {
                            color: '#647ba1'
                        }
                    }
                },
                yAxis: [
                    {
                        type: 'value',
                        offset: 0,
                        min: 0,
                        textStyle: {
                            fontSize: 14
                        },
                        axisLabel: {
                            fontSize: 12,
                            textStyle: {
                                padding: [0, 0, 0, -10]
                            }
                        },
                        splitLine: {
                            lineStyle: {
                                color: ['rgb(12,46,108,0.5)']
                            }
                        }
                    }
                ]
            });
            return;
        });
    }

    /**
     * TODO 获取近30天的报警数量变化趋势
     */
    getAlarmNearlyDaysCharts() {
        const _this = this;
        const colorList=["#0091fe", '#00c7d3', '#12c37b', '#ff9000', '#9732ec',"#0091fe", '#00c7d3', '#12c37b', '#ff9000', '#9732ec',"#0091fe", '#00c7d3', '#12c37b', '#ff9000', '#9732ec',"#0091fe", '#00c7d3', '#12c37b', '#ff9000', '#9732ec',];
        _this._dataViewService.getAlarmCountChangeDto().subscribe((res: any[]) => {
            // //console.log(res);
            if (!res[0]) {
                return false;
            }
            let legend = res[0]['alarmIsCompletes'].map(item => item.label);            
            let xData =res.map(item => String(item.dateInfo).slice(4, 6)+'/'+String(item.dateInfo).slice(6, 8));
            //let xData = res.map(item => String(item.dateInfo).slice(4, 8));
            let initSeries = res.map(item => item.alarmIsCompletes);
            let aSeries = [];
            for (let i = 0; i < initSeries.length; i++) {
                let aItem = initSeries[i];
                let j=0;
                if (i === 0) {
                    aItem.forEach(item => {
                        aSeries.push({
                            name: item.label,
                            type: 'line',
                            yAxisIndex: 0,
                            data: [item.completeCount + item.noCompleteCount],
                            smooth: true,
                            symbol: 'none',
                            itemStyle: {
                                normal: {
                                    lineStyle: {
                                        width: 1
                                    },
                                    color: colorList[j],
                                    borderColor: colorList[j]
                                }
                            }
                        });
                        j++;
                    });
                } else {
                    aItem.forEach((item, index) => {
                        aSeries[index]['data'].push(item.completeCount + item.noCompleteCount);
                    });
                }
            }
            // //console.log(aSeries);
            _this.lAlarmChartsInstance.setOption({
                series: aSeries,
                legend: {
                    type: 'scroll',
                    orient:'horizontal',
                    data: legend,
                    icon: 'rect',
                    top: '0%',
                    right:'10%',
                    left:'6%',                 
                    itemWidth: 10,
                    itemHeight: 10,
                    textStyle: {
                        color: '#647ba1'
                    },
                    pageIconColor: '#fff', //翻页下一页的三角按钮颜色
                    pageIconInactiveColor: '#2F4554', //翻页（即翻页到头时）
                    //pageIconSize: 11, //翻页按钮大小
                    //pageFormatter: '',//隐藏翻页的数字
                    //pageButtonItemGap: -6,//翻页按钮的两个之间的间距
                },               
                grid: {
                    top: '10%',
                    bottom: '20%'
                },
                tooltip: {
                    trigger: 'axis',
                    axisPointer: {
                        type: 'cross',
                        animation: false,
                        label: {
                            backgroundColor: '#ccc',
                            borderColor: '#aaa',
                            borderWidth: 1,
                            shadowBlur: 0,
                            shadowOffsetX: 0,
                            shadowOffsetY: 0,
                            color: '#222'
                        }
                    }
                },
                xAxis: {
                    data: xData,
                    axisPointer: {
                        type: 'shadow'
                    },
                    axisLabel: {
                        // inside: true,
                        textStyle: {
                            color: '#647ba1'
                        }
                    }
                },
                yAxis: [
                    {
                        type: 'value',
                        offset: 0,
                        min: 0,
                        // max: 25,
                        textStyle: {
                            fontSize: 14
                        },
                        axisLabel: {
                            fontSize: 12,
                            textStyle: {
                                // color: '#647ba1',
                                padding: [0, 0, 0, -10]
                            }
                        },
                        splitLine: {
                            lineStyle: {
                                color: ['rgb(12,46,108,0.5)']
                            }
                        }
                    }
                ]
            });
        });
    }

    /**
     * TODO 获取当日的报警检测，已处理/未处理
     */
    getCurrentDayAlarmCharts() {
        const _this = this;
        _this._dataViewService.getAlarmIsComplete().subscribe(res => {
            if (!res[0]) {
                return false;
            }
            let aSeries = [];
            let xData = [];
            for (let i = 0; i < res.length; i++) {
                let item = res[i];
                let label = item.label;
                if (label.includes('报警')) {
                    xData.push(label.slice(0, 2));
                } else if (label.includes('非法')) {
                    xData.push(label.slice(2, 4));
                }else if (label.includes('区域')) {
                    xData.push(label.slice(2, 4));
                }else if (label.includes('全域')) {
                    xData.push(label.slice(2, 4));
                } else {
                    xData.push(label);
                }
                if (i === 0) {
                    aSeries.push({
                        name: '已处理',
                        type: 'bar',
                        stack: '1',
                        barMaxWidth: 15,
                        barGap: '10%',
                        normal: {
                            color: {
                                type: 'linear',
                                x: 0,
                                y: 0,
                                x2: 0,
                                y2: 1,
                                colorStops: [
                                    {
                                        offset: 0,
                                        color: '#007EFF', // 0% 处的颜色
                                    },
                                    {
                                        offset: 1,
                                        color: '#00DFFF', // 100% 处的颜色
                                    },
                                ],
                                global: false, // 缺省为 false
                            },
                            opacity: 1,
                        },
                        data: [item.completeCount],
                    });
                    aSeries.push({
                        name: '未处理',
                        type: 'bar',
                        stack: '1',
                        barMaxWidth: 15,
                        itemStyle: {
                            normal: {
                                color: {
                                    type: 'linear',
                                    x: 0,
                                    y: 0,
                                    x2: 0,
                                    y2: 1,
                                    colorStops: [
                                        {
                                            offset: 0,
                                            color: '#FC7701', // 0% 处的颜色
                                        },
                                        {
                                            offset: 1,
                                            color: '#FFAE00', // 100% 处的颜色
                                        },
                                    ],
                                    global: false, // 缺省为 false
                                },
                                opacity: 0.9,
                                barBorderRadius: 0,
                            },
                        },
                        data: [item.noCompleteCount],
                    });
                } else {
                    aSeries[0]['data'].push(item.completeCount);
                    aSeries[1]['data'].push(item.noCompleteCount);
                }
            }
            _this.alarmChartsInstance.setOption({
                series: aSeries,
                xAxis: [{
                    data: xData
                }]
            });
        });
    }

    /**
     * @param legend 图例
     * @param data
     */
    getLightOri(legend: any[], data: any[]) {
        const _this = this;
        let giftImageUrl = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAE0AAABNCAYAAADjCemwAAAbYUlEQVR4Xs2ceXwb5ZnHf89IGlu+b0u5OENJQh1sOaVAj7DttmxpSzdL6GLIYYVAT7rQ5Y+l7ZK0XXbb7baFlnY5YiXEoYUkWxbosWwpR2lpl1gpUNhSEggFItmRT8m2znn384z0jl+NJVlOHLbz+fgzsjSaeeer53qf93mG8GeyNZy7uUFzUe3IM4HXeUj8v07UTeSIGUZ6OFORGhz57Z6JP4fh0v/nIFo6/YtchP8UJM4CCATxWGgg8DEeU3vHlnPIJW6FgJsIzRD4bSjYt5E/a+3e0qkJ490a8FRoIPYssDfzVt7HWwJtyZL17nRrzSVE9FEQLgqNV5+JQ99JAGud7b7TfPFk4o/jz987Wu6Nt67e0ul0GJ8QRBcQhBeGuD50cOfucr9/ose9JdC8Xb1PClCSIPYmkvjJyO+zKrgQW+uazR6R1rTIwb6jfD5PV29vRtN+d+zAjoMLcf5C5zgp0Lxdm99tCIc+eHDHo+ZFfde4MHBn6mTdhHpeb1fv9SC6XgjxMoi+Gh7oe2yhr7ug0Dyrt64iR+ZfBeFsDcYNRwd2PrDQAy7rfGvXOj0Tp18FEpeEBwKXAxBlfa/MgxYMWuvKT9U4Kqef1wjfOgrX98uWrPXCgfejAjp0OGI6SHMgTg643dlbmJ4GnO40RCwDqkmhGgm8gAS2k1HmPZqHLVq9pTOVmnj52It7Y/P53slSTwaf/SXXrnXi8cfTJQclBKEvUgOtpRqUqIZG+rxvIgMBw0hCy0xhqjqGT2MSoJLS5Onq/RoRrYcwNoWCO38572sqXzgRSSNPV++NAJ0dDvb55xzEHaIKTjQAiVq4SMs7niGomyFm/tdo9hgdyH9PiAzimSj0qlH0UrzYWDy+TZcAjrsgxLfDwcDX5xxzkQOOC5oZQrTX7oQQy5Lp5PqR5/a8UXQAt4k6NMSbAa3SOkZCYjhOCCQAuBRwKkQ7oBQIFQDSIEig6jEZYxpTlRF8mgqqYfPqjYudmtM3eLDvwbcUWnuX/1saibbQeI0/G28V2Fiy3GgHkvmwJCgDAhKOBOdUJKzQOdM0A4w/Z1gayAJohzdaOYgbaLoUnPaODdWDz+2enA/A45a0N97Yy2ow247cLxyYnvaAHHV5ksWwGJIGw5IuhsTwGBpvmcrSXs4Rz46X4bDEMUR+Lf83IebeM8/H59XHcARDhRyH1+d/FyDuShn0PhnnlQOvbGiLz97YbLhdNaGDO14reuLbh2pQVeeFg5xZCGywbbAyCiiGxGrJ+KV62u2bvJiUIobFsst7hmiqKb+m7GsDWlYCFXhJkUJdxZu4fLbUebv8N4HEBiOVfu/gc7uHFgwa27BMW83PIfDT0MHAVwueuE+0gpLN5oDljaeEYcLgW1FhaZWGdQwfq0NgCjD3pbYkCFUAeG9JVzz7WoXH8sxQ2eFI2HydjD6Eq2nEfol2X+9XSGBNOBi4eMGgeX3+e1lmQsG+DbNVUhB2YREomVVHKV2shvyahGGpoIQlQaULAOP3Cm3OnMdUwfF7EiDDMeKaBU/kgLHk5amszh42bL9Ei+8qb2SgP7Qg0Nq7ej9MoJvCE6GLcOin+UafY647p5fC7ai2gGk5SEkYcIssONOW5aRLglL3FTlQxYDxyRMg8FV4z5sEpu4lOHMPzbR5umlF88GJzAQ2Vb1ZDqBCx5Rl0wp7GEG4wwaM1VFKGMOjHCh+T4XE//PG7zGwVA5a5RzqGc8Bc4FMeFL6+KoqPGnXRFyDoUicqq5FwHl8vTtJiB2lAuCyoBX8RXZNLbY8JEuSBMbqaIErAM2RA8igGFIUMPe8ueeANp2DxvAYHG+8Z2AZaKaq8msJjdWV7Rs7ClZXfl8Fl9BHsJUG1fvzdG/+EAntu6kYVkde6uPRzdqKQvP4/F8mYfw6FNz5s1nfYqPvTLZYKlkMWAKGadylpLFk8WuGxNAY0rgCKzkHND0HSu4ZIkNjiFLaJDQJksFJdS0ELqaH8SnKy+V5ff67ATEZGgh8rmxons7elaTR40Yqdc4sN3y7qEFVconlJe3AkpVZj8nAGBBDU6WLXzMsCYj31TlYiTmgVeSgTYJtFYGh1fOkPidpqtQxtBg0VPAoSoDLxnJH1OlX3aotTe4K45bBYOBTQM6UKPQKSpqnq/dBjfDzowOB2/JIc+A6mTjdjMNM4y4MpGCYHpIBMTApVVllyNoy3kt1ZEgMTgUVV2DVFgEXzQGrzO0ZoAqPIUq1lVKXHUE+uCQ5zB+cAxXpVQ2RxKsVr5abOZkFrfYdG5urM8694enoxXhxbzIPmrRjaljBXlIXGctDSglTganSxdBYohgaw5KQpsvMeblz0BgiA1ThMbhRtluKutrBmT8haZZXlcmDRGoEW2vy7Fsx71q+IzDnkslTLDsGkQEDM70k7ysNSyUZGINi6eK9Kl0MTMKSoBoVYJNF4FUrmY3R3GsGqMJLQTNVleGxYygmcQyOYSXhsBwDC0JUfxXXkRVWcQ5OOMQ/hYJ9H1IBlg/tHnGaOflWPSVLmFTJYhImganS5czZCYalQorOIW21CjiGyPAmzFlCvtQxMDu4yhxE/ozi/FNqpkd15SSPVVbok9hEf5oBtNbp9Z1+CAYuCx3sOyDfz4Pm6er9DDLGY+Fnd72QJ5q3DdehoWax+Z40/IbI/pYSmrRh8ZwtUyWMgfH/rIosXSosCcpTpnqGc+AkQAlPSh2PilXWDk5Ck+qqcwxnBr1ZgFJNp/XXcC3xpM7cPF2bcznDwJZZ0Mz5ZXvt64mUdu7Ic3fn58fumT7NzIdJKdORMeGxWopKqQhZlZzOqaYqYYWAMSwJarRMYDzqRlB7BxZnAJ2mE8axoYqjGIdhSl0hcCYQ8zPNUll+j6WtkJqm9Rj8ZK2WtXdsaCOn64FwsO9COYW0JM3T2XsZabgmNBD4QJ6UqbaMQfGkSHpLBqaqJcOZgoFGGIiBbVy+hOk5tZTAJKyj5UFrW59a5XTTXoCWW2PUcDSdFJuGnnX+ygLHto2ljffSOVQp0Fjq7GrK3lRKW6V+GJdTvhMsFHJ4fb17MgJPDAUDd+ZB2yEWwZWsnyVlemXOEeTUUVVLhufKQeM9qyQDs0uXCmvV3OC8XenfALQEwvgahCMutIxTI7oOQM3RQ87leRKngmNAUh9UNeV5aTKehaU6hTk8qSVpXt+GZQmnMZZXL8ET8v7EWabBLCZlrLSF1JKNPXtJ3ksbVm2qUXbKJIGpsF4oAe48uLxnpKYB8c9CaJw9u9CIixu1Su0ckHFXato4OxKseA3SxqWhmSEJ7yUwVdpk/CadgmrbSE9hAx1Shcfb5b8yRM77eZWttPfcIWrhSi6xAllWTYanShnnMRga/zEgVS1VYKpKMjAJqxCobTZ420D4ICq8DakpIWg7NLEs/LxrK9+Ud1XyChDtTsTFqpGn9MNgB8HgXoNmetV6M7eWVVMGOAUHVGljaKbEkcP0pEQOE1alfkRNWnp9vQcNIT45GNz5GwmNV4dmryPeMemF29mQTRjm4jIOM9iWMSSpkiq4UmrJUlYM2DYI7/Pxdwto3wThbAAaz/8AbV+4wXUDzyw8sSTn+7cLwvLBvfoGrAK1nZW8QnNgdzKFVSOH9ENg78rgktBMx8DApLQxOJ6JqqoahwPsSRkaw0NuxpBORuCvPSalzevz3yogXg8PBL5hQvN0+fuEMB4ZPLjzh3n2bGf8DHNdUlVN6S1Z6thpM7gqZEwpY4/J0NibFVJLVSWlhOWkqu7piUa3u+IVaBQB6McQ/BtSM4ArSIhvhhsqvuQZT0xDiO1C05yD/6H/I4+17aPxHs1Bu1MZWjl8QD/E3hWT0ApKWyHbxg5AelNVRZPGFK52W6l9b+eWDYKMS8LBwN+a0LxdvQcMiM+w6FnQeOX7I8mzzP95XZHnmLyXqsm2jIFJjylnAQyrkPFXpcwGjC/RHpy6BEJ7KCNwUWSN+3E5jvYD0z8GaOlgc8U72ofj00JgO4R4ZGiN+2lsA7V9NHkFCaM/ndJWDj+Xg1ZM2moUqWOALHUSmFRR6UU5QthQ+ZIlaZ1bThGasTY8ENiVlTRf73gCsWWjA3s5UZPdZKihxmYMjYNZCcyNjBWXSY/JUsZBbCUMM9pnW1YBI8/wF4DW9tvpdQDtM8ixJnKebkXfbU9P74GG7qGmyo624Ti7lu1D76zcbo6RoV0cvwKE/kxCWzn8Bz1rvBPQLNsWz9k0GYJIaWNg0rbx+pb0ouaKg2XXCoYe1PI2f62rWvxvKBhYkqeaAdEAR9Jb0J5xbGb3mio0qZphGGYAy1K2CK6WpviNJMRf8qRHCKRJYCDuTt8c7a6LtD01tU4Q9gsh1kTeVW1Ba3lqag8RdR9rq+xoHZqOC4jtkQuqstAAtPwq3kMk+o2kY8Xw4/ohXq3IU1EOetmmSYcgoclgV9o4dghs16Sk8auo/nqhRefi3vOeaBugN1vQeNpkt2ds11SvaQ8zFGgtb5u6lTR8gisaBWe6BP+a4kICHTj23qoL256YWicg9gsDayIXKdAej+0h0rqPTbo7Wqun4gLYFnlP1ZctaE/GewhGv2E486GxinqgmQGvhMapJKmiDEc6BFO6cvNRtmvSGSTjg7i63lq98vj8nyeD9hWHtlt4IZIznlNCkw6gUKhRwp41L48NQdBDw09Wb86plmh6dPI6jfDtlNNxujMjOkkY+5GhNZEPKNAeje0B0B1JVHe0VEzGAdoWeV812zVz7C2PTvaweoq0sWL417UzkmaHJmM21a5ZTsDmDCwPqkfgJ8uDenz+X8AQ2wkr1+t1VFcz8cKO/PXAXWKxuSxn95zHC+20SS4yvnX4V9U3Iecxm/4rto6AfUaGOjRNLAdhP2laHrTmn0VNaMNGTUezFosLwraRD9Za0BofmezRIPqTSbEiesAGrVDoUcgZ2D2ohJZJjaK3xlru8/j8D8PA7eTt2nIxSFwfGuj7YJ5N65taCqejZsGgLYlNGELcOvpM7Qy0h2LroIl9Ip3u0Jyu5ayeGXKsGb9kRtKaHxrfI4i6R7TajiYjGgfRtpFLFGgPT/YQGf0pgeOHZnrQnIqq6knpMWyottZCvT7/jyBwD7V3bnkfkfiHcLDv/ScTWpM3OiEM3Dp6cAZa/QPj6zSifUCmQ5BrOaunQWLN+KUNliNo/NH4HiJ0j+h1HY3JCVPSxi6tn5G0Byd6INCfTtOK6PPHKWllQmvv6v2LdCbzErWd23uBptE3wsG+C/KgSfWUs4ETtGmNLRMTYEl7vt6StPr94+s0YB8Mo0MQLSei/QawZvwyBdq+sT0C6B6rqu9onBqPC6JtY3+jQNs30QMS/WmkV0Sfb863aXOp51w2zamPoCd/iY8ZUcvqjWc5Hc5/Cwf7PpIHbfekF0KZQp0gtPqGcdOmjb9Yf5N0BPU/GF9HmthHadEhnGa6Z78QtGb8ihlo9T8Y2QPSusfr6jsaJsZ46WTb2McbLUmru2+iR4PRnzEyK6Iv2aCp3vO4HEH+VEryKe49+6KtcOotJUMOdQrFE/USIUd9zWgW2h8bZ6D1j6wD0b400OEiWi6E2A9DWzO+UYHWP7IHgrrHmxs66kdGTUmb6GmwQo66/tEeIvQbmnNF9KUS3pPjtPmGHA49jCtn1kR59T0do88Wh7YQwS3PCHLpoDr3yIQQdGvU3fgF8IxgG0TNrpF1GmFfxkEdZBjLNUH7iR2BAq1uV2QPQN0T400ddfUjXJS1fWJjkxXc1u0a7YEm+kXGtSJ6RIEm558LFdyev97tTdZGQgN9NSa01nM3L9fjxsibf7hn2FLR+4Ub8eSpeclH+zSK55vFMhy2aVSda2RMwLgjWtNyowkNQN0pox+HMO41iFYRxHISeAAanT/R22zNgWt3DO8DxIron5pX1y0b5pTALRNbmr8kp1G1y0Z6icTdCcO1PJGpe82cDci5J6eITmQadVg/jO3ZDG67b/PbNaH9MBTsW5Wbe/p3QYjHw8FAwIJ2s9BwavIsc2FVTthlWoiX7uwTdpniLhLg1oxH/pugrYIhvi6gjQOGiwif5N8suqR5qfu14RaHA68QxDNC0B7zmoR2EN1EwL3Rrc1X1941/BsBnCIM8XVyaDEIUUEQnxNElbE3omdi0akZC9pc9myuCTvHp1uUCXuX/0oBfDgc7LvChNbu672OoJ0dHtjBy/Az247p0+HSKuZMDbHE1YDT30VTQzXjw2cgY9xHgt4uLyCANwHaGPtEs9lVUv3vkR5N4LvchKcc8xg5Ki6PXlM7XPO94bNJA0veSuXz10Hiqhi1Pm2+V05qSF1kKZYaEplJbKqylvMW+a5pSWWSjcd+t/PlbGqo098NErtCwcCqPGiBmAcOV+OsSbua6VBVVK5AlZhOVSHSIhKcrjaMKb3lGI4i20Ens7XbXnBVtbSbxTVTlEjg04vzZyrbQNVtx9qMjMOpnIMTAtmJeqkkJMdjMuUtMxzFkpDTiWO4ti6SxyP3T84RrHd4umrvDgdf2QoozRNc7FKbXJpXt5FVm5mlO/scVJW2KQickk0RuaPDH9LIqIfQhJkk1njPlZPzajyZuQdHrhXBMAjQ3pj0ND+ZZ8vs6e5iiyvF0t0Z/VWlKIY5WRWac6ywc2loYrmZX7IvEqvLd2peTZU2ubAyFamv0sSfiOsXeZuj8r3Qr1vyPaLIJLUusXJo0mOWWlixL+OpWVtDT2IzHZbX9HZu3iBIOy8c7PsMvzd3WYIa5JqLKgUWV2TaW2ZvCyzhVabGWo1Upoo4I8qbvXdAVlDI8ng7JS5E5s1svMj1E/D/aVBCYAINLaPWSpRcG7AnHlk97YsqhReM87IbXl/vAxDYFwoG+mdB83T5b05T8s68gt2AqIQjeZo54PksFqtqai9HsC8W87nLXDA2bZfc7OGFXGW3LxbLhZVCCyr20gSeNib1w7iWzFZLdgBCpP+YmEicOnIo2w6eJ2len/9OCBwJBftuyfuh94hTkEny8km2THSusgSuFpJSV6yO4wTKEqyxqfGYHZiM/rn0io2/rIxkwy8L/XiUbHrUslItE8VVVVZZRpvP/wEN+OvwQB+HR+aWB80M4EAPh+A6M6/1UDoEKW2mx5xnAQzXo8kFl5NVACMljIGVUwAjl+3UAph8B1DQlM6yad6u3p8ZQGAwGLgv7xuB6VPh0Njk5xclyxR49vfKLunJ6sditWnsVets1UN8sXJLrWStWrmlVtKOsbTJEKNQqVUiE8XWGSkr5nxmQWs75+r2od+PR2Y9geCbwo3G5CkzHSlzFPXZwXGdrVxIlkV9XHco4akjtBf2qQV9fJyE1W6CnqlNkyvpsgZ3vkV9R/RX5LQJuFnzdr3+FcdQ9KtvvLE3ryltbu+p3kxAeOBINlpOwaxPK1ENqdbb8jSLnYMsTFYrIvmE8ykfVetvF6p81KkfQw8vVGe39s7Nfo1oYygYWGuXuKLQvF2b18WmjCei6iSe56NLE6dDJ5fVzqOWXsnOlEJVkWqhsqzuZjsnK7pLFStLSDz6UoXKXIfGtowbM1glua9ALVS219ta7T9GHBsrj8ju5EbfNfUVIv0iCVyqVkAWdAQq0VztQn14IJBdPZIbZz8mFTUt1UNQk7Nvakk8w2Opk/0Dakk8X6NYWbwsh+djilV1qyXxDIuhqZ5Sdq+old08/smKI2qtrbfL/3f8gJXwgFkSP2srKmmtK9fXONy1B4UQ1w8GAw/nffPu8SbolWxRsg1kxcBJWGrzBbf1yCJm/r69p6CY9eX31eYLtluyBF5t+ynUfCElTDZhqF0rY/qbuI7sj+MhnPlZvVgDcEmb1tbpP9+hIRAaiK6a5RhU+6aCk/0FsuJbNsaqvVFqT5TsXpEAS0GTbT6yS8UOS6qj1eoTp2zEWKQ/ymbHSl1a/WxOR9B05pV1MhKeddJi/VESHE+JZCEzd64wrGLwsvaqdL+n2lDGYGRTmeyJkgEs93py+ZTZNKv0DKgtjPa+qLVrnd7o6XtFOvPFWYXathufE9rM8TdrwPbZKQk7OO4kZnWUjbH25rJCrYt8kbnaF2XHndq6aG9fZDvG3cZSDbleMjua/NbFQo1kPv/tAJaFB5ZeWvA+FXBlQ/P6em/JNsoGvjhL4uyqqrZgz9Ukm7VVWQmUm/pawpKfSVD8v9okK/ufpHRZ4Gyt2dP6MVw7E1rwabxdvV8A4bJUjN5TrPNuXuopD+bScM3peswg7B4c6PuXWeC+N9YIt7s9r/1ZNsza27HNxtlc/7rsMuYTlmqSlZB4X6odW3YU85q5tGX8HXZWFRUhXDXL6IPDKyOdeWpBe9hVcORyPUpCfDcUDNwxCxzPGpoSi6ynuhRr/OcuPQmOu/5dlTOPm5AnlX3w9udymL3r/NSESliqaD4EIKeK5mubdMGIY6zyqBpWlGv0Cx1XtnrKL3OqhOcuRwd+UDAVDA6Al0y2wulqzJM6qbIWMK78FtmnJXAuba7HTMjHS7D6cU6t3EdMVOgR9GA4/7E6a50e3xm3CSNzYPDgzr75Apw3NPUCTR1XLtFclCnYMH+bqEA9ryYls/3tvEnJY0An+jATKYHFHmai6VG8bD6PI6+JIteBci9HecnxRE/RyKAEyROC5vH1boKgWwjGloIdyHxhLkN1oRnOZE3eOCTArK2a/eicQoNWH5nDn6shhPxR0pkYnO5IsWcOebr8z4Dw0/DA0m1zecli3E4IGp+0rXvLhQ7D6AfRo6GB6LVFn894v9ARRwOI8xpJ16wBSRs2l67YbRwfzzl9IzaBVM2YzLgWO03JuHOua+c+P2FofB6u23VUGevLtg88f43FamA4q1BBlWZHzHw29oROYxrx9BT02liJJ1lpni7/RiLxMfmAzvlc5qRJWqETe7s2bwW0qVAw+sOyngzK9q+ao7UJF7Q6B2iSi4azP6guhLnaXlGTxhhSGELSbqeKjGGdIG07QYyJdObz4Wfv+Z+FAMbnWBBJsw/G09n7XmjYRgKnCuD7zqHYd+yJvIW6gWLn8XT5b4RhvBD+3c6fLPS1Tgo0OUhv1yafgHNzmBw3mGsO/KzG8dMawwcDVvHvid5Q3ar1TdUVtX/FEb2AOBweCPz9iZ5zru+fVGj2i/PCDUH7JQGHIcQvM0Q/GRroe2SuQVqfn7/e3ZqoW3wsuMNssmg9d/O5Dgc9QaBfQIj9iYnkg8cTQpR9/YV0BPO76Fqn59xTO8mhvdswjDHpPMzeI83g1ucIIKZh0H3hg3335HL1QUFoJ6BBAM+GB/remb3mzRpWvuic9VSH+Q1o3ke/pZJWanRN511Z55rWlmkOvckgo85B4tDRgZ1/4O+0dfpXG5pzKDJwJy/FHGfxx7zZFP3C/wHQvfpL1ngfzAAAAABJRU5ErkJggg==';
        // 更新图表
        function _pie2() {
            let dataArr = [];
            let _color = {
                type: 'linear',
                x: 0,
                y: 0,
                x2: 0,
                y2: 1,
                colorStops: [{
                    offset: 0, color: '#9933FF' // 0% 处的颜色
                }, {
                    offset: 1, color: '#00CCFF' // 100% 处的颜色
                }],
                global: false // 缺省为 false
            };
            for (let i = 0; i < 16; i++) {
                if (i % 4 === 0) {
                    dataArr.push({
                        name: (i + 1).toString(),
                        value: 50,
                        itemStyle: {
                            normal: {
                                //color: "rgba(88,142,197,0.5)",
                                borderWidth: 0,
                                borderColor: 'rgba(0,0,0,0)'
                            }
                        }
                    });
                } else if (i % 4 === 1) {
                    dataArr.push({
                        name: (i + 1).toString(),
                        value: 2,
                        itemStyle: {
                            normal: {
                                color: 'rgba(88,142,197,0)',
                                borderWidth: 0,
                                borderColor: 'rgba(0,0,0,0)'
                            }
                        }
                    });
                } else if (i % 4 === 2) {
                    dataArr.push({
                        name: (i + 1).toString(),
                        value: 20,
                        itemStyle: {
                            normal: {
                                //color: "rgba(88,142,197,0.2)",
                                borderWidth: 0,
                                borderColor: 'rgba(0,0,0,0)'
                            }
                        }
                    });
                } else {
                    dataArr.push({
                        name: (i + 1).toString(),
                        value: 2,
                        itemStyle: {
                            normal: {
                                //color: "rgba(0,0,0,0)",
                                color: 'rgba(88,142,197,0)',
                                borderWidth: 0,
                                borderColor: 'rgba(0,0,0,0)'
                            }
                        }
                    });
                }

            }
            return dataArr;
        }
        // _this.echartsIntance.setOption({
        //     tooltip: {
        //         trigger: 'item',
        //         formatter: '{b} : {d}% <br/> {c}'
        //     },
        //     graphic: {
        //         elements: [{
        //             type: 'image',
        //             style: {
        //                 image: giftImageUrl,
        //                 width: 110,
        //                 height: 110
        //             },
        //             left: '6%',
        //             top: '18%'
        //         }]
        //     },
        //     legend: {
        //         orient: 'vertical',
        //         icon: 'rect',
        //         itemHeight: 12,
        //         itemWidth: 12,
        //         textStyle: {
        //             fontSize: 13,
        //         },
        //         right: '27%',
        //         // y: 'center',
        //         // x: 'right',
        //         // data: ['1区域', '2区域', '3区域', '4区域', '5区域', '6区域']
        //         data: legend,
        //         formatter: function (name: string) {
        //             let label = data.filter(
        //                 (item) => item.name === name
        //             );
        //             return `${name}:(${label[0]['value']})`;
        //         },
        //     },
        //     series: [ {
        //         type: 'pie',
        //         zlevel: 1,
        //         silent: true,
        //         radius: ['97%', '98%'],
        //         center: ['20%', '49%'],
        //         hoverAnimation: false,
        //         //color: "rgba(88,142,197,0.5)",
        //         color: {
        //             type: 'linear',
        //             x: 0,
        //             y: 0,
        //             x2: 0,
        //             y2: 1,
        //             colorStops: [{
        //                 offset: 0, color: '#9933FF' // 0% 处的颜色
        //             }, {
        //                 offset: 1, color: '#00CCFF' // 100% 处的颜色
        //             }],
        //             global: false // 缺省为 false
        //         },
        //         // animation:false,    //charts3 no
        //         label: {
        //             normal: {
        //                 show: false
        //             },
        //         },
        //         labelLine: {
        //             normal: {
        //                 show: false
        //             }
        //         },
        //         data: [1]
        //     }, {
        //         type: 'pie',
        //         zlevel: 2,
        //         silent: true,
        //         radius: ['90%', '91%'],
        //         center: ['20%', '50%'],
        //         startAngle: 90,
        //         hoverAnimation: false,
        //         // animation:false,    //charts3 no
        //         color: {
        //             type: 'linear',
        //             x: 0,
        //             y: 0,
        //             x2: 0,
        //             y2: 1,
        //             colorStops: [{
        //                 offset: 0, color: '#9933FF' // 0% 处的颜色
        //             }, {
        //                 offset: 1, color: '#00CCFF' // 100% 处的颜色
        //             }],
        //             global: false // 缺省为 false
        //         },
        //         label: {
        //             normal: {
        //                 show: false
        //             },
        //         },
        //         labelLine: {
        //             normal: {
        //                 show: false
        //             }
        //         },
        //         data: _pie2()
        //     }, {
        //         type: 'pie',
        //         zlevel: 3,
        //         radius: ['70%', '80%'],
        //         center: ['20%', '50%'],
        //         color: ['#0E7CE2', '#FF8352', '#E271DE', '#F8456B', '#00FFFF', '#4AEAB0'],
        //         data: data,
        //         labelLine: {
        //             normal: {
        //                 show: false,
        //                 length: 20,
        //                 length2: 20,
        //                 lineStyle: {
        //                     color: '#12EABE',
        //                     width: 2
        //                 }
        //             }
        //         },
        //         label: {
        //             normal: {
        //                 show: false,
        //                 formatter: '{c|{c}}\n{hr|}\n{d|{d}%}',
        //                 rich: {
        //                     b: {
        //                         fontSize: 20,
        //                         color: '#12EABE',
        //                         align: 'left',
        //                         padding: 4
        //                     },
        //                     hr: {
        //                         borderColor: '#12EABE',
        //                         width: '100%',
        //                         borderWidth: 2,
        //                         height: 0
        //                     },
        //                     d: {
        //                         fontSize: 20,
        //                         color: '#fff',
        //                         align: 'left',
        //                         padding: 4
        //                     },
        //                     c: {
        //                         fontSize: 20,
        //                         color: '#fff',
        //                         align: 'left',
        //                         padding: 4
        //                     }
        //                 }
        //             }
        //         }
        //     }]
        // });
        _this.echartsIntance.setOption({
            tooltip: {
                trigger: 'item',
                formatter: '{b} : {d}% <br/> {c}'
            },
            graphic: {
                elements: [{
                    type: 'image',
                    style: {
                        image: giftImageUrl,
                        width: 80,
                        height: 80
                    },
                    left: '10%',
                    top: '15%'
                }]
            },
            legend: {
                orient: 'vertical',
                icon: 'rect',
                itemHeight: 12,
                itemWidth: 12,
                textStyle: {
                    fontSize: 13,
                },
                right: '30%',
                // y: 'center',
                // x: 'right',
                // data: ['1区域', '2区域', '3区域', '4区域', '5区域', '6区域']
                data: legend,
                formatter: function (name: string) {
                    let label = data.filter(
                        (item) => item.name === name
                    );
                    return `${name}:(${label[0]['value']})`;
                },
            },
            series: [ {
                type: 'pie',
                zlevel: 1,
                silent: true,
                radius: ['97%', '98%'],
                center: ['20%', '49%'],
                hoverAnimation: false,
                //color: "rgba(88,142,197,0.5)",
                color: {
                    type: 'linear',
                    x: 0,
                    y: 0,
                    x2: 0,
                    y2: 1,
                    colorStops: [{
                        offset: 0, color: '#9933FF' // 0% 处的颜色
                    }, {
                        offset: 1, color: '#00CCFF' // 100% 处的颜色
                    }],
                    global: false // 缺省为 false
                },
                // animation:false,    //charts3 no
                label: {
                    normal: {
                        show: false
                    },
                },
                labelLine: {
                    normal: {
                        show: false
                    }
                },
                data: [1]
            }, {
                type: 'pie',
                zlevel: 2,
                silent: true,
                radius: ['90%', '91%'],
                center: ['20%', '50%'],
                startAngle: 90,
                hoverAnimation: false,
                // animation:false,    //charts3 no
                color: {
                    type: 'linear',
                    x: 0,
                    y: 0,
                    x2: 0,
                    y2: 1,
                    colorStops: [{
                        offset: 0, color: '#9933FF' // 0% 处的颜色
                    }, {
                        offset: 1, color: '#00CCFF' // 100% 处的颜色
                    }],
                    global: false // 缺省为 false
                },
                label: {
                    normal: {
                        show: false
                    },
                },
                labelLine: {
                    normal: {
                        show: false
                    }
                },
                data: _pie2()
            }, {
                type: 'pie',
                zlevel: 3,
                radius: ['70%', '80%'],
                center: ['20%', '50%'],
                color: ['#0E7CE2', '#FF8352', '#E271DE', '#F8456B', '#00FFFF', '#4AEAB0'],
                data: data,
                labelLine: {
                    normal: {
                        show: false,
                        length: 20,
                        length2: 20,
                        lineStyle: {
                            color: '#12EABE',
                            width: 2
                        }
                    }
                },
                label: {
                    normal: {
                        show: false,
                        formatter: '{c|{c}}\n{hr|}\n{d|{d}%}',
                        rich: {
                            b: {
                                fontSize: 20,
                                color: '#12EABE',
                                align: 'left',
                                padding: 4
                            },
                            hr: {
                                borderColor: '#12EABE',
                                width: '100%',
                                borderWidth: 2,
                                height: 0
                            },
                            d: {
                                fontSize: 20,
                                color: '#fff',
                                align: 'left',
                                padding: 4
                            },
                            c: {
                                fontSize: 20,
                                color: '#fff',
                                align: 'left',
                                padding: 4
                            }
                        }
                    }
                }
            }]
        });
        let time = setInterval(() => {
            let option = _this.echartsIntance.getOption();
            option.series[1].startAngle = option.series[1].startAngle - 1;
            //option.series[2].startAngle = option.series[2].startAngle - 1;
            //option.series[6].data[0].value = option.series[6].data[0].value + 1;
            _this.echartsIntance.setOption(option);

        }, 100000);
    }
    // 绘制部门统计图表
    drawDepartmentChart() {
        const _this = this;
        let aColor = [{
            a: '#fd662f',
            b: '#27333F'
        }, {
            a: '#5e81ff',
            b: '#27333F'
        }, {
            a: '#1F57e4',
            b: '#27333F'
        }, {
            a: '#2fb99b',
            b: '#27333F'
        },{
            a: '#8a51f7',
            b: '#27333F'
        }, {
            a: '#fd662f',
            b: '#27333F'
        }, {
            a: '#1FB4A7',
            b: '#27333F'
        }, {
            a: '#424CB9',
            b: '#27333F'
        },{
            a: '#BFA27C',
            b: '#27333F'
        }, {
            a: '#328CD9',
            b: '#27333F'
        }, {
            a: '#1FB4A7',
            b: '#27333F'
        }, {
            a: '#424CB9',
            b: '#27333F'
        },{
            a: '#fd662f',
            b: '#27333F'
        }, {
            a: '#5e81ff',
            b: '#27333F'
        }, {
            a: '#1F57e4',
            b: '#27333F'
        }, {
            a: '#2fb99b',
            b: '#27333F'
        },{
            a: '#8a51f7',
            b: '#27333F'
        }, {
            a: '#fd662f',
            b: '#27333F'
        }, {
            a: '#1FB4A7',
            b: '#27333F'
        }, {
            a: '#424CB9',
            b: '#27333F'
        },{
            a: '#BFA27C',
            b: '#27333F'
        }, {
            a: '#328CD9',
            b: '#27333F'
        }, {
            a: '#1FB4A7',
            b: '#27333F'
        }, {
            a: '#424CB9',
            b: '#27333F'
        },{
            a: '#fd662f',
            b: '#27333F'
        }, {
            a: '#5e81ff',
            b: '#27333F'
        }, {
            a: '#1F57e4',
            b: '#27333F'
        }, {
            a: '#2fb99b',
            b: '#27333F'
        },{
            a: '#8a51f7',
            b: '#27333F'
        }, {
            a: '#fd662f',
            b: '#27333F'
        }, {
            a: '#1FB4A7',
            b: '#27333F'
        }, {
            a: '#424CB9',
            b: '#27333F'
        },{
            a: '#BFA27C',
            b: '#27333F'
        }, {
            a: '#328CD9',
            b: '#27333F'
        }, {
            a: '#1FB4A7',
            b: '#27333F'
        }, {
            a: '#424CB9',
            b: '#27333F'
        },{
            a: '#fd662f',
            b: '#27333F'
        }, {
            a: '#5e81ff',
            b: '#27333F'
        }, {
            a: '#1F57e4',
            b: '#27333F'
        }, {
            a: '#2fb99b',
            b: '#27333F'
        },{
            a: '#8a51f7',
            b: '#27333F'
        }, {
            a: '#fd662f',
            b: '#27333F'
        }, {
            a: '#1FB4A7',
            b: '#27333F'
        }, {
            a: '#424CB9',
            b: '#27333F'
        },{
            a: '#BFA27C',
            b: '#27333F'
        }, {
            a: '#328CD9',
            b: '#27333F'
        }, {
            a: '#1FB4A7',
            b: '#27333F'
        }, {
            a: '#424CB9',
            b: '#27333F'
        },{
            a: '#fd662f',
            b: '#27333F'
        }, {
            a: '#5e81ff',
            b: '#27333F'
        }, {
            a: '#1F57e4',
            b: '#27333F'
        }, {
            a: '#2fb99b',
            b: '#27333F'
        },{
            a: '#8a51f7',
            b: '#27333F'
        }, {
            a: '#fd662f',
            b: '#27333F'
        }, {
            a: '#1FB4A7',
            b: '#27333F'
        }, {
            a: '#424CB9',
            b: '#27333F'
        },{
            a: '#BFA27C',
            b: '#27333F'
        }, {
            a: '#328CD9',
            b: '#27333F'
        }, {
            a: '#1FB4A7',
            b: '#27333F'
        }, {
            a: '#424CB9',
            b: '#27333F'
        },{
            a: '#fd662f',
            b: '#27333F'
        }, {
            a: '#5e81ff',
            b: '#27333F'
        }, {
            a: '#1F57e4',
            b: '#27333F'
        }, {
            a: '#2fb99b',
            b: '#27333F'
        },{
            a: '#8a51f7',
            b: '#27333F'
        }, {
            a: '#fd662f',
            b: '#27333F'
        }, {
            a: '#1FB4A7',
            b: '#27333F'
        }, {
            a: '#424CB9',
            b: '#27333F'
        },{
            a: '#BFA27C',
            b: '#27333F'
        }, {
            a: '#328CD9',
            b: '#27333F'
        }, {
            a: '#1FB4A7',
            b: '#27333F'
        }, {
            a: '#424CB9',
            b: '#27333F'
        }];
        _this._dataViewService.getDepartmentOnlinePeopleList().subscribe(res => {
            let legend = res.map(item => item.label);
            let formatList = res.map(item => {
                //let value = Math.round((item.labelCount / item.labelSumCount)*1000)/10;
                let value = item.labelCount;
                return isNaN(value) ? 0 : value;
            });
            
            let aSeries = res.map((item, index) => {
                let data = new Array(res.length).fill(0);               
                let obj = {
                    type: 'pie',
                    //barWidth: '40%',
                    clockWise: true,
                    selectedOffset: 30, 
                    z: 2,
                    hoverAnimation: false,
                    radius: [71 - index * 5 + '%', 69 - index * 5 + '%'],                   
                    center: ['20%', '55%'],
                    label: {
                        show: false,
                    },
                    labelLine: {
                        show: false,
                    },
                    itemStyle: {
                        normal: {
                            color: aColor[index]['a'],
                        },
                    },                    
                    data: [
                        {
                            value: res[index].labelCount,
                            name: legend[index],
                        },
                        {
                            value: res[index].labelSumCount,
                            name: legend[index],
                            itemStyle: {
                                color: 'rgba(11,49,116,1)',
                                borderWidth: 10,
                            },
                            tooltip: {
                                show: false,
                            },
                            label: {
                                show: false,
                            },
                            hoverAnimation: false,
                        },
                    ],
                    // coordinateSystem: 'polar',
                    // name: item.label,
                    // stack: 'a',
                    // roundCap: true,
                    // itemStyle: {
                    //     color: index <= 11 ? aColor[index]['a'] : aColor[1]['a'],
                    //     barBorderRadius: 50
                    // },
                    // showBackground: true,
                    // backgroundStyle: {
                    //     color: '#0b3174',
                    //     barBorderRadius: 50
                    // }
                };
                return obj;
            });
           
            ////console.log(formatList);
            _this.echartsDepartmentInstance.setOption({
                angleAxis: {
                    type: 'value',
                    min: 0,
                    max: 100,
                    axisLine: {
                        show: false
                    },
                    axisTick: {
                        show: false
                    },
                    splitLine: {
                        show: false
                    },
                    axisLabel: {
                        show: false
                    }
                },
                radiusAxis: {
                    type: 'category',
                    data: legend,
                    z: 100,
                    axisLine: {
                        show: false
                    },
                    axisTick: {
                        show: false
                    },
                    axisLabel: {
                        show: false,
                        fontSize: 10,
                        formatter: function(value, index) {
                            //return formatList[index] + '%';
                            return formatList[index];
                        },
                        textStyle: {
                            color: '#96F5F6'
                        },
                        interval: 0
                    }
                },
                polar: {
                    center: ['10%', '100%']
                },
                tooltip: {
                    show: true,
                    formatter: '{b} : {c}人',
                },
                series: aSeries,
                legend: {
                    top: '10%',
                    right:'15%',
                    icon: 'circle',
                    itemHeight: 15,
                    show: true,
                    data: legend,
                    selectedMode: false,
                    textStyle: {
                        color: '#96F5F6',
                        fontSize: 12
                    },
                    formatter: function (name) {
                        let tarValue;
                        for (var i = 0; i < legend.length; i++) {
                            if (legend[i] == name) {
                                tarValue = legend[i]+" : "+formatList[i]+'人';
                                break;
                            }
                        }                      
                        return tarValue;
                    },
                    pageIconColor: '#fff', //翻页下一页的三角按钮颜色
                    pageIconInactiveColor: '#2F4554', //翻页（即翻页到头时）
                    //pageIconSize: 11, //翻页按钮大小
                    //pageFormatter: '',//隐藏翻页的数字
                    //pageButtonItemGap: -6,//翻页按钮的两个之间的间距
                }
            });
        });
    }
    // 三维严控触发
    setControl(data: any) {
        if (!data || !data['locationMaker']) {
            return;
        }        
        let mac = data['locationMaker']['identifyID'];        
        let currentFeat = this.onlineMarkers.find(item => item.id === mac); 
        //console.log(currentFeat);
        if(!currentFeat)
        {
            this.pMessage.add({severity: 'warn', summary: '提示！', detail: '人员离线，无法操作！'});
            return;
        }    
        if(this.Is3DDisplay==true){
            this.THREE_APP3D.showKeyPersonnelLabel([mac]);
        }    
       
        this.yankongMember && this.cacelContronl();
        this.controlMarker = data;   
        if(this.IsJumpVideoAnalysisSystem==true){
            if (!(this.modelOperates.find(item => item.id === 11))) {
                this.modelOperates.push(this.contronlTool);
            } 
        }else{
            if (!(this.modelOperates.find(item => item.id === 10))) {
                this.modelOperates.push(this.contronlTool);
            } 
        }   
              
        this.yankongMember = data;
        let that=this; 
        if(this.Is3DDisplay==true){
            this.THREE_APP3D.topView();
            this.THREE_APP3D.monitorTo({id: mac}, function(e) {
                that.personControlStatus=true;
                that.currentSelectedModel = currentFeat.mapcode;
                that.lastSelectedModel=currentFeat.mapcode;                           
            }); 
        }else{
            this.THREE_APP.MonitorTo({id: mac}, function(e) {
                that.personControlStatus=true;
                that.currentSelectedModel = currentFeat.mapcode;
                that.lastSelectedModel=currentFeat.mapcode;           
            }); 
        } 
    }
    // 三维严控触发
    setControlForOrg(data: any) {
        if (!data) {
            return;
        }  
        //console.log(data);  
        let MarkInfo = this._olmapService.findTreeNodeRecursive(
            this.markerTreeData[0],
            data,
            PTreeFindIdType.MacID
        );
        //let MarkInfo=this.findMarkerParent('mac'+data);    
        let mac = data;        
        let currentFeat = this.onlineMarkers.find(item => item.id === mac); 
        ////console.log(currentFeat);
        if(!currentFeat)
        {
            this.pMessage.add({severity: 'warn', summary: '提示！', detail: '人员离线，无法操作！'});
            return;
        }          
        this.yankongMember && this.cacelContronl();
        this.controlMarker = MarkInfo['data']; 
        if(this.IsJumpVideoAnalysisSystem==true){
            if (!(this.modelOperates.find(item => item.id === 11))) {
                this.modelOperates.push(this.contronlTool);
            }  
        }else{
            if (!(this.modelOperates.find(item => item.id === 10))) {
                this.modelOperates.push(this.contronlTool);
            }  
        }     
            
        this.yankongMember = MarkInfo['data']; 
        let that=this;       
        if(this.Is3DDisplay==true){
            this.THREE_APP3D.MonitorTo({id: mac}, function(e) {
                that.personControlStatus=true;
                that.currentSelectedModel = currentFeat.mapcode;
                that.lastSelectedModel=currentFeat.mapcode;           
            }); 
        }else{
            this.THREE_APP.MonitorTo({id: mac}, function(e) {
                that.personControlStatus=true;
                that.currentSelectedModel = currentFeat.mapcode;
                that.lastSelectedModel=currentFeat.mapcode;           
            }); 
        } 
    }
    //取消严控
    cacelContronl() {
        console.log("chen----取消严控");
        console.log(this.yankongMember);
        if (this.yankongMember) {
            this.IsNotChange=false;
            let mac = this.controlMarker['locationMaker']['identifyID'];
            console.log(mac);
            let that=this;
            if(this.Is3DDisplay==true){
                this.THREE_APP3D.resetView();               
                this.THREE_APP3D.cancelMonitorTo(function(res) {  
                    console.log(res);             
                }); 
            }else{
                this.THREE_APP.CancelMonitor({id: mac}, function(res) {               
                }); 
            }      
            that.personControlStatus=false;
        }
        this.modelOperates.pop();
        this.yankongMember = null;
    }
    // 人员标签自定义右键菜单
    contextMenu(event: any, node: any) {
        const { isMarker } = node['data'];
        if (isMarker) {
            this.contextItems = [
                {
                    label: '严控',
                    icon: 'fa fa-eye',
                    disabled: !node['data']['memberDianliang'],
                    command: () => this.setControl(node['data']),
                },
                {
                    label: '详细信息',
                    icon: 'fa fa-address-card',
                    command: () => this.showMarkerModel(node['data']),
                },
                {
                    label: '查看当日轨迹',
                    icon: 'pi pi-search',
                    command: () => this.toLocHistory(node),
                },
            ];
        } else {
            this.contextItems = [];
        }
    }
    // contextmenu(e, node) {
    //     e.preventDefault();
    //     const _this = this;
    //     const contextMenu = ContextMenu({
    //         menus: [
    //             {
    //                 name: '严控',
    //                 display: false,
    //                 onClick: function (e) {
    //                     _this.setControl(node['data']);
    //                 }
    //             },
    //             {
    //                 name: '查看详情',
    //                 onClick: function (e) {
    //                     _this.showMarkerModel(node);
    //                 },
    //             },
    //             {
    //                 name: '查看历史轨迹',
    //                 onClick: function (e) {
    //                     _this.toLocHistory({'data': node});
    //                 }
    //             },
    //         ],
    //     });
    //     // tslint:disable-next-line:no-unused-expression
    //     this.menusContext && this.menusContext.classList.add('hidden');
    //     this.menusContext = contextMenu.getInstance();
    //     this.menusContext.style.top = `${e.clientY}px`;
    //     this.menusContext.style.left = `${e.clientX}px`;
    //     this.menusContext.classList.remove('hidden');
    //     document.addEventListener('click', function() {
    //         _this.hideMenu(contextMenu);
    //     });
    // }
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
    ngModelModelDropDownlinkListSelect(event) {       
         console.log('选中的值:', event.value.value);
        //   let downloadA = document.createElement('a');
        //     downloadA.setAttribute('download', '');
        //     downloadA.setAttribute('href', event.value.value);
        //     downloadA.click();
        window.open(event.value.value);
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

    /**
     * TODO 获取巡检统计
     */
    getInspectsCharts() {
        const _this = this;
        _this._dataViewService.getInspectInfoList().subscribe((res: PersonTypeDto[]) => {
            let yData = res.map(item => {
                let obj = {name: item.label, value: Number(item.labelCount)};
                return obj;
            });
            let legend = yData.map(item => item.name);
            _this.aChartsInstance.setOption({
                series: [
                    {
                        data: yData,
                    },
                ],
                tooltip: {
                    formatter: '{b} : {c}次',
                },
                legend: {
                    data: legend,
                    formatter: function (name: string) {
                        let label = yData.filter(
                            (item) => item.name === name
                        );
                        return `${name}:(${label[0]['value']})`;
                    },
                },
            });
        });
    }
     /**
     * TODO 获取巡检统计
     */
     getCustomersList() {
        const _this = this;      
        _this._dataViewService.getTodayCustomerList(_this.customerFilter,_this.customerBlackFlag,_this.customerAlarmFlag).subscribe((res: CustomerInfo[]) => {
           // console.log(res);
            if(_this.g_customerList.length!=res.length){
                _this.g_customerList=[];
                _this.g_customerList=[].concat(res);
               // console.log(_this.g_customerList);
            }           
        });
    }
    //获取今天黑名单以及报警人员对应mac
    getTodayBlackAndAlarmPerson(){
        const _this = this;  
        _this._dataViewService.getCustomerMacListBlackAndAlarm().subscribe((res: string[]) => {  
            if(_this.Is3DDisplay){
                _this.THREE_APP3D.showKeyPersonnelLabel(res);
            }         
           
         });
        
    }
    switchCustomerMode(customerMode: any){
        console.log(customerMode);   
        if(customerMode==0){
            this.customerBlackFlag=false;
            this.customerAlarmFlag=false;
            // this.getCustomersList();
        }else if(customerMode==1){
            this.customerBlackFlag=true;
            this.customerAlarmFlag=false;
            // this.getCustomersList();
        }else if(customerMode==2){
            this.customerBlackFlag=false;
            this.customerAlarmFlag=true;
            // this.getCustomersList();
        }     
        // Get the <i> elements that need to change class
        const icons = document.querySelectorAll('.footer_tool_btn i');
        // Add click event listeners to each <i> element
        icons.forEach(icon => {
            icon.addEventListener('click', function() {
                // Reset classes for all <i> elements
                icons.forEach(icon => icon.classList.remove('footer_tool_btn_check'));

                // Add the 'demo' class to the clicked <i> element
                this.classList.add('footer_tool_btn_check');
            });
        }); 
        this.getCustomersList();       
    }
    changeInputValue(event: Event, name: string){
        console.log(this.customerFilter);        
        this.getCustomersList(); 
    }
// 操作菜单收缩
toOpen(label: string) {
    console.log(label);
    if (!label) {
        return;
    }
    this[label] = !this[label];
}
    /**
     * TODO 获取人员类别统计
     */
    getWorkTypeCharts() {
        const _this = this;
        let aColor = ['rgba(0, 126, 255, .7)', 'rgba(0, 239, 253, .7)', 'rgba(38, 233, 154, .7)', 'rgba(151, 50, 236, .7)', 'rgba(255, 144, 0, .7)'];
        _this._dataViewService.getPersonTypeList().subscribe((res: PersonTypeOnlineDto[]) => {
           console.log(res);
           _this.workTypeList = [].concat(res).map((item, index) => {
               if (index > 4) {
                   item['color'] = aColor[1];
               } else {
                   item['color'] = aColor[index];
               }
               item.show = false;
               return item;
           });
           let onlinePerson = 0, totalPerson = 0;
            _this.workTypeList.forEach(item => {
                onlinePerson += item.labelCount;
                totalPerson += item.labelSumCount;
            });         
           _this.personWorkType = "报警个数: "+ totalPerson+'条';
        });
    }
    /**
     * TODO 获取报警类别统计
     */
    getAlarmInfoTypeCharts() {
        const _this = this;
        let aColor = ['rgba(8, 127, 247, 1)', 'rgba(4, 180, 205, 1)', 'rgba(27, 178, 135, 1)', 'rgba(172, 188, 114, 1)', 'rgba(108, 47, 192, 1)','rgba(182, 122, 48, 1)','rgba(202, 106, 76, 1)','rgba(225, 43, 103, 1)'];
        _this._dataViewService.getAlarmIsComplete().subscribe(res => {
           //console.log(res);
           _this.alarmTypeInfoList = [].concat(res).map((item, index) => {
               if (index > 7) {
                   item['color'] = aColor[1];
               } else {
                   item['color'] = aColor[index];
               }
               item.show = false;
               item.labelCount=item.completeCount+item.noCompleteCount;
              // console.log(item);
               return item;
           });
           let totalAlarm = 0;
            _this.alarmTypeInfoList.forEach(item => {
                totalAlarm += item.labelCount;               
            });         
           _this.alarmSumTypeCount = "报警总数: "+ totalAlarm+'条';
        });
    }
    //取消模型上显示电子围栏
    cacleAlarm() {
        if(this.Is3DDisplay==true){            
            this.alarmOrigin.forEach(item => this.THREE_APP3D.cancelFence({id: "电子围栏-"+item.locAlarm.name}));
        }else{
            this.alarmOrigin.forEach(item => this.THREE_APP.CancelFence({id: "电子围栏-"+item.locAlarm.name}));
        }         
    }
    //取消模型上显示摄像头围栏
    cacleVideo() {
        if(this.Is3DDisplay==true){
            this.videoOrigin.forEach(item => this.THREE_APP3D.cancelFence({id: "摄像头区域-"+item.name}));
        }else{
            this.videoOrigin.forEach(item => this.THREE_APP.CancelFence({id: "摄像头区域-"+item.name}));
        }
    }
    //取消模型上显示摄像头围栏
    cacleExamine() {
        if(this.Is3DDisplay==true){           
            for (let i = 0; i < this.ExamineAreaGeoList.length; i++) {
                let item = this.ExamineAreaGeoList[i];  
                let geoArr=item.regionGeojsonStr.split("$");
                let ss=0;
                geoArr.forEach(element => {
                    if(element!=''){                                          
                        ss=ss+1;                       
                        this.THREE_APP3D.closeFence({id: '考核区域-'+item.name+(ss).toString()});
                    }                    
                }); 
            }
        }
    }
    handleClickMenu(item, index) {
        switch (index) {
            case 0:  
                if(this.Is3DDisplay==true){
                    //三维返回上一级
                    this.THREE_APP3D.previousLevel(); 
                    //this.THREE_APP3D.topView(); 
                    //this.THREE_APP3D.ShowBuildTag();
                    // this.THREE_APP3D.updataLab({
                    //     id:"0000000004BE",
                    //     content:"张三"+Math.random()
                    //   })
                }else{
                    //二维返回总图
                    this.ngModelMapSelect(0);
                }           
                break;
            case 1:
                // 复位                
                if(this.Is3DDisplay==true){ 
                    this.THREE_APP3D.resetView();
                }else{
                   this.THREE_APP.Reset();
                }   
                break;            
            case 2:
                //场景旋转
                if(this.Is3DDisplay==true){ 
                   
                    if (!this.modelOperates[index]['checked']) {
                        this.modelOperates[index]['checked'] = true;
                        this.THREE_APP3D.applyRotate({
                            autoRotateSpeed:0.8   // 旋转速度
                        });
                    } else {
                        this.modelOperates[index]['checked'] = false;
                        this.THREE_APP3D.stopRotate();
                    }
                }               
                break;
            case 3:                        
                // 电子围栏                
                if (!this.modelOperates[index]['checked']) {
                    this.modelOperates[index]['checked'] = true;
                    this.initRegionData();
                } else {
                    this.modelOperates[index]['checked'] = false;
                    this.cacleAlarm();
                }
                break;
            case 4:               
                // 摄像头区域 
                if (!this.modelOperates[index]['checked']) {
                    this.modelOperates[index]['checked'] = true;
                    this.getIpCameras();
                } else {
                    this.modelOperates[index]['checked'] = false;
                    this.cacleVideo();
                }
                break;
            case 5:
                this.showElectricModel();
                break;
            case 6:
                // 人员标签               
                if (!this.modelOperates[index]['checked']) {                 
                   this.modelOperates[index]['checked'] = true;
                   if(this.Is3DDisplay==true){
                    // this.onlineMarkers.forEach(item => {
                    //     let marker = {id: item.id, name: item.name};
                    //     this.THREE_APP3D.showPersonLabel(marker, function (res) {
                    //     })
                    //     });
                    // this.onlineWifis.forEach(item => {
                    //     let marker = {id: item.id, name: item.name};
                    //     this.THREE_APP3D.showPersonLabel(marker, function (res) {
                    //     })
                    // }); 
                    // this.AllOutLineMarkOrg.forEach(item => {
                    //     let marker = {id: item.mac, name: "离线"};
                    //     //console.log(marker);
                    //     this.THREE_APP3D.showPersonLabel(marker, function (res) {
                    //     })
                    // });  
                    this.THREE_APP3D.showBuildLabel();
                    this.THREE_APP3D.showPersonLabel();                   
                   }else{
                    this.personTagInfo.forEach(item => {                                     
                        this.THREE_APP.ShowPersonTag(item);
                       });
                   }
                } else {
                    this.modelOperates[index]['checked'] = false;
                    if(this.Is3DDisplay==true){
                        this.THREE_APP3D.cancelBuildLabel();
                        this.THREE_APP3D.cancelPersonLabel();
                        // this.onlineMarkers.forEach(item => this.THREE_APP3D.cancelPersonLabel({id: item.id}));
                        // this.onlineWifis.forEach(item => this.THREE_APP3D.cancelPersonLabel({id: item.id}));
                        // this.AllOutLineMarkOrg.forEach(item => this.THREE_APP3D.cancelPersonLabel({id: item.mac}));  
                       }else{
                        this.personTagInfo.forEach(item => this.THREE_APP.CancelPersonTag({id: item.id}));
                       }
                }
                break;
            // case 7:
            //     //显示建筑物标签
            //     if (!this.modelOperates[index]['checked']) {
            //         this.modelOperates[index]['checked'] = true;
            //         if(this.Is3DDisplay==true){
            //             this.THREE_APP3D.showBuildLabel();
            //         }                    
            //     } else {
            //         this.modelOperates[index]['checked'] = false;
            //         if(this.Is3DDisplay==true){
            //             this.THREE_APP3D.cancelBuildLabel();
            //         }                    
            //     }
            //     break;
            // case 8:               
            //     // 考核区域 
            //     if (!this.modelOperates[index]['checked']) {
            //         this.modelOperates[index]['checked'] = true;
            //         if(this.Is3DDisplay==true){
            //             this.getExamineArea();
            //         }   
                  
            //     } else {
            //         this.modelOperates[index]['checked'] = false;
                    
            //         if(this.Is3DDisplay==true){
            //             this.cacleExamine();
            //         } 
            //     }
            //     break;
            case 7:               
                // 显示离线人员位置
                if (!this.modelOperates[index]['checked']) {
                    this.modelOperates[index]['checked'] = true;
                    //显示
                    if(this.Is3DDisplay==true){
                        this.ShowOutLineMark();
                    } 
                } else {
                    this.modelOperates[index]['checked'] = false;
                    //隐藏
                    if(this.Is3DDisplay==true){
                        this.cacleOutLineMark();
                    } 
                }
                break;
            case 8:               
                // 自动跟踪 
                if (!this.modelOperates[index]['checked']) {
                    this.modelOperates[index]['checked'] = true;
                    if(this.Is3DDisplay==true){
                        console.log(this.modelOperates[index].title);
                        if(this.modelOperates[index].title=='自动跟踪'){
                            this.modelOperates[index].title='强制跟踪';
                            this.modelOperates[index].icon='inhand';
                            this.AlarmFirst=false;
                        }else{
                            this.modelOperates[index].title='自动跟踪';
                            this.modelOperates[index].icon='alarmInfo';
                            this.AlarmFirst=true;
                        }
                    }   
                  
                } else {
                    this.modelOperates[index]['checked'] = false;                    
                    if(this.Is3DDisplay==true){
                        if(this.modelOperates[index].title=='自动跟踪'){
                            this.modelOperates[index].title='强制跟踪';
                            this.modelOperates[index].icon='inhand';
                            this.AlarmFirst=false;
                        }else{
                            this.modelOperates[index].title='自动跟踪';
                            this.modelOperates[index].icon='alarmInfo';
                            this.AlarmFirst=true;
                        }
                    } 
                }
                break;            
            // case 10:               
            //     if (!this.modelOperates[index]['checked']) {
            //         this.modelOperates[index]['checked'] = true;
            //         //显示
            //         if(this.Is3DDisplay==true){
            //             let pointObj = {
            //                 id: 'floor10',
            //                 type: "location10",
            //                 points: [{ x: 990, y: 650 }],
            //                 height: 0,
            //                 map: 0,
            //                 connect: false
            //             };
            //             this.THREE_APP3D.setPoints(pointObj);  
            //         } 
            //     } else {
            //         this.modelOperates[index]['checked'] = false;
            //         //隐藏
            //         if(this.Is3DDisplay==true){
            //             this.THREE_APP3D.offline({id: 'floor10'},function(res){                                       
            //             });
            //         } 
            //     }
            //     break;
            // case 11:               
            //     if (!this.modelOperates[index]['checked']) {
            //         this.modelOperates[index]['checked'] = true;
            //         //显示
            //         if(this.Is3DDisplay==true){
            //             let pointObj = {
            //                 id: 'floor11',
            //                 type: "location11",
            //                 points: [{ x: 990, y: 650 }],
            //                 height: 0,
            //                 map: 0,
            //                 connect: false
            //             };
            //             this.THREE_APP3D.setPoints(pointObj);  
            //         } 
            //     } else {
            //         this.modelOperates[index]['checked'] = false;
            //         //隐藏
            //         if(this.Is3DDisplay==true){
            //             this.THREE_APP3D.offline({id: 'floor11'},function(res){                                       
            //             });
            //         } 
            //     }
            //     break;
            // case 12:               
            //     if (!this.modelOperates[index]['checked']) {
            //         this.modelOperates[index]['checked'] = true;
            //         //显示
            //         if(this.Is3DDisplay==true){
            //             let pointObj = {
            //                 id: 'floor12',
            //                 type: "location12",
            //                 points: [{ x: 990, y: 650 }],
            //                 height: 0,
            //                 map: 0,
            //                 connect: false
            //             };
            //             this.THREE_APP3D.setPoints(pointObj);  
            //         } 
            //     } else {
            //         this.modelOperates[index]['checked'] = false;
            //         //隐藏
            //         if(this.Is3DDisplay==true){
            //             this.THREE_APP3D.offline({id: 'floor12'},function(res){                                       
            //             });
            //         } 
            //     }
            //     break;
            case 9:
                if(this.IsJumpVideoAnalysisSystem==true){
                    //console.log('跳转链接');
                    let downloadA = document.createElement('a');
                    downloadA.setAttribute('download', '');
                    downloadA.setAttribute('href', this.VideoAnalysisSystemURL);
                    downloadA.click();
                    // if (!this.modelOperates[index]['checked']) {
                    //     this.modelOperates[index]['checked'] = true;
                    //     if(this.Is3DDisplay==true){
                    //        // this.THREE_APP3D.topView();
                    //        //下行报警 给所有卡下发下行报警
                    //        this.UploadAlarm();
                    //     }                    
                    // } else {
                    //     this.modelOperates[index]['checked'] = false;
                    //     if(this.Is3DDisplay==true){
                    //        // this.THREE_APP3D.resetView();
                    //        //下行报警 给所有卡下发下行报警
                    //        this.UploadAlarm();
                    //     }                    
                    // }
                }else{
                    //取消严控
                    this.cacelContronl();
                }                
                break;
            case 10:
                //取消严控
                this.cacelContronl();
                break;
        }
    }
    //显示离线标签位置
    ShowOutLineMark(){
         // 清楚所有已经绘制的标签          
         let self = this;
         self.AllOutLineMarkOrg=[];
         this._servicesHomeService
             .getOutLineMarkerLocatoin()
             .subscribe((result) => {
                 console.log(result);
                 for (let i = 0; i < result['values'].length; i++) {                   
                     let macAddr = result['values'][i].mac.substring(3);  
                     let loc_x = result['values'][i].loc_x;  
                     let loc_y = result['values'][i].loc_y;  
                     let map_num = result['values'][i].map_num;  
                     self.AllOutLineMarkOrg.push({"mac":macAddr,"loc_x":loc_x,"loc_y":loc_y,"map_num":map_num});   
                     let pointObj = {
                        id: macAddr,
                        type: "location2",
                        points: [{ x: loc_x, y: loc_y }],
                        height: 0,
                        map: map_num,
                        connect: false
                    };
                    self.THREE_APP3D.setPoints(pointObj);                              
                 }                
                 //console.log(self.AllOutLineMarkOrg);       
             });   
    }
    //隐藏离线标签位置
    cacleOutLineMark(){
        let self = this;
        this.AllOutLineMarkOrg.forEach(element1 => {                   
            self.THREE_APP3D.offline({id: element1.mac},function(res){                                       
            });
        });
    }
    //下行报警
    UploadAlarm(){
        this._dataViewService
             .uplaodDataControlCardByNoPara()
             .subscribe((result) => {
                 console.log(result);                    
             });   
    }
    SetStartPoint(){
        let locationInfo = this.SimulateLocation.split('|');
        //console.log(locationInfo);
        let macAddr=locationInfo[0];
        let startPointX=parseInt(locationInfo[1]);
        let startPointY=parseInt(locationInfo[2]);
        let endPointX=parseInt(locationInfo[3]);
        let endPointY=parseInt(locationInfo[4]);
        let mapCode_=parseInt(locationInfo[5]);
        let pointObj = {
            id: macAddr+'location13',
            type: "location13",
            points: [{ x: startPointX, y: startPointY }],
            height: 0,
            map: mapCode_,
            connect: false
        };
        this.THREE_APP3D.setPoints(pointObj);
        pointObj = {
            id: macAddr+'location14',
            type: "location14",
            points: [{ x: endPointX, y: endPointY }],
            height: 0,
            map: mapCode_,
            connect: false
        };
        this.THREE_APP3D.setPoints(pointObj);
        this.AstarPathInfo.macaddress=macAddr;
        this.AstarPathInfo.mapCode=mapCode_;
        this.AstarPathInfo.startPointX=startPointX;
        this.AstarPathInfo.startPointY=startPointY;
        this.AstarPathInfo.endPointX=endPointX;
        this.AstarPathInfo.endPointY=endPointY;
        let self=this;
        this._DeviceInHandInfoServiceProxy.createAStarPath(self.AstarPathInfo).subscribe(res => {

        })

    }
    CancelSetStartPoint(){
        let locationInfo = this.SimulateLocation.split('|');
        //console.log(locationInfo);
        let macAddr=locationInfo[0];
        this.THREE_APP3D.offline({id: macAddr+'location13'},function(res){                                       
        });
        this.THREE_APP3D.offline({id: macAddr+'location14'},function(res){                                       
        });
    }
    handleRtspSelect() {
        this.showRtspSelect = !this.showRtspSelect;
    }
    /**
     * TODO 区域超员统计列表
     */
    handlerOverFlowPerson() {
        const _this = this;
        _this._dataViewService.getOverflowPeopleList().subscribe(res => {
           // //console.log(res);
           _this.aOverFlowPerson = res;
        });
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
                        this.setControl(markerTreeNode['data']);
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
      // console.log(result);    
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
      
        _this.alarmHistoryInfo_filter=_this.alarmHistoryInfo.filter(item=>item.alarmHistory.alarmType==_this.currentSelectAlarmInfo);
        // _this.alarmHistoryInfo_filter.sort((b, a) => {   
        //     return a.alarmHistory.generateTime - b.alarmHistory.generateTime;
        // })    
        //console.log(_this.alarmHistoryInfo_filter);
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
                this.onHidealarmDeal();              
            });
  }
  //单击报警饼状图
    handleSingleClickProhress(item: any) {        
        this.currentSelectAlarmInfo=parseInt(this.alarmType[item.label]);
        this.getAlarmHistories();
    }
 
    private getTreeDataFromServer1(): void {
        let self = this;
        this._organizationUnitService
            .getOrganizationUnitsWithMarkers()
            .subscribe(
                (result: ListResultDtoOfMarkerOrganizationUnitViewDto) => {
                    if (result) {
                        result.items.forEach((item) => {
                            if (item.id === 0) {
                                // 收集mac地址，用于判断返回标签的合法性
                                self.aOriginalMarker.push({
                                    mac:
                                        'mac' +
                                        item['locationMaker']['identifyID'],
                                    parentId: item['parentId'],
                                });
                            }
                            if (!item.isMarker) {                               
                                self.parentsOriginal.push(item);
                            }
                        });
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
                        //self.map.setTarget(self.mapDivView.nativeElement);
                        if (
                            self.markerTreeData &&
                            self.markerTreeData.length > 0
                        ) {
                            this.markerTreeData[0].expanded = true;
                        }
                        // this.mapIsLoading = false;
                        this.origainalLoading = false;
                    }
                }
            );
    }

    getDeviceList() {       
        this._ZH_WifiInfoServiceProxy
            .getAll(
                '', 
                '',
                0,
                1000
            )
            .subscribe((result) => {
                //console.log(result);
               
            });
    }
    // 修正Y坐标
	correctRegionY(coordinates: any) {
		if (Object.prototype.toString.call(coordinates) === '[object Array]') {
            console.log(this.extent);
			coordinates[1] = this.extent[3] - coordinates[1];
			return coordinates;
		}
		return [];
	}
    login() {
        var password = 'Admin123456';
        var username = 'pdfygl';
        var ipaddr = '172.21.172.214';  
    }

    
}
