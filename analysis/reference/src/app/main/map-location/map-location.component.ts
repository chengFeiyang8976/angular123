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
import { EventManager } from '@angular/platform-browser';
import { Router } from '@angular/router';
import { Map, View, Overlay } from 'ol';
import ImageLayer from 'ol/layer/Image';
import Static from 'ol/source/ImageStatic';
import Projection from 'ol/proj/Projection';
import { getCenter, Extent } from 'ol/extent';
import Feature from 'ol/Feature';
import Point from 'ol/geom/Point';
import Polygon from 'ol/geom/Polygon';
import VectorSource from 'ol/source/Vector';
import VectorLayer from 'ol/layer/Vector';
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
    AStarDataServiceProxy,
    AStarDataForViewDto,
} from '@shared/service-proxies/service-proxies';
import {
    ServicesLightService,
    ServicesMarkersService,
    ServicesControlService,
    ServicesEnergyService,
    ServicesAlarmControlService
} from '@shared/service-light/service-light';
import { MonitorService } from '@shared/monitor/montior';
import { ServicesHomeService } from '@shared/service-home/service-home';

import { ArrayToTreeConverterService } from '@shared/utils/array-to-tree-converter.service';
import { MapSignalrService } from './maplocation.services';
import {
    CalculateService,
    IMapAxis,
} from '@app/shared/common/calculate.service';
import { DisplayService } from '@app/shared/common/display.service';
import { Icon, Style, Stroke, Fill, Text as olText } from 'ol/style';
import { Select } from 'ol/interaction';
import { pointerMove } from 'ol/events/condition';
import {
    OlmapService,
    PTreeFindIdType,
} from '@app/shared/common/olmap.service';
import { unByKey } from 'ol/Observable';
import LineString from 'ol/geom/LineString';
import GeoJSON from 'ol/format/GeoJSON';
import * as moment from 'moment';
import IconAnchorUnits from 'ol/style/IconAnchorUnits';
import { WSAvcPlayer } from '../../../assets/http-live-player.js';
import { appServices } from '@app/app.services';
import * as _ from 'lodash';
import smooth from 'chaikin-smooth';
import { ServicesOutService } from '@shared/service-outline/service-outline';
import {
    ePieChartOptions,
    personChartOptions,
    GaugeChartOptions,
    LineChartOptions
} from '@app/shared/common/chart/charts';
import { ElecModelComponent } from './elec-model/elec-model.component';
import { Starter } from '../../../assets/EngineFile/js/starter';
import { AStar,Array2D,GetCurrentPOsition,GetRightPosition,Point1,Calculate } from '../../../assets/EngineFile/js/AStar.js';
import { Starter2d } from '../../../assets/src/js/start';
import { ContextMenu } from '@app/shared/common/menu/index';
import { AppConsts } from '@shared/AppConsts';
import { ModelMapping, model_tiles, model_px_switch } from '@app/shared/dict/mapConfig';


@Component({
    selector: 'app-map-location',
    templateUrl: './map-location.component.html',
    styleUrls: ['./map-location.component.scss', './ol.scss', 'mainCore.scss'],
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

        :host >>> .ant-radio-button-wrapper:not(:first-child)::before {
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

        :host >>> .ant-progress-text {
            color: #fff !important
        }
    `]
})


export class MapLocationComponent
    extends AppComponentBase
    implements OnInit, AfterViewInit, OnDestroy, AfterViewChecked, AfterContentChecked, DoCheck, OnChanges {
    @ViewChild('mapDiv', { static: false })
    mapDivView: ElementRef;
    @ViewChild('footMapList', { static: false })
    footMapList: ElementRef;
    @ViewChild('appElecModel', { static: false })
    appElecModel: ElecModelComponent;
    public GeneralMapCode = 1;
    public ePieChartOptions = ePieChartOptions;
    public echartsIntance: any;
    public pieChartLabels: any[] = [];
    public pieChartData: any[];
    //三维模型信息
    public my_model_px_switch = model_px_switch;
    public aTile_list = model_tiles;
    public aTitle_list_Factory=[];//车间列表
    currentSelectedModelName = '室外';//当前模型名称
    currentSelectedModel = 'SW';
    currentModelCode = '01';
    //演示更改
    // currentSelectedModelName='筛分车间5层';//当前模型名称
    // currentSelectedModel = 'SN_SFCJ5';
    // currentModelCode = '01';
    controlMarker: any;
    // 仪表盘
    public gaugeChartOptions = GaugeChartOptions;
    public gChartsIntance: any;
    //折线图
    public lineChartOptions = LineChartOptions;
    public lChartsIntance: any;
    // 人员人员类别柱状图
    public personChartOptions = personChartOptions;
    public zChartsInstance: any;
    audio: any;
    markerImageUrl = './assets/images/People/1/1/2.png';
    markerImageColor = '#ff0000';
    public map: Map;
    public THREE_APP: Starter2d;
    public THREE_APP3D: Starter;    
    public viewer: any;
    public cesium: any;
    public scene: any;
    timer: any;
    showRightBox = true;
    selectedVlabelShows: boolean[] = [false, false, false, false, false];
    markerTreeData: TreeNode[];
    // 原始组织数据
    origainalLoading = true;
    aOriginalMarker: any[] = [];
    newOriginalMarker: any[] = [];
    parentsOriginal: any[] = [];
    parentOrgChen: any[] = [];
    allMarkInfoHeartRate: any[] = [];
    allMarkInfo: any[] = [];
    // 节点追踪
    treeTrackNode = [];
    layerTreeData: TreeNode[];
    staticTreeData: any[];
    // 历史信息
    historyInfo = [];
    poiFeature: Feature;
    poiFeatureID = '';
    poiFeatureName = '--';
    extent: Extent = [0, 0, 2640, 1940];
    childrenMapFeatures: Feature[] = [];
    displayAreaFeatures: Feature[] = []; // 显示角色区域
    // 摄像头电子围栏
    videoAreaFeatures: Feature[] = [];
    displayModal: Boolean;
    isInstallServer: Boolean; // 是否安装ffmpeg本地服务
    isLoadingStaticInfo = false;
    videoAreaGeoList = [];
    monitors: SelectItem[];
    selectedMonitor: string;
    currentMonitorID = 0; // 当前严控监听的摄像头区域ID
    isKill = false;
    isClient = '正在建立连接……';
    defaultMonitor: any[] = []; // 默认播放的监控
    wsavc: any;
    contextItems: MenuItem[]; // 组织机构右键自定义菜单
    yankongMember: object;
    otherInfo = {};
    displayModel = false; // 是否显示大屏监控
    displayModel1 = false;
    markerTemp = { head: '详细信息', value: '' }; // 弹框显示内容
    markerTemp1 = { head: '灯具控制', value: '' }; // 弹框显示内容
    currentClickLightName = '';
    currentClickLightMac = 'E19700004D66';
    alarmType = AlarmType; // 报警类型
    remoteServiceBaseUrl: string = AppConsts.remoteServiceBaseUrl;
    monitorSocket = 'ws://127.0.0.1:10006'; // 客户端视频转码地址
    mapIndex = 0; // 左右箭头切换地图的标识符
    OUT_BOUNDS = 8; // 越界报警标示
    Is3DDisplay = false; //是否为三维展示
    IsOpenDebug=false;//是否开启调试模式
    turnDistance=-1;//转头效果 -1关闭
    IsOpenControlAuthority = false;//是否拥有控制权限
    displayfactoryModel:boolean;//车间列表显示
    PermissionView = false;//只查看权限
    IsOpenHeatRate = false;//是否开启人员心率显示
    displayElectronModel: boolean;//需充电人员
    displayLightAlarmInfo: boolean;//报警弹窗显示
    electronTemp: string;//需充电人员
    formatCircle = (percent: number) => `${percent}`;
    IsXiaoBaoDang: true;
    g_map2d:any[] = []; // A星算法数组

    //XiaoBaoDangModelOrder=['原煤仓','3101栈桥','2101栈桥','3201栈桥','2201栈桥','主洗车间','预筛车间','8009栈桥','2217栈桥','3129/3130栈桥','2227栈桥','1号转载点','2302栈桥','8010栈桥','上仓皮带中驱','901栈桥','8001/8002栈桥(仓)','902栈桥','8003/8004栈桥(仓)','终筛车间','块煤仓','8001/8002栈桥(驱)','8004栈桥','8003/8004栈桥(驱)','末煤仓','浓缩池'];
    XiaoBaoDangModelOrder=['主洗车间','准备车间','块煤仓','原煤仓','产品仓'];


    constructor(
        injector: Injector,
        public router: Router,
        public _zone: NgZone,
        private _calcService: CalculateService,
        private _olmapService: OlmapService,
        private _mapLocatonSignalrService: MapSignalrService,
        private _organizationUnitService: OrganizationUnitServiceProxy,
        private _aStarDataService:AStarDataServiceProxy,
        private _arrayToTreeConverterService: ArrayToTreeConverterService,
        private _lMapsServiceProxy: LMapsServiceProxy,
        private _monitorService: MonitorService,
        private _ipCamerasServiceProxy: IpCamerasServiceProxy,
        private _alarmInfoServiceProxy: LocAlarmsServiceProxy,
        private _appServices: appServices,
        private _servicesHomeService: ServicesHomeService,
        private cd: ChangeDetectorRef,
        private _outService: ServicesOutService,
        private _servicesLight: ServicesLightService,
        private _controlService: ServicesControlService,
        private _energyService: ServicesEnergyService,
        private _alarmControlService: ServicesAlarmControlService,
        private _markersService: ServicesMarkersService,
        private eventManager: EventManager
    ) {
        super(injector);
    }

    currentLayer: GetLMapForViewDto;
    layer: ImageLayer;
    layerSource = new Static({
        attributions: 'loading',
        url: '/assets/images/loading.png',
    });
    features: Feature[] = [];
    styleImage = new Style({
        image: new Icon({
            anchor: [0.5, 175],
            // offset:[0,10],
            //图标缩放比例
            scale: 0.25,
            //透明度
            opacity: 0.75,
            //图标的url
            src: './assets/images/list2.png',
        }),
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
    regionStyle = new Style({
        fill: new Fill({
            color: 'rgba(255, 255, 255, 0.0)',
        }),
        stroke: new Stroke({
            color: '#ff0000',
            width: 2,
            lineDash: [10, 6],
        }),
    });
    vectorSource = new VectorSource({
        features: this.features,
        attributions: '',
    });
    childrenLayerSource = new VectorSource({
        features: this.childrenMapFeatures,
        attributions: 'childenLayer',
    });
    videoAreaLayerSource = new VectorSource({
        features: this.videoAreaFeatures,
        attributions: 'videoAreaSource',
    });
    displayAreaLayerSource = new VectorSource({
        features: this.displayAreaFeatures,
    });
    regionMapFeatures: Feature[] = [];
    regionLayerSource = new VectorSource({
        features: this.regionMapFeatures,
        attributions: '',
    });
    markLayer = new VectorLayer({
        source: this.vectorSource,
    });
    childrenMapLayer = new VectorLayer({
        source: this.childrenLayerSource,
    });
    displayAreaMapLayer = new VectorLayer({
        source: this.displayAreaLayerSource,
    });
    regiondisplayLayer: VectorLayer = new VectorLayer({
        source: this.regionLayerSource,
    });
    videoFeatures: Feature[] = [];
    selectFeature: any = null;
    selectPointerMove = new Select({
        condition: pointerMove,
        multi: true,
        hitTolerance: 1,
        layers: [this.markLayer],
    });
    duration = 1000;
    listenerKey: any;
    locationTime: any;
    alarmRegionTimer: any; // 电子围栏定时
    locationMaker: any; // 人员详细信息
    isMac: boolean;
    showBrounds: boolean; // 越界报警是否启动
    // 用户登录基础信息
    baseInfo: string = window.localStorage.getItem('baseInfo');
    isInitDisplay = false; // 是否初始化了显示区域
    disService: DisplayService;
    aMarkerPrePoint: any[] = [];
    //记录灯的标签列表信息
    lightPointInfo: any[] = [];
    lightPointIdList: any[] = [];
    lightIdAndMacList: any[] = [];
    //记录打开过灯标签的mac列表
    lightMacList: any[] = [];
    //所有灯开启和关闭的标志位
    StatusopenLight111 = false;
    //切换所有灯开启模式的标志位
    StatusLightMode = false;
    showDisplayRegion: boolean =
        abp.setting.get('AppConfig:IsOpenAccordingRole') === 'true';
    intervalID = null;
    markerInt = 0;
    dormatMarkers: any[] = [];
    show_light_close: boolean = window.localStorage.getItem('light') === '1';
    // 休眠标签定时器
    dormateTimer: any;
    modelOperates = [
        {
            id: 1,
            icon: 'tags',
            checked: false,
            title: '人员标签'
        },
        {
            id: 2,
            icon: 'map-marker',
            checked: false,
            title: '显示建筑物标签'
        },
        {
            id: 3,
            icon: 'refresh',
            checked: false,
            title: '模型复位'
        },
        {
            id: 4,
            icon: 'chevron-left',
            checked: false,
            title: '返回上一级'
        },
        {
            id: 5,
            icon: 'power-off',
            checked: false,
            title: '关闭或开启所有灯'
        },
        {
            id: 6,
            icon: 'clone',
            checked: false,
            title: '切换灯控模式'
        },
        {
            id: 7,
            icon: 'mobile',
            checked: false,
            title: '需充电人员'
        },
        //     {
        //     id: 3,
        //     icon: 'control',
        //     checked: false,
        //     title: '控台标签'
        // },
        //     {
        //     id: 4,
        //     icon: 'alert',
        //     checked: true,
        //     title: '亮灯'
        // }
        //     {
        //     id: 5,
        //     icon: 'trademark-circle',
        //     checked: true,
        //     title: '模型标签'
        // }
        {
            id: 8,
            icon: 'eye',
            checked: false,
            title: '车间列表'
        }
    ];
    contronlTool = {
        id: 9,
        icon: 'times',
        checked: true,
        title: '取消严控'
    };
    lightListStatic: any[] = [];
    light_list = [];
    showLightList: boolean;
    // 左侧在线人员列表
    realMarkerList: any[] = [];
    equipmentStatic = {
        offlineControlTableCount: 0,
        offlineLightCount: 0,
        onlineControlTableCount: 0,
        onlineLightCount: 0
    };
    all_light_list: any[] = [];
    all_control_list: any[] = [];
    // 灯控定时器
    all_light_timer: any;
    // 灯控报警信息列表
    light_alarm_list: any[] = [];
    // 人员报警信息统计
    person_alarm_list: any[] = [];
    // 人员列表和组织
    ori_markers: any[] = [];
    ori_markers_chen: any[] = [];
    ori_label: string;
    person_total: number;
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
    current = 2;
    // 报警栏目切换
    tabAlarmTitle = '灯具报警';
    // 模型标签显示隐藏控制状态
    model_show_status = true;
    // 左侧菜单
    left_menu_close: boolean;
    right_menu_close: boolean;
    lcCollection: any;
    // 当前选中的车间
    currentMovePri: null;
    lcTitle = {
        '主洗车间:1层': 'zxcj1',
        '主洗车间:2层': 'zxcj2',
        '主洗车间:3层': 'zxcj3',
        '主洗车间:4层': 'zxcj4',
        '主洗车间:5层': 'zxcj5',
        '主洗车间:6层': 'zxcj6',
        '主洗车间:7层': 'zxcj7',
        '主洗车间': 'zxcj',
        '原煤仓': 'ymc',
        '浓缩池': 'nsc',
        '浓缩池1': 'nsc',
        '浓缩池2': 'nsc',
        '浓缩池3': 'nsc',
        '产品仓13楼': 'cpc13',
        '产品仓': 'cpc',
        '介质库': 'jzk',
        '筛分车间': 'sfcj',
        '筛分车间:1层': 'sfcj1',
        '筛分车间:2层': 'sfcj2',
        '筛分车间:3层': 'sfcj3',
        '筛分车间:4层': 'sfcj4',
        '筛分车间:5层': 'sfcj5'
    };
    model_dict = {
        'SW': '厂区三维',
        'SNZXCJ': '主洗车间',
        'SNYMC': '原煤仓',
        'ZX1': '主洗一层',
        'ZX2': '主洗二层',
        'ZX3': '主洗三层',
        'ZX4': '主洗四层',
        'ZX5': '主洗五层',
        'ZX6': '主洗六层',
        'ZX7': '主洗七层',
        'YMC1': '原煤仓一号'
    };
    currentScene = 'SN_WY';
    lc = [{
        'baseHeight': 4.22,
        'floorNum': 7,
        'floorHeight': 4.5,
        'center': [110.184322, 39.288827, 61.81],
        'HeadingPitchRoll': [0, 0, 0],
        'Translation': [0, 0, 0],
        'dimensions': [30, 42, 4.5],
        'name': '主洗车间'
    }, {
        'baseHeight': 8.22,
        'floorNum': 1,
        'floorHeight': 8.5,
        'center': [110.184684, 39.289025, 12.5],
        'HeadingPitchRoll': [0, 0, 0],
        'Translation': [0, 0, 0],
        'dimensions': [21.5, 21.5, 12.5],
        'name': '浓缩池1'
    }, {
        'baseHeight': 8.22,
        'floorNum': 1,
        'floorHeight': 8.5,
        'center': [110.184725, 39.288801, 8],
        'HeadingPitchRoll': [0, 0, 0],
        'Translation': [0, 0, 0],
        'dimensions': [21.5, 21.5, 12.5],
        'name': '浓缩池2'
    }, {
        'baseHeight': 8.22,
        'floorNum': 1,
        'floorHeight': 8.5,
        'center': [110.184770, 39.288577, 12.5],
        'HeadingPitchRoll': [0, 0, 0],
        'Translation': [0, 0, 0],
        'dimensions': [21.5, 21.5, 12.5],
        'name': '浓缩池3'
    }, {
        'baseHeight': 42.00,
        'floorNum': 1,
        'floorHeight': 17.5,
        'center': [110.185969, 39.288338, 90.28],
        'HeadingPitchRoll': [0, 0, 0],
        'Translation': [0, 0, 0],
        'dimensions': [35, 111, 16.5],
        'name': '产品仓13楼'
    }, {
        'baseHeight': -10.28,
        'floorNum': 1,
        'floorHeight': 29.28,
        'center': [110.185969, 39.288338, -14.28],
        'HeadingPitchRoll': [0, 0, 0],
        'Translation': [0, 0, 0],
        'dimensions': [35, 111, 60.28],
        'name': '产品仓'
    }, {
        'baseHeight': 8.22,
        'floorNum': 1,
        'floorHeight': 8.5,
        'center': [110.185206, 39.288611, 18.72],
        'HeadingPitchRoll': [0, 0, 0],
        'Translation': [0, 0, 0],
        'dimensions': [30, 27, 8.5],
        'name': '介质库'
    }, {
        'baseHeight': 4.97,
        'floorNum': 1,
        'floorHeight': 66.5,
        'center': [110.183301, 39.289654, 66],
        'HeadingPitchRoll': [0, 0, 0],
        'Translation': [0, 0, 0],
        'dimensions': [43, 84, 120.5],
        'name': '原煤仓'
    }, {
        'baseHeight': 5.22,
        'floorNum': 5,
        'floorHeight': 5.5,
        'center': [110.182169, 39.289450, 33.05],
        'HeadingPitchRoll': [0, 0, 0],
        'Translation': [0, 0, 0],
        'dimensions': [30, 68, 5.5],
        'name': '筛分车间'
    }];
    boardLc = [{
        id: 'zxcj',
        name: 'zxcj.png',
        center: [110.184322, 39.288827, 81.81]
    }, {
        id: 'ymc',
        name: 'ymc.png',
        center: [110.183301, 39.289654, 85.81]
    }, {
        id: 'sfcj',
        name: 'sfcj.png',
        center: [110.182169, 39.289450, 55.81]
    }, {
        id: 'nsc',
        name: 'nsc.png',
        center: [110.184725, 39.288801, 50.81]
    }, {
        id: 'jzk',
        name: 'jzk.png',
        center: [110.185182, 39.288632, 62.81]
    }, {
        id: 'cpc',
        name: 'cpc.png',
        center: [110.185911, 39.288423, 100.28]
    }];
    private titleSet: any;
    public selectedModelName: string;
    public hiddenModelInfo = true;
    isReloaded: boolean;
    // 判断是否加载数据，不在首页不加载
    isLoadData: boolean = this.router.url.includes('mapLocation');

    // 人员严控
    async jianKong(data: any) {
        console.log('jianKong' + data);
        let self = this;
        let MAX_TIME = 66; // 最大轮询数
        let timer: any,
            timeCount = 0;
        // tslint:disable-next-line:no-unused-expression
        this.listenerKey && this.cancelYanKong();
        self.selectMaps(data.mapcode).then(() => {
            let currentItem = window.localStorage.getItem('yk');
            let identifyID = data.locationMaker.identifyID;
            if (currentItem) {
                let formatItem = JSON.parse(currentItem);
                let catchIdentifyID = formatItem.locationMaker.identifyID;
                if (identifyID !== catchIdentifyID) {
                    self.cancelYanKong();
                }
            }
            self.poiFeatureID = 'mac' + identifyID;
            self.poiFeature = self.vectorSource.getFeatureById(
                self.poiFeatureID
            );
            // console.log(self.poiFeature);
            if (self.poiFeature) {
                data = self.set_pio_Feature(data);
            } else {
                timer = setInterval(function () {
                    if (MAX_TIME === timeCount) {
                        clearInterval(timer);
                        return;
                    }
                    if (self.poiFeature) {
                        clearInterval(timer);
                        return;
                    }
                    timeCount = timeCount + 2;
                    self.poiFeature = self.vectorSource.getFeatureById(
                        'mac' + data.locationMaker.identifyID
                    );
                }, 2000);
            }
        });
    }

    set_pio_Feature(data: any) {
        data['control'] = true;
        this.yankongMember = data;
        let ykInfo = Object.assign({}, ...data);
        ykInfo = JSON.stringify(ykInfo);
        window.localStorage.setItem('yk', ykInfo); // 将严控信息加入缓存
        this.poiFeature = this.vectorSource.getFeatureById(
            'mac' + data.locationMaker.identifyID
        );
        this.poiFeatureID =
            'mac' + data.locationMaker.identifyID;
        this.poiFeatureName = this.poiFeature.getProperties()[
            'markname'
        ];
        this.map
            .getView()
            .setCenter(
                getCenter(
                    this.poiFeature.getGeometry().getExtent()
                )
            );
        this.map.getView().setZoom(3);
        return data;
    }

    // 清除严控缓存
    clearYkStorage(): void {
        let currentItem = window.localStorage.getItem('yk');
        // tslint:disable-next-line:no-unused-expression
        currentItem && window.localStorage.removeItem('yk');
    }

    // 取消严控
    cancelYanKong() {
        console.log('取消严控');
        if (!this.poiFeature) {
            return;
        }
        unByKey(this.listenerKey);
        this.yankongMember = {};
        this.poiFeature = null;
        this.poiFeatureName = '--';
        this.clearYkStorage();
    }

    showLabel(event, index): void {
        // if (this.personControlStatus) {
        //     this.pMessage.add({severity: 'warn', summary: '提示！', detail: '严控中，禁止操作！'});
        //     return;
        // }       
        // this.modelOperates[index]['checked'] = !checked;
        // let checkedStatus = !checked;
        if (index === 0) {
            // 人员标签     
           
            if (this.Is3DDisplay == true) {
                if (!this.modelOperates[index]['checked']) {
                    this.modelOperates[index]['checked'] = true;
                    this.realMarkerList.forEach(item => {
                        if (item.name) {
                            console.log(item);
                            this.THREE_APP3D.showPersonLabel({
                                id: item.id,
                                name: item.name
                            }, function (res) {
                            });
                        }
                    });
                } else {
                    this.modelOperates[index]['checked'] = false;
                    this.realMarkerList.forEach(item => {
                        if (item.name) {
                            this.THREE_APP3D.cancelPersonLabel({ id: item.id });
                        }
                    });

                }
            } else {
                if (!this.modelOperates[index]['checked']) {
                    this.modelOperates[index]['checked'] = true;
                    this.realMarkerList.forEach(item => {
                        if (item.name) {
                            this.THREE_APP.ShowPersonTag(item);
                        }
                    });
                } else {
                    this.modelOperates[index]['checked'] = false;
                    this.realMarkerList.forEach(item => {
                        if (item.name) {
                            this.THREE_APP.CancelPersonTag({ id: item.id });
                        }
                    });

                }
            }
            return;
        }
        if (index === 1) {
            //显示建筑物标签
            if (!this.modelOperates[index]['checked']) {
                this.modelOperates[index]['checked'] = true;
                if (this.Is3DDisplay == true) {
                    this.THREE_APP3D.showBuildLabel();
                }
            } else {
                this.modelOperates[index]['checked'] = false;
                if (this.Is3DDisplay == true) {
                    this.THREE_APP3D.cancelBuildLabel();
                }
            }
            // 控制灯具标签
            // let aLight = [];
            //checkedStatus ? this.THREE_APP.openLight() : this.THREE_APP.closeLight();
            // aLight.forEach(item => {
            //     checkedStatus ? this.THREE_APP.openLightLabel(item) : this.THREE_APP.clearLightLabel(item);
            // });
            //关闭灯具标签
            //     if(this.lightMacList.length>0)
            //     {
            //        this.lightMacList.forEach(item=>{
            //              let o = {
            //                 id:item   //灯唯一标识符
            //             };
            //         if(this.Is3DDisplay==true){
            //             this.THREE_APP3D.closeLightLabel(o);
            //         }else{

            //         }

            //        });
            //         this.lightMacList=[];
            //     }
            //     else
            //     {
            //         this.pMessage.add({severity: 'warn', summary: '提示！', detail: '当前没有打开灯具标签！'});
            //     }
            return;
        }
        if (index === 2) {
            // 控制控台标签
            // let aControls = ['7DB35BAD'];
            // aControls.forEach(item => {
            //     checkedStatus ? this.THREE_APP.openLigthControllerLabel(item) : this.THREE_APP.clearLigthControllerLabel(item);
            // });
            //模型复位
            let _this=this;
           
            this.modelReset();
            return;
        }
        if (index === 3) {
            //    开关
            // checkedStatus ? this.THREE_APP.openLight() : this.THREE_APP.closeLight();
            //返回上一级
            // var mapcode = this.getMapByMapId(38); 
            // console.log(mapcode);  
            // if (mapcode.node > 0){
            //     let mapC = parseInt(mapcode.node) - 1;
            //     let mapCode_;
            //     for (let i = 0; i < model_px_switch.length; i++) {
            //         if (model_px_switch[i].pxNum == mapC) {
            //             mapCode_ = model_px_switch[i].modelNum;
            //             break;
            //         }
            //     }
            //     console.log(mapCode_);
            // }
            this.modelGoBack();
            return;
        }
        if (index === 4) {
            //checkedStatus ? this.THREE_APP.openModellab() : this.THREE_APP.closeModellab();
            //关闭或开启所有灯                     
            this.StatusopenLight111 = !this.StatusopenLight111;
            this.openLight111();
            return;
        }
        if (index === 5) {
            // checkedStatus ? this.THREE_APP.openModellab() : this.THREE_APP.closeModellab();
            //切换所有灯到手动模式
            this.StatusLightMode = !this.StatusLightMode;
            this.SwitchLightContronl();
            return;
        }
        if (index === 6) {
            // checkedStatus ? this.THREE_APP.openModellab() : this.THREE_APP.closeModellab();
            //显示需充电人员   
            this.showElectricModel();
            return;
        }
        if (index === 7) {
            //显示车间列表
            this.showFactoryModel();
            return;
        }
        if (index === 8) {
            // checkedStatus ? this.THREE_APP.openModellab() : this.THREE_APP.closeModellab();
            //取消严控
            this.cacelContronl();
            return;
        }
    }
    showFactoryModel() {  
        //车间列表      
        this.displayfactoryModel = true;
       
    }
    showElectricModel() {
        let temp = this.otherInfo['ElectricPerson'];
        this.displayElectronModel = true;
        this.electronTemp = temp || '暂无人员';
    }
    IsChangeElectricModel(flag: boolean) {
        if (flag) {
            let d1 = document.getElementById('需充电人员6');
            d1.setAttribute('style', 'box-shadow: 0px 0px 10px red;');
        } else {
            let d1 = document.getElementById('需充电人员6');
            d1.setAttribute('style', 'box-shadow: 0px 0px 10px #ffd700;');
        }
    }
    //取消严控
    cacelContronl() {
        if (this.personControlStatus) {
            let mac = this.controlMarker['locationMaker']['identifyID'];
            let that = this;
            if (this.Is3DDisplay == true) {
                this.THREE_APP3D.cancelMonitorTo({ id: mac }, function (res) {
                });
            } else {
                this.THREE_APP.CancelMonitor({ id: mac }, function (res) {
                });
            }
            that.personControlStatus = false;
            // this.THREE_APP.CancelMonitor({id: mac}, function() {               
            //     that.personControlStatus=false;
            // });
        }
        this.modelOperates.pop();
        this.yankongMember = null;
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

    openLight(event, item) {
        const { id } = item;
        // this.THREE_APP[`openlight${id}`]();
    }

    clickLightItem(event, item) {
        // console.log(item);
        this.getLightList(item.departMentId);
        this.showLightList = true;
    }

    // 获取灯列表
    getLightList(pid: number) {
        let self = this;
        this._servicesLight.getAllByDepartmentId(
            pid
        ).subscribe(res => {
            // @ts-ignore
            self.light_list = res;
        });
    }
    closePop() {
        document.getElementById('tooltip-view').style.display = 'none';
    }

    // 初始化
    ngOnInit() {
        
        let thisComponent = this;
        console.log("Is3DDisplay:" + AppConsts.Is3DDisplay);
        if (AppConsts.Is3DDisplay == undefined) {
            AppConsts.Is3DDisplay == false;
        }
        if (AppConsts.Is3DDisplay == true) {
            this.Is3DDisplay = true;
        }
        else {
            this.Is3DDisplay = false;
        }
        console.log("IsOpenDebug:" + AppConsts.IsOpenDebug);
        if (AppConsts.IsOpenDebug == undefined) {
            AppConsts.IsOpenDebug == false;
        }
        if (AppConsts.IsOpenDebug == true) {
            this.IsOpenDebug = true;
        }
        else {
            this.IsOpenDebug = false;
        }
        console.log("IsOpenControlAuthority:" + AppConsts.IsOpenControlAuthority);
        if (AppConsts.IsOpenControlAuthority == undefined) {
            AppConsts.IsOpenControlAuthority == false;
        }
        if (AppConsts.IsOpenControlAuthority == true) {
            this.IsOpenControlAuthority = true;
        }
        else {
            this.IsOpenControlAuthority = false;
        }
        console.log("PermissionView:" + AppConsts.PermissionView);
        if (AppConsts.PermissionView == undefined) {
            AppConsts.PermissionView = false;
        }
        if (AppConsts.PermissionView == true) {
            this.PermissionView = true;
        }
        else {
            this.PermissionView = false;
        }
        console.log("IsOpenHeatRate:" + AppConsts.IsOpenHeatRate);
        if (AppConsts.IsOpenHeatRate == undefined) {
            AppConsts.IsOpenHeatRate = false;
        }
        if (AppConsts.IsOpenHeatRate == true) {
            this.IsOpenHeatRate = true;
        }
        else {
            this.IsOpenHeatRate = false;
        }
        console.log("turnDistance:" + AppConsts.turnDistance);
        if (AppConsts.turnDistance == undefined) {
            AppConsts.turnDistance = -1;
        }
        if (AppConsts.turnDistance !=-1 ) {
            this.turnDistance = AppConsts.turnDistance;
        }
        else {
            this.turnDistance = -1;
        }
        //A星算法
        this.getAStarData();
        this.getLightAll();
        this.getLayers();
        this.getAllControls();
        this.getMarkerTotal();
        this.getEnergyStatic();
        this.getEquipmentStatic();
       

        this.getLightOri();
        let loadTimer = setInterval(() => {
            if (thisComponent.loadingPercent > 96) {
                clearInterval(loadTimer);
            }
            thisComponent.loadingPercent++;
        }, 1500);
        this.isMac = /macintosh|mac os x/i.test(navigator.userAgent);
        this.markerImageUrl = abp.setting.get('MapMarker:ImageUrl');
        // 判断电脑系统
        this.isMac = /macintosh|mac os x/i.test(navigator.userAgent);
        this.showBrounds = abp.setting.get('AppConfig:CrossIsOpen') === 'true';
        setTimeout(() => {
            if (!thisComponent.isLoadData) {
                return;
            }

            if (this.Is3DDisplay == true) {
                //三维渲染
                this.initModelThree();
            }
            else {
                //二维渲染
                this.initModelTwo();
            }
           
            this.getAllLights();          
            this.all_light_timer = setInterval(function () {
                if (!thisComponent.isLoadData) {
                    return;
                }                
                thisComponent.getAllLights();
                thisComponent.getEquipmentStatic();
            }, 1000 * 60);
            this.getTreeDataFromServer();
            this.getRealMarker();
            this.getEnergyStatic();
            this.getAlarmList();
        }, 2000);

        // this.eventManager.addGlobalEventListener('window', 'keyup.esc', () => {
        //     thisComponent.THREE_APP.Reset();
        // });

        // 实时获取位置信息
        setTimeout(function () {
            abp.event.on(
                'app.locationService.locationReceived',
                (message) => {
                    if (thisComponent.Is3DDisplay == true) {
                        thisComponent.dealMarkerLocation3D(message); 
                    } else {
                        thisComponent.dealMarkerLocation(message);
                    }
                }
            );
            let yk_exit = window.localStorage.getItem('yk');
            if (yk_exit) {
                yk_exit = JSON.parse(yk_exit);
            }
            let allFeature = thisComponent.vectorSource.getFeatures();
            if (allFeature.length > 0 && !thisComponent.poiFeature && yk_exit) {
                let yk_exit_mac = 'mac' + yk_exit['locationMaker']['identifyID'];
                let feature = allFeature.find(item => item['id_'] === yk_exit_mac);
                feature && thisComponent.jianKong(yk_exit);
            }
        }, 1000);
        
        // });
        // 离线
        abp.event.on(
            'abp.locationService.offlineMessageReceived',
            (message) => {
                thisComponent.offlineMarkerLocation(message.macAddr, false);
            }
        );
        // SOS报警触发
        abp.event.on('abp.alalrm.sos', (message) => {
            // 严控缓存如果存在需要清除
            this.clearYkStorage();
            // 触发严控
            let markerTreeNode = thisComponent._olmapService.findTreeNodeRecursive(
                thisComponent.markerTreeData[0],
                message.mac,
                PTreeFindIdType.MacID
            );
            if (markerTreeNode && markerTreeNode['data']) {
                thisComponent.jianKong(markerTreeNode['data']);
            }
        });
        //心率数据解析
        abp.event.on(
            'abp.locationService.shenYanHeartMessageReceived',
            (message) => {
                if (thisComponent.Is3DDisplay == true) {
                    //神延二维
                } else {
                    //神延二维
                    if (thisComponent.IsOpenHeatRate == true) {
                        console.log(message);
                        let thisComponent = this;
                        let geo = typeof message === 'string' ? JSON.parse(message) : message;
                        let macAddr = geo.mac;
                        console.log(macAddr);
                        console.log(thisComponent.allMarkInfoHeartRate);
                        let isF = thisComponent.allMarkInfoHeartRate.find(x => x.id == macAddr);
                        if (isF) {
                            let newallMarkInfoHeartRate = [];
                            thisComponent.allMarkInfoHeartRate.forEach(element => {
                                if (element.id == macAddr || element.id == 'mac' + macAddr) {
                                    console.log(element.basicInfo);
                                    if (geo.heartRate > 0) {
                                        //模拟血氧为95 96 97
                                        let arr = [95, 96, 97];
                                        let rand = thisComponent.selectFromMessArray(arr);
                                        geo.bloodOxygen = rand;
                                    }
                                    let obj3 = {
                                        id: element.id,
                                        showName: element.showName,
                                        basicInfo: [
                                            { k: element.basicInfo[0].k, v: element.basicInfo[0].v },
                                            // {k:element.basicInfo[1].k,v:element.basicInfo[1].v},
                                            { k: element.basicInfo[1].k, v: element.basicInfo[1].v },
                                            { k: element.basicInfo[2].k, v: element.basicInfo[2].v },
                                            { k: element.basicInfo[3].k, v: element.basicInfo[3].v },
                                            { k: element.basicInfo[4].k, v: element.basicInfo[4].v },
                                            { k: element.basicInfo[5].k, v: geo.heartRate + '次/分钟' },
                                            { k: element.basicInfo[6].k, v: geo.systolicBloodPressure + 'mmHg' },
                                            { k: element.basicInfo[7].k, v: geo.diastolicBloodPressure + 'mmHg' },
                                            { k: element.basicInfo[8].k, v: geo.bloodOxygen + '毫升%' },
                                        ],
                                        avatar: element.avatar,
                                        heightOffset: element.heightOffset
                                    };
                                    console.log(obj3);
                                    newallMarkInfoHeartRate.push(obj3);
                                    thisComponent.THREE_APP.updatePersonInfoById(obj3);
                                }
                            });
                            thisComponent.allMarkInfoHeartRate = newallMarkInfoHeartRate;
                        }
                    }

                }
            }
        );
        // 报警切换视频触发
        abp.event.on('abp.alalrm.monitor', (message) => {
            let geo = message;
            let alarmCoordinate = geo.alarmPoint
                .split(',')
                .map((item) => Number(item));
            let x = parseFloat(alarmCoordinate[0]) || 0,
                y = parseFloat(alarmCoordinate[1]) || 0;
            // 判断报警code和摄像头code是否一致lMapId
            let isCodeFull = this.videoAreaGeoList.find(
                (item) =>
                    parseInt(item.lMapId) === parseInt(geo.peopleMapCode) + 1
            );
        });
        // 报警历史信息
        abp.event.on('abp.alarm.info', (message) => {
            if (message) {
                if (
                    Object.prototype.toString.call(message) === '[object Array]'
                ) {
                    // console.log(message)
                    message.forEach((item) => {
                        const { alarmHistory } = item;
                        let msg = `[${this.alarmType[alarmHistory.alarmType]
                            }]-${alarmHistory.name}:${alarmHistory.relateInfo
                            }-${moment(alarmHistory.generateTime.format()).format(
                                'HH:mm:ss'
                            )}`;
                        this.historyInfo.unshift(msg);
                    });
                } else {
                    this.historyInfo.unshift(message);
                }
            }
        });
        // 统计信息
        // 统计信息
        abp.event.on('abp.locationService.statisticsMessage', (message) => {
            //if (thisComponent.router.url !== '/app/main/mapLocation') { return; }
           // if (thisComponent.router.url !== '/app/main/dataview') { return; }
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
            // console.log(isSelectedDormat)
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
                                // 判断当前角色是否包含该点信息
                                // console.log(!isSelectedDormat && item['sleepMark'] === 1)
                                if (!isSelectedDormat && item['sleepMark'] === 1) {
                                    continue;
                                }
                                if (thisComponent.isInitDisplay) {
                                    let isBelong = thisComponent.disService.JudgeMacIsBelongDisplay(
                                        markerTreeNode,
                                        geo,
                                        item.macAddr
                                    );
                                    // console.log(isBelong, item)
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
                // console.log(otherInfoLabel, element);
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
                    // console.log(tempNode)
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
                            // console.log(need_elec);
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
                if (thisComponent.otherInfo['ElectricPerson']) {
                    thisComponent.IsChangeElectricModel(true);
                } else {
                    thisComponent.IsChangeElectricModel(false);
                }
            });
            // thisComponent.pieChartData = [];
            // thisComponent.pieChartLabels = [];
            // thisComponent.staticTreeData[0].children.forEach((e: any) => {
            //     thisComponent.pieChartLabels.push(e.label);
            //     thisComponent.pieChartData.push({
            //         value: Number(e.data),
            //         name: e.label,
            //     });
            // });
            // console.log(thisComponent.pieChartData);
            // let legend = thisComponent.pieChartData.map(item => item.name);
            // thisComponent.getLightOri(legend, thisComponent.pieChartData);
            // if (!thisComponent.cd['destroyed']) {
            //     thisComponent.cd.detectChanges();
            // }
        });
        // 监听是否更新组织机构，更新后更新缓存
        abp.event.on('abp.origin.update', (message) => {
            thisComponent.getTreeDataFromServer();
        });
        // 开启声光报警关闭装置
        abp.event.on('abp.light.open', () => {
            window.localStorage.setItem('light', '1');
            thisComponent.show_light_close = true;
        });
        this.alarmRegionTimer = setInterval(function () {
            // thisComponent.initRegionData();
        }, 60 * 1000);
        SignalRHelper.initSignalR(() => {
            thisComponent._mapLocatonSignalrService.init();
        });
        this.router.events.subscribe((event) => {
            // console.log(event);
            if (event.constructor.name === 't' && !('state' in event)) { // 当导航成功结束时执行
                // console.log('NavigationEnd:', event);
                if (event['url'].includes('mapLocation') && !thisComponent.isReloaded) {
                    thisComponent.isReloaded = true;
                    // tslint:disable-next-line:no-unused-expression
                    thisComponent.THREE_APP.ReLoadThree();
                    thisComponent.getLightAll();
                } else if (!event['url'].includes('mapLocation')) {
                    thisComponent.isReloaded = false;
                    // tslint:disable-next-line:no-unused-expression
                    thisComponent.THREE_APP.ClearMemory();
                }
            }
        });
    }
    //灯具报警弹窗显示
    initLightAlarmAlert() {
        console.log('灯具报警');
        this.displayLightAlarmInfo = true;
    }
    initModelTwo() {
        let thisComponent = this;
        if (!thisComponent.THREE_APP) {
            thisComponent.THREE_APP = new Starter2d();
            thisComponent.THREE_APP.initEngineContainer({
                container: 'container',
                basicPath: '../../../assets/src/',
                threshold: 50
            }, function (res) {
                thisComponent.right_menu_close = true;
                thisComponent.left_menu_close = true;
                thisComponent.loadingPercent = 100;
                thisComponent.showLoading = true;
                console.log(res);
                for (let i = 0; i < res.length; i++) {
                    if (res[i].mapnum == 0) {
                        thisComponent.currentModelCode = res[i].name;
                        thisComponent.currentSelectedModel = res[i].mapnum;
                        thisComponent.currentSelectedModelName = res[i].name;
                    }
                    let n = res[i].name;
                    let map = res[i].mapnum;
                    thisComponent.aTile_list.push({
                        "id": map,
                        "label": n,
                        "show": true,
                        "code": '01'
                    });
                    thisComponent.my_model_px_switch.push({
                        "modelNum": map,
                        "pxNum": map
                    });
                }
                console.log(thisComponent.aTile_list);
                thisComponent.getAllLights();
                thisComponent.THREE_APP.addListener("clickFactor", function (res) {
                    console.log(res);
                    console.log(res.type);
                    console.log(res.data.id);
                    if (res.type == 2) {
                        if (thisComponent.PermissionView == false) {
                            thisComponent.lightIdAndMacList.forEach(item => {
                                if (item.mac == res.data.id) {
                                    thisComponent.currentClickLightMac = res.data.id;
                                    thisComponent.currentClickLightName = item.name;
                                    thisComponent.markerTemp1.head = "灯具名称:" + item.name;
                                    thisComponent.displayModel1 = true;
                                }
                            });
                        }
                    }

                })
            });
        }
    }
    initModelThree() {
        let thisComponent = this;
        if (!this.THREE_APP3D) {
            console.log(thisComponent.turnDistance);
           // this.THREE_APP3D = new (window as any).Starter();     
            this.THREE_APP3D = new Starter();
            this.THREE_APP3D.initEngineContainer({
                container: 'container',
                basicPath: '../../../assets/EngineFile/src/',               
                setInterpolationInterval: 1000 * 60 * 10,  // 设置计算平滑插值数量周期   默认10分钟计算一次  单位：毫秒
                cycle: 1100,
                turnDistance:3,
                dev: thisComponent.IsOpenDebug
            }, function (res) {
                // let opt={
                //     elevation:10,
                //     azimuth:180
                // };

                //  thisComponent.THREE_APP3D.updateSunParameters(opt);
                console.log(res);
                thisComponent.THREE_APP3D.interpolationPoints(function (res) {
                    console.log(res);
                })
                //对象初始化成功
                if (Number(res.length) > 0) {                    
                    thisComponent.right_menu_close = true;
                    thisComponent.left_menu_close = true;
                    thisComponent.loadingPercent = 100;
                    thisComponent.showLoading = true;
                    thisComponent.aTitle_list_Factory=[];             
                    //初始化完成
                    res.forEach(item => {
                        if (item.isFirst) {
                            thisComponent.my_model_px_switch.push({
                                "modelNum": item.mapnum,
                                "pxNum": item.mapnum
                            });
                            thisComponent.aTile_list.push({
                                "id": item.mapnum,
                                "label": '室外',
                                "show": true,
                                "code": item.mapnum
                            });
                            thisComponent.aTitle_list_Factory.push({
                                "id": item.mapnum,
                                "label": '室外',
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
                            thisComponent.aTitle_list_Factory.push({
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
                    //调整车间列表顺序  
                  
                    if (thisComponent.aTitle_list_Factory.length > 0 && thisComponent.XiaoBaoDangModelOrder.length > 0) {
                        let titleList = [];
                        thisComponent.XiaoBaoDangModelOrder.forEach(item => {
                            for (let index = 0; index < thisComponent.aTitle_list_Factory.length; index++) {
                                const element = thisComponent.aTitle_list_Factory[index];
                                if (element.label == item) {
                                    titleList.push(element);
                                }
                            }
                        })
                        for (let index = 0; index < thisComponent.aTitle_list_Factory.length; index++) {
                            const element = thisComponent.aTitle_list_Factory[index];
                            var flagOrder = false;
                            titleList.forEach(element1 => {
                                if (element.label == element1.label) {
                                    flagOrder = true;
                                }
                            });
                            if (!flagOrder) {
                                titleList.push(element);
                            }
                        }
                        thisComponent.aTitle_list_Factory = titleList;
                    }
                    thisComponent.THREE_APP3D.addListener("onClickPerson", function (res) {
                        console.log(res);
                        if (thisComponent.PermissionView == false) {
                            thisComponent.lightIdAndMacList.forEach(item => {
                                if (item.mac == res.id) {
                                    thisComponent.currentClickLightMac = res.id;
                                    thisComponent.currentClickLightName = item.name;
                                    thisComponent.markerTemp1.head = "灯具名称:" + item.name;
                                    thisComponent.displayModel1 = true;
                                }
                            });
                        }
                    })

                    thisComponent.THREE_APP3D.addListener("sceneChange", function (res) {
                        console.log(res);
                        console.log(thisComponent.aTile_list);
                        let model = thisComponent.aTile_list.find(item => item.id === res.mapNum);
                        if (model && 'code' in model) {
                            thisComponent.currentModelCode = model.code;
                            thisComponent.currentSelectedModel = model.id;
                            thisComponent.mapScroll(thisComponent.currentSelectedModel);
                            thisComponent.currentSelectedModelName = model.label;
                            console.log(thisComponent.currentSelectedModel);
                        }
                    })
                    //标签鼠标滑过效果
                    thisComponent.allMarkInfo = [];
                    let allPersonsGroupArr = thisComponent.markerTreeData[0].children;
                  //  console.log(allPersonsGroupArr);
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
                                    avatar: AppConsts.remoteServiceBaseUrl+p_avatar, // 头像路径
                                    heightOffset:0,
                                    info: [
                                        { k: "mac", v: p_id },
                                        { k: "姓名", v: p_name },
                                        { k: "性别", v: p_sex },
                                        { k: "电话", v: p_phone },
                                        { k: "部门", v: p_department },
                                        { k: "人员类别", v: p_typeOfWork,lineHeightOffset:0 }]
                                };
                                thisComponent.allMarkInfo.push(personInfo);
                               // console.log("12312312321321"+JSON.stringify(personInfo));
                                
                                thisComponent.THREE_APP3D.setPersonInfo(personInfo);
                              
                            }
                        }
                    }
                    
                    thisComponent.getAllLights();
                }

            });

        }
    }

    // 获取休眠标签
    getDormatMarker(checked: boolean) {
        let self = this;
        this._servicesHomeService.getSleepRealDataList().subscribe((result) => {
            self.dormatMarkers = result['values'];
            // console.log(result);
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
    selectFromMessArray(arr: any) {
        return arr[Math.floor(Math.random() * arr.length)];
    }
    /**
     * TODO 显示人员信息弹框
     * @param node 标签
     * @param overlay
     * @param coordinate 坐标
     * @param content 内容
     */
    htmlMarkerInfo(node: any, overlay: Overlay, coordinate: any[], content: any) {
        let markerNode = _.cloneDeep(node);
        let userImgUrl = markerNode.imgUrl ? AppConsts.remoteServiceBaseUrl + markerNode.imgUrl : '/assets/images/head.png';
        content.innerHTML =
            `<div class="clearFloat">
                <div style="float: left;width: 150px;">
                <p style="margin-bottom: 0.3rem;">姓名：${markerNode.label ? markerNode.label : '--'}</p>
                <p style="margin-bottom: 0.3rem;">培训次数：<a href="http://${markerNode.topicUrl}" target="_blank">${markerNode.totalTopic || 0}次</a></p>
                <p style="margin-bottom: 0.3rem;">证书数量：<a href="http://${markerNode.certUrl}" target="_blank">${markerNode.certCount || 0}个</a></p>
                </div>
                <div style="float: left; width: 52px; height: 64px; background-image: url(${userImgUrl}); background-repeat: no-repeat;
                background-size: contain;
                border-radius: 3px;
                background-color: #132133;"></div>
            </div>
            <div>
                <p style="margin-bottom: 0.3rem;">在线学习时长：${markerNode.studyMinute || 0}分钟</p>
                <p style="margin-bottom: 0.3rem;">课题完成率：<a href="http://${markerNode.periodUrl}" target="_blank">${markerNode.periodPercent || 0}%</a></p>
                <p style="margin-bottom: 0.3rem;">测验合格率：<a href="http://${markerNode.testUrl}" target="_blank">${markerNode.testPercent || 0}%</a></p>
            </div>`;
        overlay.setPosition(coordinate);
    }

    htmlDefaultMakerInfo(node: any, overlay: Overlay, coordinate: any[], content: any) {
        let markerNode = _.cloneDeep(node);
        let userImgUrl = markerNode.imgUrl ? AppConsts.remoteServiceBaseUrl + markerNode.imgUrl : '/assets/images/head.png';
        markerNode.data.locationMaker.phoneNum = markerNode.data.locationMaker
            .phoneNum
            ? node.data.locationMaker.phoneNum
            : '--';
        markerNode.data.locationMaker.otherInfo = markerNode.data.locationMaker
            .otherInfo
            ? markerNode.data.locationMaker.otherInfo
            : '--';
        content.innerHTML = `<div class="clearFloat">
            <div style="float: left;width: 150px;">
            <p style="margin-bottom: 0.3rem;">姓名：${markerNode.data.locationMaker.name}</p>
            <p style="margin-bottom: 0.3rem;">电话：${markerNode.data.locationMaker.phoneNum}</p>
            <p style="margin-bottom: 0.3rem;">ID：${markerNode.data.locationMaker.identifyID}</p>
            </div>
            <div style="float: left; width: 52px; height: 64px; background-image: url(${userImgUrl}); background-repeat: no-repeat;
            background-size: contain;
            border-radius: 3px;
            background-color: #132133;"></div>
        </div>
        <div>
            <p style="margin-bottom: 0.3rem;">部门：${markerNode.data.original}</p>
            <p style="margin-bottom: 0.3rem;">人员类别：${markerNode.data.locationMaker.workType || '--'
            }</p>
            <p style="margin-bottom: 0.3rem;">发放时间：${this.formatDateTime(
                markerNode.data.locationMaker.eduTime
                    ? markerNode.data.locationMaker.eduTime.format(
                        'YYYY-MM-DD HH:mm'
                    )
                    : '--'
            )}</p>
            <p style="margin-bottom: 0.3rem;">回收时间：${this.formatDateTime(
                markerNode.data.locationMaker.jiaoDiTime
                    ? markerNode.data.locationMaker.jiaoDiTime.format(
                        'YYYY-MM-DD HH:mm'
                    )
                    : '--'
            )}</p>
            <p style="margin-bottom: 0.3rem;">其他信息：${markerNode.data.locationMaker.otherInfo
            }</p>
        </div>`;
        overlay.setPosition(coordinate);
    }

    onChartInit(event: any, type: number) {
        if (type === 1) {
            this.echartsIntance = event;
        } else if (type === 2) {
            this.gChartsIntance = event;
        } else if (type === 3) {
            console.log("cje--------");
            console.log(event);
            this.zChartsInstance = event;
        } else {
            this.lChartsIntance = event;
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
        this._servicesHomeService
            .getRealMarkerLocatoin()
            .subscribe((result) => {
                // console.log(result);
                for (let i = 0; i < result['values'].length; i++) {
                    self.dealMarkerLocation(result['values'][i], true);
                }
            });
    }

    // 离线
    offlineMarkerLocation(mac: string, isDormat?: boolean) {
        let self = this;
        let macAddr = mac.substring(3);
        // console.log(self.realMarkerList);
        let isLoadModel = self.realMarkerList.find(item => item.id === macAddr);
        console.log(isLoadModel);
        console.log(self.realMarkerList);
        if (isLoadModel != null) {
            self.newOriginalMarker = [];
            self.realMarkerList.forEach((item, index) => {
                if (item['id'] === macAddr) {
                    self.realMarkerList.splice(index, 1);
                }
            });
            for (let i = 0; i < this.ori_markers.length; i++) {
                let item = this.ori_markers[i];
                if (item.locationMaker.identifyID === macAddr) {
                    item.dianLiang = null;
                    this.ori_markers.splice(i, 1);
                    //this.ori_markers.push(item);                    
                    break;
                }
            }
            console.log(self.yankongMember);
            // 判断是否严控，离线后清除严控缓存
            if (self.yankongMember) {
                console.log(self.yankongMember);
                console.log(macAddr);
                if (self.yankongMember['locationMaker'] &&
                    self.yankongMember['locationMaker']['identifyID'] &&
                    self.yankongMember['locationMaker']['identifyID'] === macAddr) {
                    console.log('close');
                    self.modelOperates[self.modelOperates.length - 1]['checked'] = false;
                    self.cacelContronl();
                }
            }
            if (self.Is3DDisplay == true) {
                console.log('下线：' + macAddr);
                self.THREE_APP3D.offline({ id: macAddr },function(res){                   
                });
            } else {
                self.THREE_APP.OffLine({ id: macAddr });
            }            
        }
    }

    // 将点位信息绘制到地图上
    dealMarkerLocation(message: any, dormat?: boolean) {
        message.location = typeof message.location === 'string' ? JSON.parse(message.location) : message.location;
        let thisComponent = this;
        let isExit = thisComponent.judgMarkerExitOriginal(message.macAddr);
        let geo =
            typeof message.location === 'string'
                ? JSON.parse(message.location)
                : message.location;
        let currentMapCode = parseInt(geo.mapcode);
        let macAddr = message.macAddr.substring(3);
        let MacInMapName = '';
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
            let mapCode_ = mapC;

            let pointObj = {
                map: mapCode_,
                mac: macAddr,
                position: {
                    x: x,
                    y: y
                },
                type: "type_1"
            };
            console.log(JSON.stringify(pointObj));
            // 传入人员位置信息接口            
            this.THREE_APP.SetPoint(pointObj);

            for (let i = 0; i < thisComponent.aTile_list.length; i++) {
                if (thisComponent.aTile_list[i].id == mapCode_) {
                    MacInMapName = thisComponent.aTile_list[i].label;
                    break;
                }
            }
        }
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
                thisComponent.allMarkInfoHeartRate.forEach(element => {
                    if (element.id == macAddr || element.id == 'mac' + macAddr) {
                        //console.log(element.basicInfo);
                        let obj3 = {
                            id: element.id,
                            showName: element.showName,
                            basicInfo: [
                                { k: element.basicInfo[0].k, v: element.basicInfo[0].v },
                                //{k:element.basicInfo[1].k,v:element.basicInfo[1].v},
                                { k: element.basicInfo[1].k, v: element.basicInfo[1].v },
                                { k: element.basicInfo[2].k, v: geo.dianLiang + '%' },
                                { k: element.basicInfo[3].k, v: element.basicInfo[3].v },
                                { k: element.basicInfo[4].k, v: element.basicInfo[4].v },
                                { k: element.basicInfo[5].k, v: element.basicInfo[5].v },
                                { k: element.basicInfo[6].k, v: element.basicInfo[6].v },
                                { k: element.basicInfo[7].k, v: element.basicInfo[7].v },
                                { k: element.basicInfo[8].k, v: element.basicInfo[8].v },
                            ],
                            avatar: element.avatar,
                            heightOffset: element.heightOffset
                        };
                        //console.log(obj3);
                        thisComponent.THREE_APP.updatePersonInfoById(obj3);
                    }
                });
            } else {
                thisComponent.allMarkInfoHeartRate.forEach(element => {
                    if (element.id == macAddr || element.id == 'mac' + macAddr) {
                        //console.log(element.basicInfo);
                        let obj3 = {
                            id: element.id,
                            showName: element.showName,
                            basicInfo: [
                                { k: element.basicInfo[0].k, v: element.basicInfo[0].v },
                                //{k:element.basicInfo[1].k,v:element.basicInfo[1].v},
                                { k: element.basicInfo[1].k, v: element.basicInfo[1].v },
                                { k: element.basicInfo[2].k, v: geo.dianLiang + '%' },
                                { k: element.basicInfo[3].k, v: element.basicInfo[3].v },
                                { k: element.basicInfo[4].k, v: element.basicInfo[4].v },
                            ],
                            avatar: element.avatar,
                            heightOffset: element.heightOffset
                        };
                        //console.log(obj3);
                        thisComponent.THREE_APP.updatePersonInfoById(obj3);
                    }
                });
            }

        }
        //用于左侧列表排序
        var onlineMarkList = [];
        //首页左侧人员列表展示逻辑
        let marksFlag = false;
        for (let i = 0; i < this.ori_markers.length; i++) {
            let item = this.ori_markers[i];
            if (item.locationMaker.identifyID == macAddr) {
                item.dianLiang = 1;
                item.MacInMapNameInfo = MacInMapName;
                onlineMarkList.push(item);

                marksFlag = true;
            }
            else {
                item.dianLiang = 1;
                onlineMarkList.push(item);
            }
        }
        this.ori_markers = onlineMarkList;
        if (!marksFlag) {
            for (let i = 0; i < this.ori_markers_chen.length; i++) {
                let item = this.ori_markers_chen[i];
                if (item.locationMaker.identifyID == macAddr) {
                    item.dianLiang = 1;
                    item.MacInMapNameInfo = MacInMapName;
                    this.ori_markers.push(item);
                    break;
                }
            }
        }
    }
    createWorker(f) {
        var blob = new Blob(['(' + f.toString() +')()']);
        var url = window.URL.createObjectURL(blob);
        var worker = new Worker(url);
        return worker;
      }      
    // 将点位信息绘制到地图上
    dealMarkerLocation3D(message: any, dormat?: boolean) {  
        // console.log(message);      
         message.location = typeof message.location === 'string' ? JSON.parse(message.location) : message.location;
         let thisComponent = this;
         let isExit = thisComponent.judgMarkerExitOriginal(message.macAddr);
        // console.log(message.macAddr);
         let geo =
             typeof message.location === 'string'
                 ? JSON.parse(message.location)
                 : message.location;
         let currentMapCode = parseInt(geo.MapCode);
         let macAddr = message.macAddr.substring(3);
         let MacInMapName = '';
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
 
             for (let i = 0; i < thisComponent.my_model_px_switch.length; i++) {
                 if (thisComponent.my_model_px_switch[i].pxNum == mapC) {
                     mapCode_ = thisComponent.my_model_px_switch[i].modelNum;
                     MacInMapName = thisComponent.aTile_list.find(item => item.code == mapCode_).label;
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
                    // console.log(event.data); 
                     if(event.data.id=='000000000176'){
                        console.log(JSON.stringify(event.data));
                     } 
                     thisComponent.THREE_APP3D.setPoints(event.data);
                     w.terminate();                                 
                 };
             } else {
                 console.log("Sorry! No Web Worker support.");                           
             }       
           // console.log(this.g_map2d);        
             for (let i = 0; i < this.allMarkInfo.length; i++) {
                 if (this.allMarkInfo[i].p_id == macAddr) {
                     if (geo.dianLiang == 1) {
                         this.allMarkInfo[i].p_phone = '25%';
                     } else if (geo.dianLiang == 2) {
                         this.allMarkInfo[i].p_phone = '50%';
                     } else if (geo.dianLiang == 3) {
                         this.allMarkInfo[i].p_phone = '75%';
                     } else if (geo.dianLiang == 4) {
                         this.allMarkInfo[i].p_phone = '100%';
                     } else {
                         this.allMarkInfo[i].p_phone = geo.dianLiang + '%';
                     }
 
                     this.THREE_APP3D.UpdatePersonInfoById(this.allMarkInfo[i], function (res) { })
                     break;
                 }
             }
             //人员在线显示标签
             if (thisComponent.modelOperates[0]['checked'] == true) {
                 let marker = { id: macAddr, name: markerTreeNode.label };
                 this.THREE_APP3D.showPersonLabel(marker, function (res) {
                 });
             }
             let isF = thisComponent.realMarkerList.find(item => item.id === macAddr);
             if (!isF) {
                 thisComponent.realMarkerList.push({
                     name: isExit.name,
                     id: macAddr,
                     mapcode: currentMapCode
                 });
             }
         }
 
 
         //用于左侧列表排序
         var onlineMarkList = [];
         //首页左侧人员列表展示逻辑
         let marksFlag = false;
         for (let i = 0; i < this.ori_markers.length; i++) {
             let item = this.ori_markers[i];
             if (item.locationMaker.identifyID == macAddr) {
                 item.dianLiang = 1;
                 item.MacInMapNameInfo = MacInMapName;
                 onlineMarkList.push(item);
 
                 marksFlag = true;
             }
             else {
                 item.dianLiang = 1;
                 onlineMarkList.push(item);
             }
         }
         this.ori_markers = onlineMarkList;
         if (!marksFlag) {
             for (let i = 0; i < this.ori_markers_chen.length; i++) {
                 let item = this.ori_markers_chen[i];
                 if (item.locationMaker.identifyID == macAddr) {
                     item.dianLiang = 1;
                     item.MacInMapNameInfo = MacInMapName;
                     console.log(item);
                     this.ori_markers.push(item);
                     break;
                 }
             }
         }
     }
    // 将点位信息绘制到地图上
    dealMarkerLocation3D1(message: any, dormat?: boolean) {  
       // console.log(message);      
        message.location = typeof message.location === 'string' ? JSON.parse(message.location) : message.location;
        let thisComponent = this;
        let isExit = thisComponent.judgMarkerExitOriginal(message.macAddr);
       // console.log(message.macAddr);
        let geo =
            typeof message.location === 'string'
                ? JSON.parse(message.location)
                : message.location;
        let currentMapCode = parseInt(geo.MapCode);
        let macAddr = message.macAddr.substring(3);
        let MacInMapName = '';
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

            for (let i = 0; i < thisComponent.my_model_px_switch.length; i++) {
                if (thisComponent.my_model_px_switch[i].pxNum == mapC) {
                    mapCode_ = thisComponent.my_model_px_switch[i].modelNum;
                    MacInMapName = thisComponent.aTile_list.find(item => item.code == mapCode_).label;
                    break;
                }
            }
            //前台A星算法逻辑
            if(this.g_map2d.length==0){   
                //不存在A星算法数组 发什么数据显示什么数据        
                    let pointObj = {
                        id: macAddr,
                        type: "location2",
                        points: [{ x: x, y: y }],
                        height: 0,
                        map: mapCode_,
                        connect: true
                    };
                    if (geo.IsJump) {
                        pointObj = {
                            id: macAddr,
                            type: "location2",
                            points: [{ x: x, y: y }],
                            height: 0,
                            map: mapCode_,
                            connect: false
                        };
                    }
                    console.log(JSON.stringify(pointObj));
                    // 传入人员位置信息接口            
                    this.THREE_APP3D.setPoints(pointObj);
            }else{
                //存在A星算法数组 判断是否有该图数组
                var containFlag=false;
                var datainfo=null;
                var gridSize=null;
                var byteYLength=null;
                var byteXLength=null;               
                this.g_map2d.forEach(element => {
                if(element.mapCode==mapCode_){
                    containFlag=true;
                    datainfo=element.datainfo;
                    gridSize=element.gridSize;
                    byteYLength=element.byteYLength;
                    byteXLength=element.byteXLength;                    
                }
               });
               
               if(containFlag){
                //A星算法存在该图数组
                var currentPosition= GetCurrentPOsition(x,y,gridSize);//获取当前数组坐标
                console.log(currentPosition);
                //判断该点是否为模型
                if(datainfo.data[currentPosition.x][currentPosition.y]==1){
                    //该点为模型
                    var resultCurrentPoint=GetRightPosition(datainfo,currentPosition.x,currentPosition.y,byteYLength,byteXLength);
                    console.log(resultCurrentPoint);
                    //判断是否需要跳转
                    if (geo.IsJump){
                        let pointObj = {
                            id: macAddr,
                            type: "location2",
                            points: [{ x: resultCurrentPoint.x*gridSize+gridSize/2, y: resultCurrentPoint.y*gridSize+gridSize/2 }],
                            height: 0,
                            map: mapCode_,
                            connect: false//不平滑
                        };
                        console.log(JSON.stringify(pointObj));
                        // 传入人员位置信息接口            
                        this.THREE_APP3D.setPoints(pointObj);
                    }else{                        
                        if (geo.AllMarks != null){
                            if(geo.AllMarks[0].mapcode==mapCode_){
                                var prePosition=GetCurrentPOsition(geo.AllMarks[0].loc_x,geo.AllMarks[0].loc_y,gridSize);//获取上一点数组坐标 同一张图
                                //判断上一点是否为模型
                                if(datainfo.data[prePosition.x][prePosition.y]==1){
                                     //该点为模型
                                     prePosition=GetRightPosition(datainfo,prePosition.x,prePosition.y,byteYLength,byteXLength);
                                }
                                //判断两点间是否存在模型
                                var calresult=Calculate(prePosition.x*gridSize+gridSize/2,byteXLength*gridSize-prePosition.y*gridSize+gridSize/2,resultCurrentPoint.x*gridSize+gridSize/2,byteXLength*gridSize-resultCurrentPoint.y*gridSize+gridSize/2);
                                var IsExitModel = false;
                                console.log(calresult.kvalue+" "+calresult.bvalue);
                                if(calresult.kvalue!=-1&&calresult.bvalue!=-1){
                                    if(prePosition.x*gridSize+gridSize/2<resultCurrentPoint.x*gridSize+gridSize/2){
                                        var oX=prePosition.x*gridSize+gridSize/2;
                                        while(resultCurrentPoint.x*gridSize+gridSize/2>oX){
                                            oX=oX+1;
                                            var oy=byteXLength*gridSize-Math.trunc(calresult.kvalue*oX+calresult.bvalue);
                                            var geoPos=GetCurrentPOsition(oX,oy,gridSize);
                                            if(datainfo.data[geoPos.x][geoPos.y]==1){
                                                IsExitModel=true;
                                                break;
                                            }
                                        }
                                    }else{
                                        var oX=resultCurrentPoint.x*gridSize+gridSize/2;
                                        while(prePosition.x*gridSize+gridSize/2>oX){
                                            oX=oX+1;
                                            var oy=byteXLength*gridSize-Math.trunc(calresult.kvalue*oX+calresult.bvalue);
                                            var geoPos=GetCurrentPOsition(oX,oy,gridSize);
                                            if(datainfo.data[geoPos.x][geoPos.y]==1){
                                                IsExitModel=true;
                                                break;
                                            }
                                        }
                                    }
                                }else{
                                    IsExitModel=true;
                                }
                                if(IsExitModel){
                                    //两点间存在模型 使用A星算法
                                    //使用A星算法
                                    var aStar=AStar(datainfo,Point1(prePosition.x,prePosition.y),Point1(resultCurrentPoint.x,resultCurrentPoint.y));
                                    console.log(prePosition.x+" "+prePosition.y+" "+resultCurrentPoint.x+" "+resultCurrentPoint.y);
                                    var pathList=aStar.start();
                                    let points = [];
                                    console.log(pathList);
                                    if(pathList==null||pathList.length==0||pathList.length>30){
                                        let pointObj = {
                                            id: macAddr,
                                            type: "location2",
                                            points:  [{ x: resultCurrentPoint.x*gridSize+gridSize/2, y: resultCurrentPoint.y*gridSize+gridSize/2 }],
                                            height: 0,
                                            map: mapCode_,
                                            connect: false//不平滑
                                        };
                                        console.log(JSON.stringify(pointObj));
                                        // 传入人员位置信息接口            
                                        this.THREE_APP3D.setPoints(pointObj);
                                    }else{
                                        for (var point2 of pathList){
                                            points.push({ x: point2.x*gridSize+gridSize/2, y: point2.y*gridSize+gridSize/2 });                                   
                                        }                                 
                                        let pointObj = {
                                            id: macAddr,
                                            type: "location2",
                                            points: points,
                                            height: 0,
                                            map: mapCode_,
                                            connect: true//平滑
                                        };
                                        console.log(JSON.stringify(pointObj));
                                        // 传入人员位置信息接口            
                                        this.THREE_APP3D.setPoints(pointObj);
                                    }
                                }else{
                                    //两点间不存在模型 直接直线移动
                                    let pointObj = {
                                        id: macAddr,
                                        type: "location2",
                                        points:  [{ x: resultCurrentPoint.x*gridSize+gridSize/2, y: resultCurrentPoint.y*gridSize+gridSize/2 }],
                                        height: 0,
                                        map: mapCode_,
                                        connect: true//平滑
                                    };
                                    console.log(JSON.stringify(pointObj));
                                    // 传入人员位置信息接口            
                                    this.THREE_APP3D.setPoints(pointObj);
                                }   
                            }else{
                                //不同地图
                                let pointObj = {
                                    id: macAddr,
                                    type: "location2",
                                    points: [{ x: resultCurrentPoint.x*gridSize+gridSize/2, y: resultCurrentPoint.y*gridSize+gridSize/2 }],
                                    height: 0,
                                    map: mapCode_,
                                    connect: false//不平滑
                                };
                                console.log(JSON.stringify(pointObj));
                                // 传入人员位置信息接口            
                                this.THREE_APP3D.setPoints(pointObj);
                            }                            
                        }
                    }
                  
                }else{
                    //该点位为正常非模型点位
                    //判断是否需要跳转
                    if (geo.IsJump){
                        let pointObj = {
                            id: macAddr,
                            type: "location2",
                            points: [{ x: currentPosition.x*gridSize+gridSize/2, y: currentPosition.y*gridSize+gridSize/2 }],
                            height: 0,
                            map: mapCode_,
                            connect: false//不平滑
                        };
                        console.log(JSON.stringify(pointObj));
                        // 传入人员位置信息接口            
                        this.THREE_APP3D.setPoints(pointObj);
                    }else{                        
                        if (geo.AllMarks != null){
                            console.log(geo.AllMarks[0]);
                            if(geo.AllMarks[0].mapcode==mapCode_){
                                var prePosition=GetCurrentPOsition(geo.AllMarks[0].loc_x,geo.AllMarks[0].loc_y,gridSize);//获取上一点数组坐标 同一张图
                                //判断上一点是否为模型
                                if(datainfo.data[prePosition.x][prePosition.y]==1){
                                     //该点为模型
                                     prePosition=GetRightPosition(datainfo,prePosition.x,prePosition.y,byteYLength,byteXLength);
                                }
                                 //判断两点间是否存在模型
                                 var calresult=Calculate(prePosition.x*gridSize+gridSize/2,byteXLength*gridSize-prePosition.y*gridSize+gridSize/2,currentPosition.x*gridSize+gridSize/2,byteXLength*gridSize-currentPosition.y*gridSize+gridSize/2);
                                 var IsExitModel = false;
                                 console.log(calresult.kvalue+" "+calresult.bvalue);
                                 if(calresult.kvalue!=-1&&calresult.bvalue!=-1){
                                     if(prePosition.x*gridSize+gridSize/2<currentPosition.x*gridSize+gridSize/2){
                                         var oX=prePosition.x*gridSize+gridSize/2;
                                         while(currentPosition.x*gridSize+gridSize/2>oX){
                                             oX=oX+1;
                                             var oy=byteXLength*gridSize-Math.trunc(calresult.kvalue*oX+calresult.bvalue);
                                             var geoPos=GetCurrentPOsition(oX,oy,gridSize);
                                             if(datainfo.data[geoPos.x][geoPos.y]==1){
                                                 IsExitModel=true;
                                                 break;
                                             }
                                         }
                                     }else{
                                         var oX=currentPosition.x*gridSize+gridSize/2;
                                         while(prePosition.x*gridSize+gridSize/2>oX){
                                             oX=oX+1;
                                             var oy=byteXLength*gridSize-Math.trunc(calresult.kvalue*oX+calresult.bvalue);
                                             var geoPos=GetCurrentPOsition(oX,oy,gridSize);
                                             if(datainfo.data[geoPos.x][geoPos.y]==1){
                                                 IsExitModel=true;
                                                 break;
                                             }
                                         }
                                     }
                                 }else{
                                     IsExitModel=true;
                                 }
                                 if(IsExitModel){
                                    //两点间存在模型 使用A星算法
                                    //使用A星算法
                                    var aStar=AStar(datainfo,Point1(prePosition.x,prePosition.y),Point1(currentPosition.x,currentPosition.y));
                                    console.log(prePosition.x+" "+prePosition.y+" "+currentPosition.x+" "+currentPosition.y);
                                    var pathList=aStar.start();
                                    let points = [];
                                    console.log(pathList);
                                    if(pathList==null||pathList.length==0||pathList.length>30){
                                        let pointObj = {
                                            id: macAddr,
                                            type: "location2",
                                            points:  [{ x: currentPosition.x*gridSize+gridSize/2, y: currentPosition.y*gridSize+gridSize/2 }],
                                            height: 0,
                                            map: mapCode_,
                                            connect: false//不平滑
                                        };
                                        console.log(JSON.stringify(pointObj));
                                        // 传入人员位置信息接口            
                                        this.THREE_APP3D.setPoints(pointObj);
                                    }else{
                                        for (var point2 of pathList){
                                            points.push({ x: point2.x*gridSize+gridSize/2, y: point2.y*gridSize+gridSize/2 });                                   
                                        }                                 
                                        let pointObj = {
                                            id: macAddr,
                                            type: "location2",
                                            points: points,
                                            height: 0,
                                            map: mapCode_,
                                            connect: true//平滑
                                        };
                                        console.log(JSON.stringify(pointObj));
                                        // 传入人员位置信息接口            
                                        this.THREE_APP3D.setPoints(pointObj);
                                    }
                                 }else{
                                    //两点间不存在模型
                                    let pointObj = {
                                        id: macAddr,
                                        type: "location2",
                                        points:  [{ x: currentPosition.x*gridSize+gridSize/2, y: currentPosition.y*gridSize+gridSize/2 }],
                                        height: 0,
                                        map: mapCode_,
                                        connect: true//平滑
                                    };
                                    console.log(JSON.stringify(pointObj));
                                    // 传入人员位置信息接口            
                                    this.THREE_APP3D.setPoints(pointObj);
                                 }  
                                
                                
                            }else{
                                //不同地图
                                let pointObj = {
                                    id: macAddr,
                                    type: "location2",
                                    points: [{ x: currentPosition.x*gridSize+gridSize/2, y: currentPosition.y*gridSize+gridSize/2 }],
                                    height: 0,
                                    map: mapCode_,
                                    connect: false//不平滑
                                };
                                console.log(JSON.stringify(pointObj));
                                // 传入人员位置信息接口            
                                this.THREE_APP3D.setPoints(pointObj);
                            }                            
                        }
                    }
                }
               }else{
                let pointObj = {
                    id: macAddr,
                    type: "location2",
                    points: [{ x: x, y: y }],
                    height: 0,
                    map: mapCode_,
                    connect: true
                };
                if (geo.IsJump) {
                    pointObj = {
                        id: macAddr,
                        type: "location2",
                        points: [{ x: x, y: y }],
                        height: 0,
                        map: mapCode_,
                        connect: false
                    };
                }
                console.log(JSON.stringify(pointObj));
                // 传入人员位置信息接口            
                this.THREE_APP3D.setPoints(pointObj);
               }
            } 
            //后台A星算法逻辑
            // if (geo.AllMarks != null) {
            //     if (geo.AllMarks.length > 0) {
            //         let points = [];
            //         geo.AllMarks.forEach(element => {
            //             points.push({ x: element.loc_x, y: element.loc_y });
            //         });
            //         let pointObj = {
            //             id: macAddr,
            //             type: "location2",
            //             points: points,
            //             height: 0,
            //             map: mapCode_,
            //             connect: true
            //         };
            //         if (geo.IsJump) {
            //             pointObj = {
            //                 id: macAddr,
            //                 type: "location2",
            //                 points: points,
            //                 height: 0,
            //                 map: mapCode_,
            //                 connect: false
            //             };
            //         }
            //         console.log(JSON.stringify(pointObj));
            //         // 传入人员位置信息接口            
            //         this.THREE_APP3D.setPoints(pointObj);
            //     } else {
            //         let pointObj = {
            //             id: macAddr,
            //             type: "location2",
            //             points: [{ x: x, y: y }],
            //             height: 0,
            //             map: mapCode_,
            //             connect: true
            //         };
            //         if (geo.IsJump) {
            //             pointObj = {
            //                 id: macAddr,
            //                 type: "location2",
            //                 points: [{ x: x, y: y }],
            //                 height: 0,
            //                 map: mapCode_,
            //                 connect: false
            //             };
            //         }
            //         console.log(JSON.stringify(pointObj));
            //         // 传入人员位置信息接口            
            //         this.THREE_APP3D.setPoints(pointObj);
            //     }
            // } else {
            //     let pointObj = {
            //         id: macAddr,
            //         type: "location2",
            //         points: [{ x: x, y: y }],
            //         height: 0,
            //         map: mapCode_,
            //         connect: true
            //     };
            //     if (geo.IsJump) {
            //         pointObj = {
            //             id: macAddr,
            //             type: "location2",
            //             points: [{ x: x, y: y }],
            //             height: 0,
            //             map: mapCode_,
            //             connect: false
            //         };
            //     }
            //     console.log(JSON.stringify(pointObj));
            //     // 传入人员位置信息接口            
            //     this.THREE_APP3D.setPoints(pointObj);
            // }



            for (let i = 0; i < this.allMarkInfo.length; i++) {
                if (this.allMarkInfo[i].p_id == macAddr) {
                    if (geo.dianLiang == 1) {
                        this.allMarkInfo[i].p_phone = '25%';
                    } else if (geo.dianLiang == 2) {
                        this.allMarkInfo[i].p_phone = '50%';
                    } else if (geo.dianLiang == 3) {
                        this.allMarkInfo[i].p_phone = '75%';
                    } else if (geo.dianLiang == 4) {
                        this.allMarkInfo[i].p_phone = '100%';
                    } else {
                        this.allMarkInfo[i].p_phone = geo.dianLiang + '%';
                    }

                    this.THREE_APP3D.UpdatePersonInfoById(this.allMarkInfo[i], function (res) { })
                    break;
                }
            }
            //人员在线显示标签
            if (thisComponent.modelOperates[0]['checked'] == true) {
                let marker = { id: macAddr, name: markerTreeNode.label };
                this.THREE_APP3D.showPersonLabel(marker, function (res) {
                });
            }
            let isF = thisComponent.realMarkerList.find(item => item.id === macAddr);
            if (!isF) {
                thisComponent.realMarkerList.push({
                    name: isExit.name,
                    id: macAddr,
                    mapcode: currentMapCode
                });
            }
        }


        //用于左侧列表排序
        var onlineMarkList = [];
        //首页左侧人员列表展示逻辑
        let marksFlag = false;
        for (let i = 0; i < this.ori_markers.length; i++) {
            let item = this.ori_markers[i];
            if (item.locationMaker.identifyID == macAddr) {
                item.dianLiang = 1;
                item.MacInMapNameInfo = MacInMapName;
                onlineMarkList.push(item);

                marksFlag = true;
            }
            else {
                item.dianLiang = 1;
                onlineMarkList.push(item);
            }
        }
        this.ori_markers = onlineMarkList;
        if (!marksFlag) {
            for (let i = 0; i < this.ori_markers_chen.length; i++) {
                let item = this.ori_markers_chen[i];
                if (item.locationMaker.identifyID == macAddr) {
                    item.dianLiang = 1;
                    item.MacInMapNameInfo = MacInMapName;
                    console.log(item);
                    this.ori_markers.push(item);
                    break;
                }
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

    drawArc(start: any, end: any) {
        let linestring: LineString,
            coords = [];
        coords = this.makeSmooth([start, end], 6);
        linestring = new LineString(coords);
        return linestring.getCoordinates();
    }

    makeSmooth(coordinates: any[], num: any) {
        num = Math.min(Math.max(num, 1), 10);
        while (num > 0) {
            coordinates = smooth(coordinates);
            num--;
        }
        return coordinates;
    }

    /**
     * TODO 判断当前登录的是否为超级管理员
     */
    isSuperUser() {
        if(AppConsts.IsIframe==undefined)
        {
            AppConsts.IsIframe=false;
        }
        if(AppConsts.IsIframe==true)
        {
            let username ='CAdmin';   
            return this.superUser.includes(username);
        }
        else
        {
            let baseInfo = JSON.parse(this.baseInfo);
            let username = baseInfo['loginUserName'] ? baseInfo['loginUserName'] : baseInfo['userName'];
            // console.log(this.superUser, username);
            return this.superUser.includes(username);
        }   
        
    }

    // 将分图坐标投影成总图
    coordConversion(datalayer: any, coord: any) {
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

    switchScene(cname: string) {
        this.THREE_APP.ChangeSceneto('SW');
    }

    ngAfterViewChecked() {
        // console.log('ngAfterViewChecked');
    }

    ngAfterContentChecked() {
        // console.log('ngAfterContentChecked');
    }

    ngDoCheck() {
        // console.log('ngDoCheck');
    }

    ngOnChanges() {
        // console.log('ngOnChanges');
    }

    ngAfterViewInit() {
        //console.log("load tree");
        this.getTreeDataFromServer();
        //console.log(this.ori_markers);
        // tslint:disable-next-line:no-unused-expression
        !this.isMac && this.showVideo();
        this.increaseNumber();
    }

    // 定时增长数字
    increaseNumber() {
        let _this = this;
        this.prepareLightPerson();
        this.timer = setInterval(() => {
            _this.prepareLightPerson();
        }, 10000);
    }

    prepareLightPerson() {
        let person: number[] = [0, 0, 0];
        let light: number[] = [0, 0, 0, 0];

        //let personTotal = this.prefixInteger(this.person_total, 3);
        let personTotal = this.prefixInteger(this.realMarkerList.length, 3);
        person = personTotal.split('').map(item => Number(item));
        let lightTotal = (Number(this.equipmentStatic['onlineLightCount']) + Number(this.equipmentStatic['offlineLightCount'])).toString();
        lightTotal = this.prefixInteger(lightTotal, 4);
        light = lightTotal.split('').map(item => Number(item));
        this.setNumberTransform(person, light);
    }

    // 设置每一位数字的偏移
    setNumberTransform(person: number[], light: number[]) {
        let numberContainer = document.getElementById('person_n');
        let lightContainer = document.getElementById('light_n');
        if (!lightContainer || !numberContainer) {
            return;
        }
        let lightItems = lightContainer.children;
        let numberItems = numberContainer.children;
        for (let index = 0; index < numberItems.length; index++) {
            let elem = numberItems[index]['children'][0];
            elem['style']['transform'] = `translate(-50%, -${person[index] * 10}%)`;
        }
        for (let index = 0; index < lightItems.length; index++) {
            let elem = lightItems[index]['children'][0];
            elem['style']['transform'] = `translate(-50%, -${light[index] * 10}%)`;
        }
    }

    // 绘制显示区域
    drawDisplayRegion() {
        let baseInfo = JSON.parse(this.baseInfo);
        if (this.isSuperUser()) {
            abp.event.trigger('abp.load.marker', true);
            return true;
        }
        let regionGeo = JSON.parse(baseInfo['rangeRegions']);
        for (let i = 0; i < regionGeo.length; i++) {
            let regionItem = regionGeo[i];
            this.brawLocAlarmRegion(regionItem, 'displayAreaLayerSource');
        }
        let displayFeatures = this.displayAreaLayerSource.getFeatures();
        // console.log(displayFeatures)
        if (this.currentLayer['lMap']['code'] === 1) {
            this.displayAreaMapLayer.setVisible(this.showDisplayRegion);
        }
        this._appServices.setGlobal({ displayFeatures: displayFeatures });
        abp.event.trigger('abp.load.marker', true);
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
                    command: () => this.jianKong(node['data']),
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
            .getAll('', '', '', 0, 99)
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
                if (self.videoAreaGeoList.length > 0) {
                    let mapList = [].concat([
                        self.layerTreeData[0],
                        ...self.layerTreeData[0]['children'],
                    ]);
                    for (let i = 0; i < self.videoAreaGeoList.length; i++) {
                        let ipCamera = self.videoAreaGeoList[i];
                        let currentMapCode = 0;
                        const {
                            id,
                            geoRegionString,
                            geoVideoString,
                            lMapId,
                        } = ipCamera;
                        let ipCameraMap = mapList.find((item) => {
                            if (item && item['data'] && item['data']['lMap']) {
                                return item['data']['lMap']['id'] === lMapId;
                            }
                        });
                        let mapcode =
                            (ipCameraMap &&
                                ipCameraMap['data']['lMap']['code']) ||
                            1;
                        let videoFeature: Feature, feature: Feature;
                        let regionGeo = JSON.parse(geoRegionString);
                        let videoGeo = JSON.parse(geoVideoString);
                        if (self.currentLayer) {
                            currentMapCode = self.currentLayer['lMap']['code'];
                        }
                        // if (currentMapCode !== 1 && mapcode === 1) {
                        //     continue;
                        // }
                        if (
                            mapcode !== currentMapCode &&
                            currentMapCode === 1
                        ) {
                            let datalayer = self.layerTreeData[0].children.find(
                                (p) => p.data.lMap.code === mapcode
                            );
                            if (datalayer) {
                                let regionGeoReal =
                                    regionGeo['geometry']['coordinates'];
                                regionGeoReal[0] = regionGeoReal[0].map(
                                    (item) => {
                                        return self.coordConversion(datalayer, [
                                            item[0],
                                            item[1],
                                        ]);
                                    }
                                );
                                regionGeo['geometry'][
                                    'coordinates'
                                ][0] = self.correctRegionY(regionGeoReal);
                                feature = new GeoJSON().readFeature(
                                    JSON.stringify(regionGeo)
                                );
                                feature.setId(id);
                                // 摄像头
                                let videoGeoCoord =
                                    videoGeo['geometry']['coordinates'];
                                videoGeo['geometry'][
                                    'coordinates'
                                ] = self.coordConversion(
                                    datalayer,
                                    videoGeoCoord
                                );
                                videoFeature = new GeoJSON().readFeature(
                                    JSON.stringify(videoGeo)
                                );
                                videoFeature.setStyle((feature) => {
                                    return new Style({
                                        image: new Icon({
                                            anchor: [35, 65],
                                            anchorXUnits:
                                                IconAnchorUnits.PIXELS,
                                            anchorYUnits:
                                                IconAnchorUnits.PIXELS,
                                            //图标缩放比例
                                            scale: 0.5,
                                            //透明度
                                            opacity: 0.9,
                                            //图标的url
                                            src: './assets/images/monitor.png',
                                        }),
                                        text: new olText({
                                            textAlign: 'center',
                                            //文本基线
                                            textBaseline: 'middle',
                                            //字体样式
                                            font: 'normal 14px',
                                            //文本内容
                                            text: ipCamera['name'],
                                            offsetY: 0,
                                        }),
                                    });
                                });
                            }
                        } else if (mapcode === currentMapCode) {
                            // videoGeo['geometry']['coordinates'] = self.correctRegionY(videoGeo['geometry']['coordinates'], 'Point');
                            videoFeature = new GeoJSON().readFeature(
                                JSON.stringify(videoGeo)
                            );
                            videoFeature.setStyle((feature) => {
                                return new Style({
                                    image: new Icon({
                                        anchor: [35, 65],
                                        anchorXUnits: IconAnchorUnits.PIXELS,
                                        anchorYUnits: IconAnchorUnits.PIXELS,
                                        //图标缩放比例
                                        scale: 0.5,
                                        //透明度
                                        opacity: 0.9,
                                        //图标的url
                                        src: './assets/images/monitor.png',
                                    }),
                                    text: new olText({
                                        textAlign: 'center',
                                        //文本基线
                                        textBaseline: 'middle',
                                        //字体样式
                                        font: 'normal 14px',
                                        //文本内容
                                        text: ipCamera['name'],
                                        offsetY: 0,
                                    }),
                                });
                            });
                            // 绘制区域
                            regionGeo['geometry'][
                                'coordinates'
                            ][0] = self.correctRegionY(
                                regionGeo['geometry']['coordinates']
                            );
                            feature = new GeoJSON().readFeature(
                                JSON.stringify(regionGeo)
                            );
                            feature.setId(id);
                        }
                    }
                }
            });
    }

    // 播放视频
    showVideo() {
        this.closeWsavcClient();
        let canvas = document.getElementById('videoCanvas');
        this.wsavc = new WSAvcPlayer(canvas, 'webgl', 1, 35);
        this.wsavc['connect'](this.monitorSocket);
        setTimeout(() => {
            if ('uid' in this.wsavc) {
                this.isClient = '视频流连接成功:)';
                this.isInstallServer = true;
                if (this.defaultMonitor.length === 1) {
                    this.selectMonitor(this.defaultMonitor[0]);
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

    // 选择监控视频
    selectMonitor(e: any) {
        let monitor = this.monitors.find((item) => item.value === e.value);
        let url = monitor['url'];
        if (url && this.wsavc && 'uid' in this.wsavc) {
            this.switchMonitorSrc(url, this.wsavc['uid']);
        }
    }

    // 请求切换监控指令
    private switchMonitorSrc(
        url: string,
        uid: number,
        featureID?: number
    ): void {
        const _this = this;
        // console.log(url, uid)
        if ('uid' in this.wsavc) {
            this._monitorService
                .switchMonitor(url, uid)
                .subscribe((result: void) => {
                    _this.wsavc['switchStream']();
                    // _this.clearCanvas();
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

    // 加载电子围栏
    initRegionData() {
        let self = this;
        self.regionLayerSource.clear();
        self.regiondisplayLayer.setStyle(self.regionStyle);
        // console.log(this.currentLayer)
        self._alarmInfoServiceProxy
            .getAll('', self.currentLayer.lMap.id, null, null, '', '', 0, 99)
            .subscribe((result) => {
                // console.log(result)
                result.items.forEach((item) => {
                    if (
                        item.locAlarm.alarmType === self.OUT_BOUNDS &&
                        self.showBrounds
                    ) {
                        if (item.locAlarm.regionGeojsonStr) {
                            let regionGeo = JSON.parse(
                                item.locAlarm.regionGeojsonStr
                            );
                            for (let i = 0; i < regionGeo.length; i++) {
                                let regionItem = regionGeo[i];
                                let broundsCoords = [],
                                    broundsGeo: any;
                                if (Array.isArray(regionItem)) {
                                    regionItem.forEach((rItem) => {
                                        broundsCoords.push([rItem.x, rItem.y]);
                                    });
                                }
                                broundsGeo = {
                                    type: 'Feature',
                                    geometry: {
                                        type: 'Polygon',
                                        coordinates: [broundsCoords],
                                    },
                                    properties: null,
                                };
                                self.brawLocAlarmRegion(
                                    broundsGeo,
                                    'regionLayerSource'
                                );
                            }
                        }
                    } else {
                        if (item.locAlarm.regionGeojsonStr) {
                            let regionGeo = JSON.parse(
                                item.locAlarm.regionGeojsonStr
                            );
                            self.brawLocAlarmRegion(
                                regionGeo,
                                'regionLayerSource'
                            );
                        }
                    }
                });
                self.regiondisplayLayer.setVisible(self.selectedVlabelShows[2]);
                // self.getIpCameras();
                self.drawDisplayRegion();
            });
    }

    // 绘制电子围栏
    brawLocAlarmRegion(regionGeo, layerSource) {
        let geojson = new GeoJSON();
        regionGeo['geometry']['coordinates'][0] = this.correctRegionY(
            regionGeo['geometry']['coordinates']
        );
        let feature = geojson.readFeature(JSON.stringify(regionGeo));
        this[layerSource].addFeature(feature);
    }

    // 底部功能开关
    checkChange(event: any, idx: number) {
        const { checked } = event.target;
        this.selectedVlabelShows[idx] = checked;
        if (idx === 0) {
            // 显示子图边界
            const { code } = this.currentLayer.lMap;
            this._appServices.setGlobal({ childMap: checked });
            if (code === 1) {
                if (checked) {
                    this.childrenMapLayer.setStyle(this.styleChildenMap);
                } else {
                    this.childrenMapLayer.setStyle(
                        this.styleChildenMapTransprant
                    );
                }
            }
        } else if (idx === 2) {
            this._appServices.setGlobal({ region: checked });
            // 设置电子围栏图层是否可见
            this.regiondisplayLayer.setVisible(checked);
        } else if (idx === 1) {
            // console.log('标签名称')
            this._appServices.setGlobal({ name: checked });
            // this.getRealMarker();
        } else if (idx === 3) {
            this._appServices.setGlobal({ video: checked });
        } else if (idx === 4) {
            this._appServices.setGlobal({ dormat: checked });
            this.getDormatMarker(checked);
            if (checked) {
                this.dormateTimer = setInterval(() => {
                    // console.log('加载休眠标签');
                    this.getDormatMarker(checked);
                }, 10000);
            } else {
                this.getRealMarker();
                clearInterval(this.dormateTimer);
            }
        }
    }

    ngOnDestroy() {
        if (this.timer || this.alarmRegionTimer || this.locationTime || this.all_light_timer) {
            clearInterval(this.timer);
            clearInterval(this.alarmRegionTimer);
            clearInterval(this.locationTime);
            clearInterval(this.all_light_timer);
        }
        this.cd.detach();
        this.THREE_APP.clear();
        this.THREE_APP = undefined;
        this.showLoading = false;
        // this.realMarkerList.forEach(item => {
        //     // console.log(item);
        //     // let identifyID = item['locationMaker']['identifyID'];
        //     // this.THREE_APP.offLine({id: identifyID});
        // });
        // 断开ws连接
        this.closeWsavcClient();
        this.historyInfo = [];
        this.aMarkerPrePoint = [];
        this.isInitDisplay = false;
        this._mapLocatonSignalrService.disconnect();
    }

    closeWsavcClient() {
        if (this.wsavc && 'uid' in this.wsavc) {
            // console.log('断开')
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
        // self.spinner.show();
        this._lMapsServiceProxy.getMapList().subscribe((res) => {
            self.spinner.hide();
            if (res.length < 1) {
                return;
            }
            let bigMapHeight = 0;
            let biglyr = res.find((p) => p.lMap.type === 0);
            // bigMapHeight = biglyr.lMap.height;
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
                        console.log(item.id);
    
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

    private getTreeDataFromServer(): void {
        let self = this;
        self.parentOrgChen = [];
        self.allMarkInfoHeartRate = [];
        let workersList = [];
        let objArr = [];
        this._organizationUnitService
            .getOrganizationUnitsWithMarkers()
            .subscribe(
                (result: ListResultDtoOfMarkerOrganizationUnitViewDto) => {
                    if (result) {
                        //console.log(result);
                        const { items } = result;
                        var onlineMarks = items.filter(item => item.isMarker);
                        self.ori_markers_chen = [];

                        for (let i = 0; i < onlineMarks.length; i++) {
                            let item = onlineMarks[i];
                            self.ori_markers_chen.push(item);
                        }
                        self.ori_label = '';
                        result.items.forEach((item) => {
                            if (item.id === 0) {
                                // console.log(item);
                                // 收集mac地址，用于判断返回标签的合法性
                                self.aOriginalMarker.push({
                                    mac:
                                        'mac' +
                                        item['locationMaker']['identifyID'],
                                    parentId: item['parentId'],
                                    name: item['displayName']
                                });
                            }
                            if (!item.isMarker) {
                                self.parentsOriginal.push(item);
                                let aaa = JSON.parse(JSON.stringify(item));
                                self.parentOrgChen.push({
                                    id: aaa.id,
                                    name: aaa.displayName,
                                    parentId: aaa.parentId
                                });
                            }
                            else {
                                workersList.push({ name: item.locationMaker.name, mac: item.locationMaker.identifyID, organizeName: item.parentId, organizeId: item.parentId });
                                let obj = {
                                    name: item.locationMaker.name,
                                    sex: item.locationMaker.sex == 0 ? '男' : '女',
                                    phone: item.locationMaker.phoneNum,
                                    id: item.locationMaker.identifyID,
                                    typerOfWork: item.locationMaker.workType,
                                    department: item.parentId,
                                    avatar: AppConsts.remoteServiceBaseUrl + item.locationMaker.imgUrl
                                };
                                let aaa = JSON.parse(JSON.stringify(item));
                                let obj1 = {
                                    name: aaa.locationMaker.name,
                                    sex: aaa.locationMaker.sex == 0 ? '男' : '女',
                                    phone: aaa.locationMaker.phoneNum,
                                    id: 'mac' + aaa.locationMaker.identifyID,
                                    typerOfWork: item.locationMaker.workType,
                                    department: aaa.parentId,
                                    avatar: AppConsts.remoteServiceBaseUrl + item.locationMaker.imgUrl
                                };
                                objArr.push(obj);
                                objArr.push(obj1);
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
                                                `(${item.onlineNum || 0}/${item.totalNum || 0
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
                        //二维初始化人员弹框信息  
                        if (this.Is3DDisplay == false) {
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
                                            self.THREE_APP.setPersonInfo(obj3);
                                        }
                                    });
                                })
                            }

                        }
                        // self.map.setTarget(self.mapDivView.nativeElement);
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

    searchTreeTrack(arr: any, label: string, isExpand?: boolean): void {
        for (let i = 0; i < arr.length; i++) {
            let item = arr[i];
            if (item['data']['displayName'] === label) {
                item.expanded = isExpand;
                // console.log(label, isExpand)
                break;
            } else {
                this.searchTreeTrack(item['children'], label, isExpand);
                break;
            }
        }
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
                    // console.log('imageloadstart');
                });
                source.on('imageloadend', function () {
                    //  console.log('imageloadend')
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

    // 设置电量样式
    setPowerStyle(power: any): string {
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

    // 修正Y坐标
    correctRegionY(coordinates: any[], type?: string) {
        if (!type || type === 'Polygon') {
            if (
                Object.prototype.toString.call(coordinates) === '[object Array]'
            ) {
                let aCoordinates = coordinates[0];
                coordinates = aCoordinates.map((item: any[]) => {
                    item[1] = this.extent[3] - item[1];
                    return item;
                });
                return coordinates;
            }
        } else if (type === 'Point') {
            coordinates[1] = this.extent[3] - coordinates[1];
            return coordinates;
        }
        return [];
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
    //通过mapid获取地图信息
    getMapByMapId(mapid: number) {
        let layerTreeData = this.layerTreeData[0];
        //判断是否为总图        
        if(layerTreeData.data.lMap.id==mapid){
            return { node: layerTreeData.data.lMap.code };
        }
        //判断是否为分图
        let map = layerTreeData.children.find(item => item.data.lMap.id === mapid);
//         console.log(map);
        if (map == null) {            
            return { node: 0 };
        }
        return { node: map.data.lMap.code };
    }
    changeShowMenu(label: string, val: boolean) {
        this[label] = !val;
        if (label === 'showRightBox') {
            let full = document.getElementsByClassName('ol-full-screen');
            // console.dir(full);
            full[0]['style']['right'] = !val ? '25em' : '0.5em';
        }
    }

    // 点击自定义控件事件
    clickControl(event: any, id: number) {
        this.checkChange(event, id);
    }

    // 获取首页灯具分类列表
    getLightAll() {
        const _this = this;
        this._servicesLight.getAllLightToHome().subscribe(res => {
            // @ts-ignore
            _this.lightListStatic = res;
        });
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
                    console.log(result);                    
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
                        // _this.g_map2d.push({
                        //     datainfo:map2d,
                        //     gridSize:element.gridSize,
                        //     mapCode:element.mapCode,
                        //     byteYLength:element.byteYLength,
                        //     byteXLength:element.byteXLength
                        // });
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
    //开单盏灯
    openSingleLight(mac: string) {
        console.log(mac);
        let _this = this;
        _this.message.confirm(`确认开启灯具${_this.currentClickLightName}?`, (isConfirmed) => {
            if (isConfirmed) {
                _this.lightIdAndMacList.forEach(item => {
                    if (item.mac == mac) {
                        let params = {
                            'lightId': item.id,
                            'brighting': 50,
                            'type': 1
                        };
                        _this._servicesLight.editControl(params).subscribe(res => {
                            _this.pMessage.add({ severity: 'success', key: 'tc', summary: '指令发送成功' });
                        });
                    }
                });
            }
        });
    }
    //关单盏灯
    closeSingleLight(mac: string) {
        console.log(mac);
        let _this = this;
        _this.message.confirm(`确认关闭灯具${_this.currentClickLightName}?`, (isConfirmed) => {
            if (isConfirmed) {
                _this.lightIdAndMacList.forEach(item => {
                    if (item.mac == mac) {
                        let params = {
                            'lightId': item.id,
                            'brighting': 50,
                            'type': 2
                        };
                        _this._servicesLight.editControl(params).subscribe(res => {
                            _this.pMessage.add({ severity: 'success', key: 'tc', summary: '指令发送成功' });
                        });
                    }
                });
            }
        });
    }
    //切换单盏灯手动模式
    switchSingleModeD(mac: string) {
        console.log(mac);
        let _this = this;
        _this.message.confirm(`确认切换灯具${_this.currentClickLightName}到手动模式吗?`, (isConfirmed) => {
            if (isConfirmed) {
                _this.lightIdAndMacList.forEach(item => {
                    if (item.mac == mac) {
                        let params = {
                            'LightId': item.id,
                            'Mode': 0
                        };
                        _this._servicesLight.editControlType(params).subscribe(res => {
                            _this.pMessage.add({ severity: 'success', key: 'tc', summary: '指令发送成功' });
                        });
                    }
                });
            }
        });
    }
    //切换单盏灯自动模式
    switchSingleModeP(mac: string) {
        console.log(mac);
        let _this = this;
        _this.message.confirm(`确认切换灯具${_this.currentClickLightName}到自动模式吗?`, (isConfirmed) => {
            if (isConfirmed) {
                _this.lightIdAndMacList.forEach(item => {
                    if (item.mac == mac) {
                        let params = {
                            'LightId': item.id,
                            'Mode': 1
                        };
                        _this._servicesLight.editControlType(params).subscribe(res => {
                            _this.pMessage.add({ severity: 'success', key: 'tc', summary: '指令发送成功' });
                        });
                    }
                });
            }
        });
    }
    //切换所有灯到手动模式
    SwitchLightContronl() {
        if (this.IsOpenControlAuthority == false) {
            this.pMessage.add({ severity: 'success', key: 'tc', summary: '暂无权限操作' });
            return;
        }
        var text = '';
        if (this.StatusLightMode) {
            text = '切换到手动模式吗';
        }
        if (!this.StatusLightMode) {
            text = '切换到自动模式吗';
        }
        const _this = this;

        _this.message.confirm(`确认${text}?`, (isConfirmed) => {
            if (isConfirmed) {
                if (text == '切换到手动模式吗') {
                    _this.modelOperates[5].title = "当前全部为手动模式";
                }
                else {
                    _this.modelOperates[5].title = "当前全部为自动模式";
                }
                _this.lightPointIdList.forEach(item => {
                    if (this.StatusLightMode) {
                        let params111 = {
                            'LightId': item,
                            'Mode': 0
                        };
                        _this._servicesLight.editControlType(params111).subscribe(res => {

                        });
                    }
                    else {
                        let params111 = {
                            'LightId': item,
                            'Mode': 1
                        };
                        _this._servicesLight.editControlType(params111).subscribe(res => {

                        });
                    }
                });
                _this.pMessage.add({ severity: 'success', key: 'tc', summary: '指令发送成功' });
            }
            else {
                this.StatusLightMode = !this.StatusLightMode;
            }
        });
    }
    //开启所有灯
    openLight111() {
        if (this.IsOpenControlAuthority == false) {
            this.pMessage.add({ severity: 'success', key: 'tc', summary: '暂无权限操作' });
            return;
        }
        let params111 = {
            'isOpen': this.StatusopenLight111
        };
        var text = '';
        if (this.StatusopenLight111) {
            text = '开启所有灯吗';
        }
        if (!this.StatusopenLight111) {
            text = '关闭所有灯吗';
        }
        const _this = this;

        _this.message.confirm(`确认${text}?`, (isConfirmed) => {
            if (isConfirmed) {
                if (text == '开启所有灯吗') {
                    _this.modelOperates[4].title = "已开灯";
                }
                else {
                    _this.modelOperates[4].title = "已关灯";
                }

                _this._servicesLight.editControlAllLight(params111).subscribe(res => {
                    _this.pMessage.add({ severity: 'success', key: 'tc', summary: '指令发送成功' });
                });
            } else {
                this.StatusopenLight111 = !this.StatusopenLight111;
            }
        });
    }
    getDepartmentLabel(pid: number): null | any {
        let department = this.getDepartment(pid);
        return department ? department['displayName'] : '--';
    }
    getMapLabel(mapId: number) {
        if (mapId === -1) {
            return '--';
        } else {
            let map = this.getMap(mapId);
            return map ? map['name'] : '--';
        }
    }  
    // 获取灯具统计信息
    getEquipmentStatic() {
        const _this = this;
        this._servicesLight.getLightStatic().subscribe(res => {
            // console.log(res);
            // @ts-ignore
            _this.equipmentStatic = res;
            _this.prepareLightPerson();
        });
    }

    // 获取所有灯具
    getAllLights() {
        if (!this.isLoadData) {
            return;
        }
        const _this = this;
        this._servicesLight.getAllLight(
            2,
            0,
            '',
            30000,
            -1,
            -1
        ).subscribe(res => {
            // @ts-ignore
            const { items } = res;
          //  console.log(res);
            _this.all_light_list = [];
            _this.lightPointInfo = [];
            _this.lightPointIdList = [];
            _this.lightIdAndMacList = [];
            items.forEach(element => {
                if (element.lightPosition && element.lightPosition !== '{type: "Point", coordinates: []}') {
                    let lightPosition = JSON.parse(element.lightPosition);
                    let point = lightPosition['geometry']['coordinates'];
                    let obj = {
                        mac: element.lightAddress,
                        point: {
                            x: point[0],
                            y: point[1]
                        }
                    };
                    let elec = element.electricityConsumption ? element.electricityConsumption.toFixed(2) : 0;
                    // console.log(element);                 
                    if (element.lMapId != -1) {
                        var mapcode = _this.getMapByMapId(element.lMapId);                       
                        if (mapcode.node > 0) {
                            let mapC = parseInt(mapcode.node) - 1;
                            let mapCode_;
                            for (let i = 0; i < model_px_switch.length; i++) {
                                if (model_px_switch[i].pxNum == mapC) {
                                    mapCode_ = model_px_switch[i].modelNum;
                                    break;
                                }
                            }
                            //设置灯的位置  在总图上的不会展示 
                            if (_this.Is3DDisplay == true) {   
                                let opt = {
                                    id: obj.mac,   // 引擎容器全局唯一标识   不可重复 
                                    type : "location14",  // 模型类型
                                    //type : "location13",  // 模型类型
                                    points : [{x:obj.point.x,y:obj.point.y}],  // 位置
                                    height: element.lightHeight,  // 高度补偿值
                                    map: mapC, //地图编号
                                    connect  : true  //是否平滑  true：平滑   false: 跳跃
                                };                               
                                _this.THREE_APP3D.setPoints(opt);
                            }
                            _this.lightPointIdList.push(element.id);
                            _this.lightIdAndMacList.push({ id: element.id, mac: element.lightAddress, name: element.lightName });
                            if (element.lightOpenOrCloseStatus == 0) {
                                //关闭状态                                                           
                                if (_this.Is3DDisplay == true) {
                                    //console.log('关闭状态'+obj.mac); 
                                    _this.THREE_APP3D.offline({
                                        id:obj.mac 
                                    },function(res){                                       
                                    }) 
                                    let opt = {
                                        id: obj.mac,   // 引擎容器全局唯一标识   不可重复 
                                        //type : "location13",  // 模型类型
                                        type : "location14",  // 模型类型
                                        points : [{x:obj.point.x,y:obj.point.y}],  // 位置
                                        height: element.lightHeight,  // 高度补偿值
                                        map: mapC, //地图编号
                                        connect  : true  //是否平滑  true：平滑   false: 跳跃
                                    };
                                    //console.log(opt);
                                    _this.THREE_APP3D.setPoints(opt);                                    
                                } else {
                                    // console.log('关闭状态');     
                                    let pointObj = {
                                        map: mapC,
                                        mac: obj.mac,
                                        position: {
                                            x: obj.point.x,
                                            y: obj.point.y
                                        },
                                        type: "type_7"
                                    };
                                   // console.log(pointObj);
                                    // 显示灯 默认灭  
                                    _this.THREE_APP.delModelOnScene({ id: obj.mac });
                                    _this.THREE_APP.setModelOnScene(pointObj);
                                }
                                //更新灯的信息 20211217                              
                                if (_this.Is3DDisplay == true) {
                                    //设置灯的位置后并且记录灯的信息                                    
                                    let lightinfo = {
                                        id:obj.mac,   //定位人员的id 
                                        avatar:'./assets/src/resources/factor/gr6.png',  // 头像路径
                                        info:[
                                            {k:"MAC",v:obj.mac},
                                            {k:"状态",v:element.lightStatus == 0 ? '离线' : '在线'},
                                            {k:"电流",v:element.electricity + " A"},
                                            {k:"耗电",v:elec + "KW/h"},
                                            {k:"电压",v:element.voltage + " V"},
                                            {k:"名称",v:element.lightName}                                            
                                        ]
                                    }
                                    _this.lightPointInfo.push(lightinfo);
                                   // console.log(lightinfo);
                                    _this.THREE_APP3D.setPersonInfo(lightinfo);
                                    // setTimeout(function () {
                                    //     _this.THREE_APP3D.UpdatePersonInfoById(lightinfo, function (res) {
                                    //     });
                                    // }, 100)
                                } else {
                                    //二维更新灯的信息
                                    //设置灯的位置后并且记录灯的信息 
                                    let lightinfo = {
                                        "id": obj.mac,//耗电量
                                        "name": elec + "KW/h",//灯的mac
                                        "sex": element.lightStatus == 0 ? '离线' : '在线',//灯的状态
                                        "phone": element.electricity + " A",//电流
                                        "department": element.lightName,//灯的名称
                                        "typeOfWork": element.voltage + " V",//电压
                                        "avatar": './assets/src/resources/factor/gr6.png'
                                    }
                                    _this.lightPointInfo.push(lightinfo);
                                    // console.log(lightinfo);
                                    _this.THREE_APP.setPersonInfo(lightinfo, function (res) {
                                    });
                                    setTimeout(function () {
                                        _this.THREE_APP.updatePersonInfoById(lightinfo, function (res) {
                                        });
                                    }, 100)
                                }
                            }
                            if (element.lightOpenOrCloseStatus == 1) {
                                //开启状态
                                if (_this.Is3DDisplay == true) {
                                    // console.log('开启状态'+obj.mac); 
                                    _this.THREE_APP3D.offline({
                                        id:obj.mac 
                                    },function(res){                                       
                                    }) 
                                    let opt = {
                                        id: obj.mac,   // 引擎容器全局唯一标识   不可重复 
                                        type : "location13",  // 模型类型
                                        points : [{x:obj.point.x,y:obj.point.y}],  // 位置
                                        height: element.lightHeight,  // 高度补偿值
                                        map: mapC, //地图编号
                                        connect  : true  //是否平滑  true：平滑   false: 跳跃
                                    };
                                   // console.log(opt);
                                    _this.THREE_APP3D.setPoints(opt); 
                                } else {
                                    //二维开启状态
                                    let pointObj = {
                                        map: mapC,
                                        mac: obj.mac,
                                        position: {
                                            x: obj.point.x,
                                            y: obj.point.y
                                        },
                                        type: "type_6"
                                    };
                                   // console.log('二维开启状态');
                                    // 显示灯 默认灭   
                                    _this.THREE_APP.delModelOnScene({ id: obj.mac });
                                    _this.THREE_APP.setModelOnScene(pointObj);
                                }
                                //设置灯的位置后并且记录灯的信息
                                //    let lightinfo={id:obj.mac, type:1, status:0,name:element.lightName,galvanic:element.electricity+" A", voltage:element.power+" V",electricity:elec+"KW/h"};
                                //    _this.lightPointInfo.push(lightinfo);

                                //更新灯的信息                               
                                if (_this.Is3DDisplay == true) {
                                    // let lightinfo = {
                                    //     "p_id": obj.mac,//耗电量
                                    //     "p_name": elec + "KW/h",//灯的mac
                                    //     "p_sex": element.lightStatus == 0 ? '离线' : '在线',//灯的状态
                                    //     "p_phone": element.electricity + " A",//电流
                                    //     "p_department": element.lightName,//灯的名称
                                    //     "p_typeOfWork": element.voltage + " V",//电压
                                    //     "p_avatar": './assets/src/resources/factor/gr5.png',
                                    //     "params": null
                                    // }
                                    // _this.lightPointInfo.push(lightinfo);
                                    // // console.log(lightinfo);
                                    // _this.THREE_APP3D.setPersonInfo(lightinfo, function (res) {
                                    // });
                                    let lightinfo = {
                                        id:obj.mac,   //定位人员的id 
                                        avatar:'./assets/src/resources/factor/gr5.png',  // 头像路径
                                        info:[
                                            {k:"MAC",v:obj.mac},
                                            {k:"状态",v:element.lightStatus == 0 ? '离线' : '在线'},
                                            {k:"电流",v:element.electricity + " A"},
                                            {k:"耗电",v:elec + "KW/h"},
                                            {k:"电压",v:element.voltage + " V"},
                                            {k:"名称",v:element.lightName}                                            
                                        ]
                                    }
                                    _this.lightPointInfo.push(lightinfo);
                                    _this.THREE_APP3D.setPersonInfo(lightinfo);
                                    // setTimeout(function () {
                                    //     _this.THREE_APP3D.UpdatePersonInfoById(lightinfo, function (res) {
                                    //     });
                                    // }, 100)

                                } else {
                                    //二维更新灯的信息
                                    let lightinfo = {
                                        "id": obj.mac,//耗电量
                                        "name": elec + "KW/h",//灯的mac
                                        "sex": element.lightStatus == 0 ? '离线' : '在线',//灯的状态
                                        "phone": element.electricity + " A",//电流
                                        "department": element.lightName,//灯的名称
                                        "typeOfWork": element.voltage + " V",//电压
                                        "avatar": './assets/src/resources/factor/gr5.png'
                                    }
                                    _this.lightPointInfo.push(lightinfo);
                                    // console.log(lightinfo);
                                    _this.THREE_APP.setPersonInfo(lightinfo, function (res) {
                                    });
                                    setTimeout(function () {
                                        _this.THREE_APP.updatePersonInfoById(lightinfo, function (res) {
                                        });
                                    }, 100)
                                }
                            }

                        }
                    }

                }
            });
        });
    }

    // 获取所有控台
    getAllControls() {
        const _this = this;
        this._controlService.getAll(
            2,
            0,
            99
        ).subscribe(res => {
            // @ts-ignore
            const { items } = res;
            _this.all_control_list = [];
            console.log(res);
            items.forEach(element => {
                if (element.controlTablePosition && element.controlTablePosition !== '{type: "Point", coordinates: []}') {
                    let lightPosition = JSON.parse(element.controlTablePosition);
                    let point = lightPosition['geometry']['coordinates'];
                    // console.log(element);
                    let department = _this.getDepartmentLabel(element.departMentId);
                    let params = {
                        typeName: '灯控台',
                        mac: element.controlTableAddress,
                        name: element.controlTableName || '--',
                        workshop: department,
                        state: element.controlTableStatus ? '在线' : '离线',
                        uri: '../../../assets/ycxm/img/bq3.png',
                        hi: 160
                    };
                    // console.log(point);
                    // _this.THREE_APP.setlightController({
                    //     mac: element.controlTableAddress,
                    //     point: {
                    //         x: point[0],
                    //         y: point[1]
                    //     }
                    // });
                    _this.all_control_list.push(params);
                }
            });
        });
    }

    // 获取电量峰值统计
    getEnergyStatic() {
        const _this = this;
        console.log("获取电量峰值统计");
        if (!this.lChartsIntance) {
            return;
        }
        this._energyService.getStatic().subscribe(res => {
            // @ts-ignore
            const { data, label } = res;
            console.log(res);
            _this.lChartsIntance.setOption({
                series: [
                    {
                        data: data
                    },
                ],
                grid: {
                    top: '10%'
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
                    },
                    formatter: function (params) {
                        // console.log(params);
                        return `峰值：${params[0]['value']}kw.h<br>时间：${params[0]['axisValue']}`;
                    }
                },
                xAxis: {
                    data: label,
                    'nameTextStyle': {
                        'color': '#fff'
                    },
                    'axisLine': {
                        show: false,
                        'lineStyle': {
                            'color': '#f7b733'
                        }
                    },
                    'axisLabel': {
                        'textStyle': {
                            'color': '#fff'
                        },
                        margin: 5
                    }
                },
                'yAxis': [{
                    show: true,
                    'type': 'value',
                    'axisLabel': {
                        'textStyle': {
                            'color': '#fff'
                        },
                    },
                    'splitLine': {
                        'lineStyle': {
                            'color': '#0c2c5a'
                        }
                    },
                    'axisLine': {
                        'show': false
                    }
                }],
            });
        });
    }

    // 获取报警信息
    getAlarmList() {
        const _this = this;
        let aIcon = ['icon-xiaofangyali', 'icon-gaowenbaojing', 'icon-dianliu', 'icon-jinru',
            'icon-likaiim', 'icon-renyuanchaochubianjie', 'icon-jinggao', 'icon-baojing', 'icon-chuku',
            'icon-SOS', 'icon-icon_shibai', 'icon-iconku_Artboard', 'icon-wenduxiajiang1'];
        _this._alarmControlService.getAlarmStatic().subscribe(res => {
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
            _this._alarmControlService.getMarkersAlarmCount().subscribe(e => {
                // console.log(e);
                if (Array.isArray(e)) {
                    // @ts-ignore
                    let data = e.map(item => {
                        item.type = 2;
                        if (item.alarmName.includes('SOS')) {
                            item.icon = aIcon[9];
                            item.color = '#fb7b6a';
                        }
                        if (item.alarmName.includes('闯入')) {
                            item.icon = aIcon[3];
                            item.color = '#fb7b6a';
                        }
                        if (item.alarmName.includes('闯出')) {
                            item.icon = aIcon[8];
                            item.color = '#fb7b6a';
                        }
                        if (item.alarmName.includes('超员')) {
                            item.icon = aIcon[5];
                            item.color = '#fb7b6a';
                        }
                        if (item.alarmName.includes('滞留')) {
                            item.icon = aIcon[7];
                            item.color = '#fb7b6a';
                        }
                        if (item.alarmName.includes('岗')) {
                            item.icon = aIcon[4];
                            item.color = '#fb7b6a';
                        }
                        return item;
                    });
                    _this.person_alarm_list = [].concat(data);
                }
            });
        });
    }

    // 获取灯控组织机构
    getLightOri() {
        const _this = this;
        _this._markersService.getMarksPieStatic().subscribe(res => {
            // console.log(res);
            if (Array.isArray(res)) {
                // @ts-ignore
                let data = res.map(item => {
                    item.value = item.markNumber;
                    return item;
                });
                //默认加载左侧列表 陈
                //  console.log(data);
                // if (data.length > 0) {
                //     _this.getOriByDepartmentId(data[0].id);
                // }
                // 更新图表
                _this.echartsIntance.setOption({
                    series: [
                        {
                            radius: [10, 70],
                            data: data,
                            roseType: 'area'
                        },
                    ],
                    tooltip: {
                        formatter: '{b} : {c}人',
                    },
                    legend: {
                        itemHeight: 9,
                        itemWidth: 9,
                        textStyle: {
                            fontSize: 11,
                        },
                        data: data,
                        formatter: function (name: string) {
                            let label = data.filter(
                                (item) => item.name === name
                            );
                            return `${name}:(${label[0]['value']})`;
                        },
                    },
                });
                // console.log(_this.echartsIntance);
                _this.echartsIntance.on('click', function (param) {
                    console.log(param);
                    const { data } = param;
                    //根据部门获取人员信息
                    // _this.getOriByDepartmentId(data.id);
                });
            }
        });
    }
    //根据部门获取人员信息
    getOriByDepartmentId(id: number) {
        const _this = this;
        _this._markersService.getMarksByDepartment(id).subscribe(res => {
            // @ts-ignore   

            const { items } = res;
            console.log(res);
            var onlineMarks = items.filter(item => item.isMarker);
            this.ori_markers = [];
            for (let i = 0; i < onlineMarks.length; i++) {
                let item = onlineMarks[i];
                let isLoadModel = _this.realMarkerList.find(item1 => item1.id === item.locationMaker.identifyID);
                if (isLoadModel != null) {
                    item.dianLiang = 1;
                    this.ori_markers.push(item);
                }
            }
            for (let i = 0; i < onlineMarks.length; i++) {
                let item = onlineMarks[i];
                let isLoadModel = this.ori_markers.find(item1 => item1.locationMaker.identifyID === item.locationMaker.identifyID);
                if (isLoadModel != null) { } else {
                    this.ori_markers.push(item);
                }
            }
            let ori_obj = items.find(item => !item.isMarker);
            _this.ori_label = ori_obj ? ori_obj.displayName : '';
        });
    }

    contextmenu(e, node) {
        e.preventDefault();
        const _this = this;
        const contextMenu = ContextMenu({
            menus: [
                {
                    name: '严控',
                    display: false,
                    onClick: function (e) {
                        if (_this.personControlStatus) {
                            _this.pMessage.add({ severity: 'warn', summary: '提示！', detail: '请先取消严控，再严控下个人' });
                        }
                        else {
                            let item = node;
                            let isLoadModel = _this.realMarkerList.find(item1 => item1.id === item.locationMaker.identifyID);
                            if (isLoadModel != null) {
                                if (!(_this.modelOperates.find(item => item.id === 9))) {
                                    _this.modelOperates.push(_this.contronlTool);
                                }
                                _this.controlMarker = node;
                                _this.yankongMember = node;

                                if (_this.Is3DDisplay == true) {

                                    _this.THREE_APP3D.monitorTo({ id: item.locationMaker.identifyID }, function (e) {
                                        console.log(isLoadModel);
                                        console.log(item.locationMaker.identifyID);
                                        _this.personControlStatus = true;
                                        for (let i = 0; i < _this.my_model_px_switch.length; i++) {
                                            if (_this.my_model_px_switch[i].pxNum == isLoadModel.mapcode) {
                                                var mapCode_ = _this.my_model_px_switch[i].modelNum;
                                                var MacInMapName = _this.aTile_list.find(item => item.code == mapCode_).id;
                                                _this.currentSelectedModel = MacInMapName;
                                                _this.currentSelectedModelName = _this.aTile_list.find(item => item.code == mapCode_).label;
                                                break;
                                            }
                                        }
                                    });
                                } else {
                                    _this.THREE_APP.MonitorTo({ id: item.locationMaker.identifyID }, function (e) {
                                        console.log(isLoadModel);
                                        console.log(_this.aTile_list);
                                        _this.personControlStatus = true;
                                        _this.currentSelectedModel = isLoadModel.mapcode;
                                        _this.currentSelectedModelName = _this.aTile_list.find(item => item.id == isLoadModel.mapcode).label;
                                    });
                                }
                            }
                            else {
                                _this.pMessage.add({ severity: 'warn', summary: '提示！', detail: '人员离线不能严控' });
                            }
                        }

                    }
                },
                {
                    name: '查看详情',
                    onClick: function (e) {
                        _this.showMarkerModel(node);
                    },
                },
                {
                    name: '查看历史轨迹',
                    onClick: function (e) {
                        _this.toLocHistory({ 'data': node });
                    }
                },
            ],
        });
        // tslint:disable-next-line:no-unused-expression
        this.menusContext && this.menusContext.classList.add('hidden');
        this.menusContext = contextMenu.getInstance();
        this.menusContext.style.top = `${e.clientY}px`;
        this.menusContext.style.left = `${e.clientX}px`;
        this.menusContext.classList.remove('hidden');
        document.addEventListener('click', function () {
            _this.hideMenu(contextMenu);
        });
    }

    hideMenu(contextMenu) {
        if (!contextMenu) {
            return;
        }
        const menus = contextMenu.getInstance();
        menus.classList.add('hidden');
    }

    // 获取总人数
    getMarkerTotal() {
        const _this = this;
        this._markersService.getMarksCount().subscribe(res => {
            // @ts-ignore           
            _this.person_total = res || 0;
        });
    }

    onHideMarker() {
        this.displayModel = false;
    }
    onHideMarker1() {
        this.displayModel1 = false;
    }

    ngModelMapSelect(event) {
        this.closePop();
        if (this.personControlStatus) {
            this.pMessage.add({ severity: 'warn', summary: '提示！', detail: '严控中，禁止操作！' });
            return;
        }
        else {
            if (this.Is3DDisplay == true) {
                let o = { "sceneName": event };
                console.log(event);
                this.THREE_APP3D.switchScene(event);

                this.currentSelectedModel = event;
                this.currentSelectedModelName = this.aTile_list.find(item => item.id == event).label;
            }
            else {
                let o = { "map": event };
                console.log(o);
                this.THREE_APP.ChangeSceneto(o);
                this.currentSelectedModel = event;
                this.currentSelectedModelName = this.aTile_list.find(item => item.id == event).label;
            }
        }
    }

    toAlarm(item: any) {
        // console.log(item);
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
        let _this = this;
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
        this.searchTimer = setTimeout(function () {
            _this.searchLights(value);
        }, 1000);
    }

    searchLights(name: string) {
        const _this = this;
        this._servicesLight.getAllByLightName(name).subscribe(res => {
            // console.log(res);
            _this.showLightList = true;
            // @ts-ignore
            _this.light_list = res;
        });
    }
    //灯列表点击事件
    toSwitchLight(item: any) {
        console.log(item);
        let o = {
            id: item.lightAddress   //灯唯一标识符
        };
        let _this = this;
        //         this.THREE_APP.findLight(o,function(res){
        //                 if(res.code==0){
        //                     //跳转成功后打开灯标签
        //                    var lightinfo= _this.lightPointInfo.find(item1=>item1.id==item.lightAddress);
        //                    if(this.Is3DDisplay==true){ 
        //                     _this.THREE_APP.openLightLabel(lightinfo);                   
        //                     }else{  
        //                         //二维                 
        //                     } 

        //                    _this.lightMacList.push(item.lightAddress);
        //                 }
        //             });       
    }

    closePersonControl() {
        this.personControlStatus = false;
        this.THREE_APP.clearkeepWatch('A210');
    }

    referModel() {
        this.viewer.flyTo(this.titleSet, {
            duration: 1
        });
    }
    //模型复位
    modelReset() {

        if (this.Is3DDisplay == true) {
            this.THREE_APP3D.reSet();
        } else {
            this.THREE_APP.Reset();
        }
        this.hiddenModelInfo = true;
    }
    //模型返回上一级
    modelGoBack() {

        if (this.Is3DDisplay == true) {
            //三维返回上一级           
            this.THREE_APP3D.previousLevel();
        } else {
            //二维返回总图
            this.ngModelMapSelect(0);
        }
        this.hiddenModelInfo = true;
    }
    tabChange(e) {
        this.tabAlarmTitle = [0, 2].includes(e) ? '灯具报警' : '人员报警';
    }

    closeModelControl() {
        if (this.model_show_status) {
            if (this.Is3DDisplay == true) {
                this.THREE_APP3D.closeModellab();
            } else {

            }

        } else {
            if (this.Is3DDisplay == true) {
                this.THREE_APP.openModellab();
            } else {

            }

        }
        this.model_show_status = !this.model_show_status;
    }

    // 操作菜单收缩
    toOpen(label: string) {
        if (!label) {
            return;
        }
        this[label] = !this[label];
    }

    closeInfoContainer(): void {
        this.hiddenModelInfo = true;
    }

    toEquiment(type: number, state: number) {
        let cIndex = 0;
        if (type === 1) {
            cIndex = 1;
        }
        this.router.navigate(['/app/main/loc/light-equipment'], {
            queryParams: {
                index: cIndex,
                state: state
            },
        });
    }
}
