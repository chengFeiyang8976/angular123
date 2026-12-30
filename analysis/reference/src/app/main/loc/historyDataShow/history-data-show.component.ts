import {
    Component,
    OnInit,
    ViewChild,
    ElementRef,
    Injector,
    NgZone,
    OnDestroy,
    AfterViewInit,
} from '@angular/core';
import { Router, ActivatedRoute } from '@angular/router';
import { Map, View, Overlay } from 'ol';
import ImageLayer from 'ol/layer/Image';
import Static from 'ol/source/ImageStatic';
import Projection from 'ol/proj/Projection';
import { getCenter, Extent } from 'ol/extent';
import { defaults as defaultControls, ZoomToExtent } from 'ol/control';
import Feature from 'ol/Feature';
import Point from 'ol/geom/Point';
import VectorSource from 'ol/source/Vector';
import VectorLayer from 'ol/layer/Vector';
import { Draw } from 'ol/interaction';
import GeometryType from 'ol/geom/GeometryType';
import IconAnchorUnits from 'ol/style/IconAnchorUnits';
import { AppComponentBase } from '@shared/common/app-component-base';
import {
    LMapsServiceProxy,
    GetLMapForViewDto,
    MarkerLoctionHistoriesServiceProxy,
    ListResultDtoOfGetMarkerLoctionHistoryForViewDto,
    SingleCustomerInfo,
    DataViewServiceProxy,
} from '@shared/service-proxies/service-proxies';
import { ArrayToTreeConverterService } from '@shared/utils/array-to-tree-converter.service';
import {
    CalculateService,
    IMapAxis,
} from '@app/shared/common/calculate.service';
import { Icon, Style, Circle, Stroke, Fill, Text as olText } from 'ol/style';
import { Select } from 'ol/interaction';
import { pointerMove } from 'ol/events/condition';
import { SelectEvent } from 'ol/interaction/Select';
import {
    OlmapService,
    PTreeFindIdType,
} from '@app/shared/common/olmap.service';
import * as moment from 'moment';
import GeoJSON from 'ol/format/GeoJSON';
import LineString from 'ol/geom/LineString';
import { AppConsts } from '@shared/AppConsts';
import { TreeNode, SelectItem } from 'primeng/api';
import { PathOptimization } from '../../../../assets/common/js/pathOptimization.js';
import { Coordinate as POINT2D } from 'ol/coordinate';
import * as _ from 'lodash';
import { THIS_EXPR } from '@angular/compiler/src/output/output_ast';
import { runInThisContext } from 'vm';
import {Starter} from '../../../../assets/src/js/start';



interface IndexMap<T> {
    [test: string]: T;
}
interface HistoryQuary {
    selectDate: Date;
    beginTime: string;
    endTime: string;
    speed: number;
    selectedMarker?: any;
    selectedMap?: any;
}

interface HistoryData {
    mapcode: string;
    feat: Feature;
}

@Component({
    selector: 'app-history-data-show',
    templateUrl: './history-data-show.component.html',
    styleUrls: ['./history-data-show.component.less'],
    styles: [
        `
            :host {
                height: 100%;
            }
            :host >>> .ui-datepicker .ui-datepicker-header {
                background-color: #001f30;
                width: 250px;
            }
            :host >>> .ui-datepicker table {
                font-size: 10px;
                margin: 0.857em 0 0 -10px;
            }
            :host >>> .ui-datepicker table td > span {
                color: #fff !important;
            }
             :host >>>  .highDefinition  .ui-corner-all{
            font-size: 32px !important;
             }
            :host >>>  .highDefinition .ui-widget{
                font-size: 32px;
            }
        `,
    ],
})
export class HistoryDataShowComponent
    extends AppComponentBase
    implements OnInit, OnDestroy, AfterViewInit {
    @ViewChild('mapDivHis', { static: false })
    mapDivView: ElementRef;
    public map: Map;
    markerImageUrl = './assets/images/People/1/1/2.png';
    isPlaying: boolean;
    isExitRoute = true;
    isPause: boolean;
    parentsOriginal: any[] = [];
    aOriginalMarker: any[] = [];
    historyQuary: HistoryQuary = {
        selectDate: moment().toDate(),
        beginTime: '00:00',
        endTime: '23:59',
        speed: 8,
        selectedMarker: null,       
    };
    currentName='';
    featMap: HistoryData[] = [];
    chenFeatMap:HistoryData[] = [];
    HistoryCode=[];
    markers: SelectItem[] = [];
    markersOnline: SelectItem[] = [];
    selectedVlabelShows: boolean[] = [false, false, false];
    markerTreeData: TreeNode[];
    layerTreeData: TreeNode[];
    locationLabel = '';
    poiFeature: Feature;
    poiRadius = 12;
    extent: Extent = [0, 0, 2640, 1940];
    //轨迹优化
    p=new PathOptimization();
    //轨迹优化开启标志位
    TrajectoryOptimization=false;
    //拖动轨迹下标记录
    chenCurrentIndex=-1;
    // mapIsLoading = true;
    childrenMapFeatures: Feature[] = [];
    routeMapFeature: Feature[] = [];   
    // 跳转过来的mac地址
    currentMac: string;
    maxDate: Date = new Date();
    datesDisabled = [];
    datesLoad: boolean;
    highDefinition:boolean;
   // uploadLink: string = AppConsts.remoteServiceBaseUrl + '/File/DownExcelForTrack';  
    en = {
        firstDayOfWeek: 0,
        dayNames: ['周日', '周一', '周二', '周三', '周四', '周五', '周六'],
        dayNamesShort: ['日', '一', '二', '三', '四', '五', '六'],
        dayNamesMin: ['日', '一', '二', '三', '四', '五', '六'],
        monthNames: [
            '一月',
            '二月',
            '三月',
            '四月',
            '五月',
            '六月',
            '七月',
            '八月',
            '九月',
            '十月',
            '十一月',
            '十二月',
        ],
        monthNamesShort: [
            '一月',
            '二月',
            '三月',
            '四月',
            '五月',
            '六月',
            '七月',
            '八月',
            '九月',
            '十月',
            '十一月',
            '十二月',
        ],
        today: '今天',
        clear: 'Clear',
        dateFormat: 'mm/dd/yy',
        weekHeader: 'Wk',
    };
    aSpeed: SelectItem[] = [
        { label: '1X', value: 1 },
        { label: '2X', value: 2 },
        { label: '4X', value: 4 },
        { label: '8X', value: 8 },
    ];
    sliderVal = 0;
    currentTabIdx = 0;
    // 地图列表
    aMaps: any[] = [];
    submitText: any[] = ['轨迹', '定位'];
    drawEvent: Draw;
    contentDuration: number =
        Number(abp.setting.get('AppConfig:popTimeOut')) || 5000;
    constructor(
        injector: Injector,
        public _router: Router,
        private activatedRoute: ActivatedRoute,
        public _zone: NgZone,
        private _calcService: CalculateService,
        private _olmapService: OlmapService,
        private _historyDataService: MarkerLoctionHistoriesServiceProxy,
        private _arrayToTreeConverterService: ArrayToTreeConverterService,
        private _lMapsServiceProxy: LMapsServiceProxy,
        private _DataViewServiceProxy:DataViewServiceProxy,
    ) {
        super(injector);
    }
    currentLayer: GetLMapForViewDto;
    layer: ImageLayer;
    features: Feature[] = [];
    markStyles = {
        mark: new Style({
            image: new Circle({
                radius: 6,
                fill: new Fill({
                    color: '#47d147',
                }),
                stroke: new Stroke({
                    color: '#99e699',
                    width: 2,
                }),
            }),
        }),
        line: new Style({
            fill: new Fill({
                color: 'rgba(255, 100, 55, 0)',
            }),
            stroke: new Stroke({
                color: 'rgba(255, 100, 55, .8)',
                width: 6,
            }),
        }),
    };
    vectorSource = new VectorSource({
        features: this.features,
        attributions: '',
    });
    
    childrenLayerSource = new VectorSource({
        features: this.childrenMapFeatures,
        attributions: 'childenLayer',
    });
    markLayer = new VectorLayer({
        source: this.vectorSource,
        zIndex: 9999
    });
    childrenMapLayer = new VectorLayer({
        source: this.childrenLayerSource,
    });
    routeLayerSource = new VectorSource({
        features: this.routeMapFeature,
        attributions: 'childenLayer',
    });
   
    routeMapLayer = new VectorLayer({
        source: this.routeLayerSource,
    });
    // 区域
    regionFeatures: Feature[] = [];
    regionLayerSource = new VectorSource({
        features: this.regionFeatures,
        attributions: 'childenLayer',
    });
    regionMapLayer = new VectorLayer({
        source: this.regionLayerSource,
        style: this.markStyles['line'],
    });

    selectFeature: any = null;
    selectPointerMove = new Select({
        condition: pointerMove,
        multi: true,
        hitTolerance: 1,
        layers: [this.markLayer],
    });

    receivedfeatures: IndexMap<Feature> = {};
    isLoadfeat = true;
    resultLineFeatures: ListResultDtoOfGetMarkerLoctionHistoryForViewDto;
    allCoordinates: any[] = [];
    allCoordinateMapcodes: any[] = [];
    allCoordinateTimes: moment.Moment[] = [];
    // 原始坐标，分图未被转总图的坐标集合，用于轨迹切换地图后绘制轨迹
    allOriginCoordinates: any[] = [];
    //轨迹样式初始化
    public THREE_APP = null;
    // 轨迹进度条
    scroll: any;
    bar: any;
    mask: any;
    currentIndex = 0;
    // 总图mapcode
    parentMapCode = 1;
    routeAnimation = false;
    now: any;
    speed = 10;
    movedRouteCoords = [];
    moveRouteCode = [];
    snapCoords = new Array({ code: '', coords: [] });
    parentMap: any;
    pathArr_=[];
    selectMonth: string; // 当前日期
    // 坐标集合
    coordsAll: any[] = [];
    // 原始坐标集合
    coordsOriginAll: any[] = [];
    mapsAll: any[] = [];
    timesAll: any[] = [];
    maxCoordsCount = 0;
    currentPlayTime = '00:00';
    // 根据地图茶村出来的定位点列表
    origionMapSearchMarker: any[] = [];
    oMapSearchMarker: any;
    aMapSearchTime: any[] = [];
    showPopup = true;
    timeOutEvent: any;
    // 根据真实时间计算的最大秒数
    maxTimeDiffSlider: number;
    // 当前播放的时间
    sliderPlayTime = '00:00';
    // 间隔查询的时间（10分钟）
    requestIntervelMinute = 4;
    // 地图查询的最终时间
    endRequestTime: moment.Moment;
    // 需要查询的区域
    regionGeojsonStr: string;
    // 需要查询的地图code
    requestMapCode = '1';
    // 分割的查询最终时间
    blockRequestEndTime: moment.Moment;
    // 是否在加载点位信息
    isLoadMarker: boolean;
    timeOutMarkersEvent: any;
    // 加载无数据时次数
    loadNullCount = 0;
    loadSeconds = 150;
    // 当前地图是否为总图
    currentMapCode = 0;
    //访客信息
    g_customer:any;//访客信息
    // 轨迹动态显示
    timeOutFunction(timeoutlength: number, index: number, indexK: number) {
        let self = this;
        if (!self.isPlaying) { return; }
        let timeoutLen = timeoutlength;
        this.currentIndex = index;
        // tslint:disable-next-line:no-unused-expression
        self.timeOutEvent && clearTimeout(self.timeOutEvent);
        self.timeOutEvent = setTimeout(function () {
            if (self.isPause) {
                self.timeOutFunction(timeoutLen, self.currentIndex, indexK);
                return;
            }
            self.currentIndex++;
            if (self.currentIndex === self.maxCoordsCount) {
                self.initPlay();
                self.pMessage.add({
                    severity: 'success',
                    key: 'tc',
                    summary: '播放结束',
                });
                return;
            } else {
               
                let allCoordinates = [].concat(self.allCoordinates);
                //console.log(allCoordinates);
                let coordsAll = [].concat(self.coordsAll);
                //console.log(coordsAll);
                //console.log(self.allCoordinateMapcodes);
                self.currentMapCode = 0;
                if (Number(self.allCoordinateMapcodes[self.currentIndex]) !== 0) {
                    allCoordinates = self.allOriginCoordinates;
                    coordsAll = self.coordsOriginAll;
                    self.currentMapCode = Number(self.allCoordinateMapcodes[self.currentIndex]);
                    //console.log(allCoordinates);
                   // console.log(coordsAll);
                    // console.log(self.currentIndex);
                    // console.log(self.currentMapCode);
                } else {
                    allCoordinates = self.allCoordinates;
                    coordsAll = self.coordsAll;
                    self.currentMapCode = 0;
                }
                if (self.currentIndex < self.maxCoordsCount && self.isPlaying && allCoordinates.length > 0) {                    
                    let current = self.currentIndex;
                    let next = current + 1;
                    if(next==self.maxCoordsCount)
                    {
                        next=next-1;
                    }
                    let points = [allCoordinates[current], allCoordinates[next]];
                    let pt = [
                        allCoordinates[next][0],
                        allCoordinates[next][1],
                    ];
                    let currentMap = self.allCoordinateMapcodes[current];
                    let nextMap = self.allCoordinateMapcodes[next];
                    let is_same_map = currentMap === nextMap;
                    let parentMap = self.getMapByCode(Number(nextMap) + 1);
                    let height = parentMap ? parentMap['data']['lMap']['height'] : 0;
                    if(Number(currentMap)!==0)
                    {
                        //console.log(points);
                        // points[0][1]=points[0][1]*-1;
                        // points[1][1]=points[1][1]*-1;
                    } 
                    if (!is_same_map) {
                        // 获取当前展示地图的信息
                        // console.log('切换地图')
                        self.routeSwitchMap(nextMap);
                        if (Number(nextMap) !== 0 && parentMap) {
                            pt = [pt[0], height - pt[1]];
                            points = points.map((item: any[]) => {
                                return [item[0], height - item[1]];
                            });
                        }
                    } else {
                        if (Number(nextMap) !== 0 && parentMap) {
                            pt = [pt[0], height - pt[1]];
                            points = points.map((item: any[]) => {
                                return [item[0], height - item[1]];
                            });
                        }
                    }
                                       
                    if (self.features.length === 0) {
                        let mark = new Feature({
                            geometry: new Point(pt),
                        });
                        mark.setStyle((itemFeature) => {
                            if (self.selectedVlabelShows[1]) {
                                return new Style({
                                    image: new Circle({
                                        radius: 6,
                                        fill: new Fill({
                                            color: '#47d147',
                                        }),
                                        stroke: new Stroke({
                                            color: '#99e699',
                                            width: 2,
                                        }),
                                    }),
                                    text: new olText({
                                        textAlign: 'center',
                                        //文本基线
                                        textBaseline: 'middle',
                                        backgroundFill: new Fill({
                                            color: 'rgba(0, 26, 35,1)',
                                        }),
                                        //字体样式
                                        font: 'normal 15px 微软雅黑',
                                        //文本内容
                                        text: itemFeature.getProperties()[
                                            'receiveTime'
                                        ],
                                        offsetY: -15,
                                        //填充样式
                                        fill: new Fill({
                                            color: '#fff',
                                        }),
                                    }),
                                });
                            } else {
                                return self.markStyles['mark'];
                            }
                        });
                        self.features.push(mark);
                        self.vectorSource.addFeature(mark);
                    } else {
                        self.features[0].setGeometry(new Point(pt));
                        if(self.currentName){
                            self.features[0].setProperties({
                                receiveTime:
                                self.currentName +
                                    '-' +
                                    moment(
                                        self.allCoordinateTimes[current]
                                    )
                                    .format('HH:mm:ss'),
                            });
                        }else{
                            self.features[0].setProperties({
                                receiveTime:
                                    self.historyQuary.selectedMarker.labelName +
                                    '-' +
                                    moment(
                                        self.allCoordinateTimes[current]
                                    )
                                    .format('HH:mm:ss'),
                            });
                        }
                        
                    }  
                   // console.log(self.allCoordinateTimes[current]);                  
                    if(Number(currentMap)!==0)
                    {
                        //console.log(self.features);
                    }
                    let current_coord_index = 0;
                    let next_coord_index = 0; 
                    var number_chen=0;  
                    for (let i = 0; i < coordsAll.length; i++) {
                        let item = coordsAll[i];                        
                        //chen
                        if(item.length>0)
                        {
                            number_chen+=item.length;
                            if(number_chen>=current+1)
                            {
                                current_coord_index=i;
                                break;
                            }                               
                        }                          
                    }  
                    number_chen=0;
                    for (let i = 0; i < coordsAll.length; i++) {
                        let item = coordsAll[i];                        
                        //chen
                        if(item.length>0)
                        {
                            number_chen+=item.length;                             
                            if(number_chen>=next+1)
                            {
                                next_coord_index=i;
                                break;
                            } 
                        }                          
                    }     
                    let is_mented = current_coord_index === next_coord_index;                   
                    // 跨地图不连接、分段跨楼层不连接
                    if (points && is_same_map && is_mented) {
                        if(Number(currentMap)!==0)
                        {
                           // console.log(points);
                            // points[0][1]=points[0][1]*-1;
                            // points[1][1]=points[1][1]*-1;
                        } 
                        let line: LineString = new LineString(points);
                        let lineFeature: Feature = new Feature({
                            geometry: line,
                        });
                        lineFeature.setStyle(self.markStyles['line']);
                        self.routeLayerSource.addFeature(lineFeature);
                        if(Number(currentMap)!==0)
                        {
                           // console.log(self.routeLayerSource); 
                        }                                        
                        self.chenFeatMap.push({
                            mapcode: currentMap,
                            feat: lineFeature,
                        });                        
                    }
                    let lastMoment = self.allCoordinateTimes[current];
                    let currentMoment =
                        self.allCoordinateTimes[next];
                    self.currentPlayTime = moment(lastMoment).format(
                        'HH:mm:ss'
                    );
                    //console.log(currentMoment);
                    if (currentMoment) {
                        let difMoment = currentMoment.diff(lastMoment);
                        let speed = self.historyQuary.speed;
                        timeoutLen = difMoment / (speed*2);
                        // console.log(difMoment);
                        // console.log(speed);
                        // console.log(timeoutLen);
                        if(difMoment>120000)
                        {
                            timeoutLen=0;
                        }
                    }
                    if (self.isPlaying) {
                        let barLeft = Math.ceil(
                            (current / self.maxCoordsCount) * 100
                        );
                        self.sliderVal = barLeft;
                    }
                    self.timeOutFunction(timeoutLen, current, indexK);
                }
            }
        }, timeoutlength);
    }
    // 绘制根据播放的index轨迹
    drawLineByCurrentIndex1(index: number): void { 
        this.chenCurrentIndex=index;       
        this.routeLayerSource.clear(true);        
        let lineCoords = [];
        let len = 0;
        let coordsAll: any[];
        let current = index;
        let currentMap = Number(this.allCoordinateMapcodes[current]);
        console.log(this.currentMapCode, currentMap);
        if (this.currentMapCode !== currentMap) {            
            this.routeSwitchMap(String(currentMap));
        }
        let allCoordinates: any[];
        let parentMap = this.getMapByCode(1);
        if (this.currentMapCode === 0) {
            allCoordinates = this.allCoordinates;
            coordsAll = [].concat(this.coordsAll);
        } else {
            allCoordinates = this.allOriginCoordinates;
            coordsAll = [].concat(this.coordsOriginAll);
            parentMap = this.getMapByCode(this.currentMapCode + 1);
        }      
        if (!parentMap || !parentMap['data']) { return; }
        let height = parentMap['data']['lMap']['height'];
        let pt = allCoordinates[index];       
        for (let i = 0; i < coordsAll.length; i++) {
            let sCoords = [];
            for (let k = 0; k < coordsAll[i].length; k++) {
                if (index === len) { break; }
                if (this.currentMapCode !== 0) {
                    if(this.currentMapCode==this.HistoryCode[i])
                    {
                        let coords = coordsAll[i][k];
                        coords = [coordsAll[i][k][0], height - coordsAll[i][k][1]];
                        sCoords.push(coords);  
                    }
                    
                }
                else
                {
                    let coords = coordsAll[i][k];
                    sCoords.push(coords);  
                }                              
                len += 1;
            }
            lineCoords[i] = [];
            lineCoords[i] = sCoords;
        }       
        if (this.currentMapCode !== 0 && allCoordinates[index]) {
            pt = [allCoordinates[index][0], height - allCoordinates[index][1]];
        }
        if (this.features.length > 0) {
            this.features[0].setGeometry(new Point(pt));
            this.features[0].setProperties({
                receiveTime:
                this.historyQuary.selectedMarker.labelName +
                    '-' +
                    moment(
                        this.allCoordinateTimes[current]
                    ).format('HH:mm:ss'),
            });
        }
        for (let i = 0; i < lineCoords.length; i++) {
            let item = lineCoords[i];
            if (item) {
                let line: LineString = new LineString(item);
                let lineFeature: Feature = new Feature({
                    geometry: line,
                });
                lineFeature.setStyle(this.markStyles['line']);
                this.routeLayerSource.addFeature(lineFeature);
            }
        }
    }
    // 轨迹播放切换地图
    routeSwitchMap(code: string) {      
        if(this.chenCurrentIndex>0)
        {
            this.HistoryCode=[];
            let copyHistoryCode=[];
            let cur='-1';
            for(let i=0;i<this.chenCurrentIndex;i++)
            {
                if(cur=='-1')
                {
                    cur=this.allCoordinateMapcodes[i];
                    copyHistoryCode.push(cur);
                }
                else
                {
                    if(cur!=this.allCoordinateMapcodes[i])
                    {
                        cur=this.allCoordinateMapcodes[i];
                        copyHistoryCode.push(cur);
                    }
                }
            }
            let copy=0;
            for(let i=0;this.featMap.length;i++)
            {
                // console.log(this.HistoryCode);
                // console.log(copyHistoryCode);
                // console.log(i+"  "+copy);
                if(i>=this.featMap.length)
                {
                    break;
                }               
                if(copyHistoryCode[copy]==this.featMap[i].mapcode)
                {
                    this.HistoryCode.push(this.featMap[i].mapcode);
                }
                else
                {                    
                    copy++;
                    if(copy==copyHistoryCode.length)
                    {
                        break;
                    }
                    if(copyHistoryCode[copy]==this.featMap[i].mapcode)
                    {
                        this.HistoryCode.push(this.featMap[i].mapcode);
                    }
                }
            }
        }      
        // console.log('切换地图'+code);   
        // console.log(this.HistoryCode);           
        //chen 清除图层上的轨迹
        this.routeLayerSource.clear(true);
        //加载该图层轨迹 chen    
        if(this.chenCurrentIndex>0)
        {
            // console.log(this.featMap);
            // console.log(this.HistoryCode);
            // console.log(code);
            // console.log(this.chenCurrentIndex);
            for(let i=0;i<this.HistoryCode.length;i++)
            {
                if(this.featMap[i].mapcode==code)
                {
                    console.log(this.featMap[i]);
                    this.routeLayerSource.addFeature(this.featMap[i].feat);
                }
            }             
        }
        else
        {
            this.chenFeatMap.forEach((element) => {
                if(element.mapcode==code)
                {
                    this.routeLayerSource.addFeature(element.feat);
                }                       
            });  
        }
        //将分图坐标转换为总图坐标 显示到总图上
        if(code=="0"&&this.chenFeatMap.length>0&&this.HistoryCode.length>0)
        {
            // console.log(this.HistoryCode);
            // console.log(this.coordsAll);
            for (let i = 0; i <= this.HistoryCode.length; i++)
            { 
                if(this.coordsAll.length-1>=i)
                {
                    let coordinates=this.coordsAll[i];
                    if(coordinates.length>0)
                    {
                        for(let j=0;j<coordinates.length;j++)
                        {                                  
                            if(j+1!=coordinates.length)
                            {
                                let points = [coordinates[j],coordinates[j+1]];                    
                                let line: LineString = new LineString(points);
                                let lineFeature: Feature = new Feature({
                                    geometry: line,
                                });
                                lineFeature.setStyle(this.markStyles['line']);
                                this.routeLayerSource.addFeature(lineFeature);
                            }                        
                        }
                    }    
                }                
                            
                // if(this.HistoryCode[i]!=code)
                // {
                                        
                // }                
            }
        }         
        this.currentMapCode = Number(code);
        this.mapSelectById(code);
        this.HistoryCode.push(code);
    }
    // 绘制根据播放的index轨迹
    drawLineByCurrentIndex(index: number): void {        
        this.routeLayerSource.clear(true);        
        let lineCoords = [];
        let len = 0;
        let coordsAll: any[];
        let current = index;
        let currentMap = Number(this.allCoordinateMapcodes[current]);
        console.log(this.currentMapCode, currentMap);
        if (this.currentMapCode !== currentMap) {            
            this.routeSwitchMap(String(currentMap));
        }
        let allCoordinates: any[];
        let parentMap = this.getMapByCode(1);
        if (this.currentMapCode === 0) {
            allCoordinates = this.allCoordinates;
            coordsAll = [].concat(this.coordsAll);
        } else {
            allCoordinates = this.allOriginCoordinates;
            coordsAll = [].concat(this.coordsOriginAll);
            parentMap = this.getMapByCode(this.currentMapCode + 1);
        }
        if (!parentMap || !parentMap['data']) { return; }
        let height = parentMap['data']['lMap']['height'];
        let pt = allCoordinates[index];       
        for (let i = 0; i < coordsAll.length; i++) {
            let sCoords = [];
            for (let k = 0; k < coordsAll[i].length; k++) {
                if (index === len) { break; }
                let coords = coordsAll[i][k];
                if (this.currentMapCode !== 0) {
                    coords = [coordsAll[i][k][0], height - coordsAll[i][k][1]];
                }
                sCoords.push(coords);
                len += 1;
            }
            lineCoords[i] = [];
            lineCoords[i] = sCoords;
        }       
        if (this.currentMapCode !== 0 && allCoordinates[index]) {
            pt = [allCoordinates[index][0], height - allCoordinates[index][1]];
        }
        if (this.features.length > 0) {
            this.features[0].setGeometry(new Point(pt));
            this.features[0].setProperties({
                receiveTime:
                this.historyQuary.selectedMarker.labelName +
                    '-' +
                    moment(
                        this.allCoordinateTimes[current]
                    ).format('HH:mm:ss'),
            });
        }
        for (let i = 0; i < lineCoords.length; i++) {
            let item = lineCoords[i];
            if (item) {
                let line: LineString = new LineString(item);
                let lineFeature: Feature = new Feature({
                    geometry: line,
                });
                lineFeature.setStyle(this.markStyles['line']);
                this.routeLayerSource.addFeature(lineFeature);
            }
        }
    }
    
    displayRoute() {
        // console.log(this.allCoordinates);
        // console.log(this.coordsAll);
        // console.log(this.currentIndex);
        // console.log(this.currentMapCode);
        let self = this;
        self.isPlaying = true;
        self.isExitRoute = true;
        if (this.currentTabIdx === 0) {
            let feats = this.childrenLayerSource.getFeatures();
            // 隐藏查询的轨迹
            feats.forEach((item) =>
                item.setStyle(
                    new Style({
                        fill: new Fill({
                            color: 'rgba(255, 0, 0, 0)',
                        }),
                        stroke: new Stroke({
                            color: 'rgba(255, 0, 0, 0)',
                            width: 2,
                        }),
                    })
                )
            );
            let index = 0,
                indexK = 0;
            let firstMap = this.allCoordinateMapcodes[0];
            //console.log(firstMap)
            this.routeSwitchMap(firstMap);
            // console.log(this.allOriginCoordinates[0])
            this.timeOutFunction(100, index, indexK);
        } else {
            this.timeOutMarkers(1000, 0);
        }
    }
    // 播放定位点信息
    timeOutMarkers(timeout: number = 1000, index: number) {
        let self = this;
        if (!self.isPlaying) {
            self.initPlay();
            return;
        }
        let timeoutLen = timeout;
        this.currentIndex = index;
        self.timeOutMarkersEvent && clearTimeout(self.timeOutMarkersEvent);
        self.timeOutMarkersEvent = setTimeout(function () {
            if (self.isPause) {
                self.timeOutMarkers(timeoutLen, self.currentIndex);
                return;
            }
            self.currentIndex++;
            self.sliderPlayTime = self.formatTime(self.currentIndex);
            // 检测当前时间距离上一次查询的时间
            let sliderTime = moment(self.historyQuary.selectDate).set({
                hour: parseInt(self.sliderPlayTime.split(':')[0]) + 8,
                minute: parseInt(self.sliderPlayTime.split(':')[1]),
                second: parseInt(self.sliderPlayTime.split(':')[2])
            });
            // 判断是否加载下一阶段的数据
            if (self.blockRequestEndTime.diff(sliderTime, 'seconds') <= self.loadSeconds && !self.isLoadMarker) {
                let endTime = self.blockRequestEndTime.format('HH:mm');
                let requestEnd = moment(self.historyQuary.selectDate).set({
                    hour: parseInt(endTime.split(':')[0]) + 8,
                    minute: parseInt(endTime.split(':')[1]) + self.requestIntervelMinute,
                    second: 0
                });
                if (requestEnd.diff(self.endRequestTime, 'seconds') > 0) {
                    requestEnd = self.endRequestTime;
                }
                // 加载下一阶段轨迹数据
                self.getHistoryByMapCode(
                    self.regionGeojsonStr,
                    self.blockRequestEndTime,
                    requestEnd,
                    self.requestMapCode,
                    true
                );
            }
            // let aLength = self.aMapSearchTime.length;
            let aLength = self.maxTimeDiffSlider;
            // console.log('currentIndex: ', self.currentIndex)
            if (self.currentIndex === aLength) {
                self.initPlay();
                self.pMessage.add({
                    severity: 'success',
                    key: 'tc',
                    summary: '播放结束',
                });
                return;
            } else {
                if (aLength > 0) {
                    let selectedDate =  moment(self.historyQuary.selectDate).format('YYYY-MM-DD');
                    let markers = self.oMapSearchMarker[selectedDate + ' ' + self.sliderPlayTime];
                    self.currentPlayTime = self.sliderPlayTime;
                    // tslint:disable-next-line:no-unused-expression
                    markers && markers.forEach((element: any) => {
                        // console.log(element)
                        if (element.macAddr !== '') {
                            self.dealMarkerLocation(element);
                        }
                    });
                    if (self.isPlaying) {
                        let barLeft = Math.ceil(
                            (self.currentIndex / aLength) * 100
                        );
                        self.sliderVal = barLeft;
                    }
                    self.timeOutMarkers(timeoutLen, self.currentIndex);
                }
            }
        }, timeoutLen);
    }
    stopPlayRoute(ended: boolean) {
        this.routeAnimation = false;
        this.currentIndex = 0;
        this.childrenMapLayer.on('postrender', function (e) {});
    }
    goBack(){
        window.history.back();
    }
 
    exportMapAsImage(mac?: string){
        let self = this;
        let downloadA = document.createElement('a');
        downloadA.setAttribute('download', '');       
        let beginTime =
            typeof this.historyQuary.beginTime === 'string'
                ? this.historyQuary.beginTime
                : moment(this.historyQuary.beginTime).format('HH:mm');
        let endTime =
            typeof this.historyQuary.endTime === 'string'
                ? this.historyQuary.endTime
                : moment(this.historyQuary.endTime).format('HH:mm');
        console.log(this.historyQuary.selectDate);
        let queryBeginTime = moment(this.historyQuary.selectDate).set({
            hour: parseInt(self.historyQuary.beginTime.split(':')[0]) + 8,
            minute: parseInt(self.historyQuary.beginTime.split(':')[1]),
            second: 0,
        }).format('YYYY-MM-DD HH:mm');
        let queryEndTime = moment(this.historyQuary.selectDate).set({
            hour: parseInt(self.historyQuary.endTime.split(':')[0]) + 8,
            minute: parseInt(self.historyQuary.endTime.split(':')[1]),
            second: 0,
        }).format('YYYY-MM-DD HH:mm');
        let uploadUrl =  AppConsts.remoteServiceBaseUrl;
        uploadUrl += '/File/DownExcelForTrack?MapCodeFilter=0&MacAddrFilter='+mac+'&StartTimeFilter=' +
        queryBeginTime +
        '&EndTimeFilter=' +
        queryEndTime;
        downloadA.setAttribute('href', uploadUrl);
        downloadA.click();
      }
    // 查询轨迹
    generateRoute(mac?: string) {  
        this.currentName='';         
        this.spinner.show();
        this.childrenLayerSource.clear();
        this.allCoordinates = [];
        this.allCoordinateTimes = [];
        this.allCoordinateMapcodes = [];
        this.parentMapCode = 1;
        this.featMap = [];
        this.chenFeatMap=[];
        this.chenCurrentIndex=-1;
        this.clearMarkers();
        this.vectorSource.clear();
        this.selectedVlabelShows = [false, false, false];
        this.routeSwitchMap('0');
        let self = this;
        let macaddr = mac;
        this.historyQuary.beginTime =
            typeof this.historyQuary.beginTime === 'string'
                ? this.historyQuary.beginTime
                : moment(this.historyQuary.beginTime).format('HH:mm');
        this.historyQuary.endTime =
            typeof this.historyQuary.endTime === 'string'
                ? this.historyQuary.endTime
                : moment(this.historyQuary.endTime).format('HH:mm');
        let queryBeginTime = moment(this.historyQuary.selectDate).set({
            hour: parseInt(self.historyQuary.beginTime.split(':')[0]) + 8,
            minute: parseInt(self.historyQuary.beginTime.split(':')[1]),
            second: 0,
        });
        let queryEndTime = moment(this.historyQuary.selectDate).set({
            hour: parseInt(self.historyQuary.endTime.split(':')[0]) + 8,
            minute: parseInt(self.historyQuary.endTime.split(':')[1]),
            second: 0,
        });
        // this.showLoading = true;
        if (this.currentTabIdx === 0) {
            this.getHistoryByMarker(macaddr, queryBeginTime, queryEndTime);
        } else {
            let feat = self.regionLayerSource.getFeatures();
            // let regionGeojsonStr: string;
            if (feat && feat.length > 0) {
                let convertor = new GeoJSON();
                let res = convertor.writeFeature(feat[0]);
                res = JSON.parse(res);
                // 修正Y坐标
                res['geometry']['coordinates'][0] = self.correctRegionY(
                    res['geometry']['coordinates']
                );
                this.regionGeojsonStr = JSON.stringify(res);
            }
            // 查询的最终结束时间，不要改变
            this.endRequestTime = queryEndTime.clone();
            // 计算时间差
            this.maxTimeDiffSlider = this.endRequestTime.diff(queryBeginTime, 'seconds');
            // console.log('maxTimeDiffSlider：', this.maxTimeDiffSlider)
            let requestEnd = queryEndTime.clone();
            // 判断查询时间是否大于20分钟，大雨20分钟开始按照间隔时间计算
            if (this.maxTimeDiffSlider > 1200) {
                // console.log(self.historyQuary.beginTime)
                requestEnd = this.getNextTime(self.historyQuary.beginTime, false);
            }
            this.maxCoordsCount = this.maxTimeDiffSlider;
            this.requestMapCode = this.currentLayer.lMap.code.toString();
            this.markerImageUrl = abp.setting.get('MapMarker:ImageUrl');
            this.getHistoryByMapCode(
                this.regionGeojsonStr,
                queryBeginTime,
                requestEnd,
                this.requestMapCode,
                true
            );
        }
    }
// 查询轨迹
generateRoute1(mac?: string) {           
    this.spinner.show();
    this.childrenLayerSource.clear();
    this.allCoordinates = [];
    this.allCoordinateTimes = [];
    this.allCoordinateMapcodes = [];
    this.parentMapCode = 1;
    this.featMap = [];
    this.chenFeatMap=[];
    this.chenCurrentIndex=-1;
    this.clearMarkers();
    this.vectorSource.clear();
    this.selectedVlabelShows = [false, false, false];
    this.routeSwitchMap('0');
    let self = this;
    let macaddr = mac;
    this.historyQuary.beginTime =
        typeof this.historyQuary.beginTime === 'string'
            ? this.historyQuary.beginTime
            : moment(this.historyQuary.beginTime).format('HH:mm');
    this.historyQuary.endTime =
        typeof this.historyQuary.endTime === 'string'
            ? this.historyQuary.endTime
            : moment(this.historyQuary.endTime).format('HH:mm');
    let queryBeginTime = moment(this.historyQuary.selectDate).set({
        hour: parseInt(self.historyQuary.beginTime.split(':')[0]) + 8,
        minute: parseInt(self.historyQuary.beginTime.split(':')[1]),
        second: 0,
    });
    let queryEndTime = moment(this.historyQuary.selectDate).set({
        hour: parseInt(self.historyQuary.endTime.split(':')[0]) + 8,
        minute: parseInt(self.historyQuary.endTime.split(':')[1]),
        second: 0,
    });
    // this.showLoading = true;
    if (this.currentTabIdx === 0) {
        this.getHistoryByMarker(macaddr, queryBeginTime, queryEndTime);
    } else {
        let feat = self.regionLayerSource.getFeatures();
        // let regionGeojsonStr: string;
        if (feat && feat.length > 0) {
            let convertor = new GeoJSON();
            let res = convertor.writeFeature(feat[0]);
            res = JSON.parse(res);
            // 修正Y坐标
            res['geometry']['coordinates'][0] = self.correctRegionY(
                res['geometry']['coordinates']
            );
            this.regionGeojsonStr = JSON.stringify(res);
        }
        // 查询的最终结束时间，不要改变
        this.endRequestTime = queryEndTime.clone();
        // 计算时间差
        this.maxTimeDiffSlider = this.endRequestTime.diff(queryBeginTime, 'seconds');
        // console.log('maxTimeDiffSlider：', this.maxTimeDiffSlider)
        let requestEnd = queryEndTime.clone();
        // 判断查询时间是否大于20分钟，大雨20分钟开始按照间隔时间计算
        if (this.maxTimeDiffSlider > 1200) {
            // console.log(self.historyQuary.beginTime)
            requestEnd = this.getNextTime(self.historyQuary.beginTime, false);
        }
        this.maxCoordsCount = this.maxTimeDiffSlider;
        this.requestMapCode = this.currentLayer.lMap.code.toString();
        this.markerImageUrl = abp.setting.get('MapMarker:ImageUrl');
        this.getHistoryByMapCode(
            this.regionGeojsonStr,
            queryBeginTime,
            requestEnd,
            this.requestMapCode,
            true
        );
    }
}
    
    // 获取下一阶段的时间
    getNextTime(time: string = '00:00', q?: boolean) {
        return moment(this.historyQuary.selectDate).set({
            hour: q ? parseInt(time.split(':')[0]) : parseInt(time.split(':')[0]) + 8,
            minute: parseInt(time.split(':')[1]) + this.requestIntervelMinute,
            second: 0,
        });
    }

    //轨迹优化算法
    isOk(originalTrajectory:any[]){
        //var originalTrajectory1 = [{"point":[1732,1397],"date":1636623132359},{"point":[1715,1397],"date":1636623132359},{"point":[1724,1397],"date":1636623132359},{"point":[1733,1397],"date":1636623132359},{"point":[1724,1397],"date":1636623132359},{"point":[1715,1397],"date":1636623132359},{"point":[1706,1397],"date":1636623132359},{"point":[1689,1397],"date":1636623132359},{"point":[1680,1397],"date":1636623132359},{"point":[1671,1397],"date":1636623132359},{"point":[1663,1397],"date":1636623132359},{"point":[1654,1397],"date":1636623132359},{"point":[1645,1397],"date":1636623132359},{"point":[1636,1397],"date":1636623132359},{"point":[1619,1397],"date":1636623132359},{"point":[1610,1397],"date":1636623132359},{"point":[1601,1397],"date":1636623132359},{"point":[1584,1397],"date":1636623132359},{"point":[1576,1397],"date":1636623132359},{"point":[1567,1397],"date":1636623132359},{"point":[1559,1397],"date":1636623132359},{"point":[1559,1397],"date":1636623132359},{"point":[1559,1397],"date":1636623132359},{"point":[1559,1397],"date":1636623132359},{"point":[1559,1397],"date":1636623132359},{"point":[1550,1397],"date":1636623132359},{"point":[1541,1397],"date":1636623132359},{"point":[1532,1397],"date":1636623132359},{"point":[1524,1397],"date":1636623132359},{"point":[1524,1404],"date":1636623132359},{"point":[1524,1393],"date":1636623132359},{"point":[1524,1410],"date":1636623132359},{"point":[1514,1410],"date":1636623132359},{"point":[1514,1410],"date":1636623132359},{"point":[1514,1429],"date":1636623132359},{"point":[1514,1419],"date":1636623132359},{"point":[1514,1419],"date":1636623132359},{"point":[1505,1412],"date":1636623132359},{"point":[1496,1404],"date":1636623132359},{"point":[1487,1397],"date":1636623132359},{"point":[1487,1397],"date":1636623132359},{"point":[1459,1397],"date":1636623132359},{"point":[1450,1397],"date":1636623132359},{"point":[1441,1397],"date":1636623132359},{"point":[1432,1397],"date":1636623132359},{"point":[1432,1397],"date":1636623132359},{"point":[1423,1397],"date":1636623132359},{"point":[1405,1397],"date":1636623132359},{"point":[1387,1397],"date":1636623132359},{"point":[1387,1397],"date":1636623132359},{"point":[1378,1397],"date":1636623132359},{"point":[1378,1397],"date":1636623132359},{"point":[1378,1397],"date":1636623132359},{"point":[1378,1397],"date":1636623132359},{"point":[1378,1397],"date":1636623132359},{"point":[1378,1397],"date":1636623132359},{"point":[1378,1397],"date":1636623132359},{"point":[1369,1397],"date":1636623132359},{"point":[1360,1397],"date":1636623132359},{"point":[1332,1397],"date":1636623132359},{"point":[1332,1397],"date":1636623132359},{"point":[1314,1397],"date":1636623132359},{"point":[1305,1397],"date":1636623132359},{"point":[1296,1397],"date":1636623132359},{"point":[1296,1397],"date":1636623132359},{"point":[1287,1397],"date":1636623132359},{"point":[1278,1397],"date":1636623132359},{"point":[1251,1397],"date":1636623132359},{"point":[1233,1397],"date":1636623132359},{"point":[1224,1397],"date":1636623132359},{"point":[1206,1397],"date":1636623132359},{"point":[1206,1397],"date":1636623132359},{"point":[1206,1397],"date":1636623132359},{"point":[1197,1397],"date":1636623132359},{"point":[1197,1397],"date":1636623132359},{"point":[1197,1397],"date":1636623132359},{"point":[1197,1397],"date":1636623132359},{"point":[1197,1397],"date":1636623132359},{"point":[1186,1378],"date":1636623132359},{"point":[1176,1366],"date":1636623132359},{"point":[1165,1354],"date":1636623132359},{"point":[1155,1343],"date":1636623132359},{"point":[1155,1350],"date":1636623132359},{"point":[1155,1350],"date":1636623132359},{"point":[1155,1350],"date":1636623132359},{"point":[1155,1343],"date":1636623132359},{"point":[1155,1336],"date":1636623132359},{"point":[1145,1329],"date":1636623132359},{"point":[1145,1329],"date":1636623132359},{"point":[1135,1322],"date":1636623132359},{"point":[1125,1322],"date":1636623132359},{"point":[1116,1322],"date":1636623132359},{"point":[1116,1322],"date":1636623132359},{"point":[1116,1322],"date":1636623132359},{"point":[1116,1322],"date":1636623132359},{"point":[1116,1322],"date":1636623132359},{"point":[1106,1322],"date":1636623132359},{"point":[1097,1322],"date":1636623132359},{"point":[1077,1322],"date":1636623132359},{"point":[1058,1322],"date":1636623132359},{"point":[1058,1322],"date":1636623132359},{"point":[1048,1322],"date":1636623132359},{"point":[1029,1322],"date":1636623132359},{"point":[1019,1322],"date":1636623132359},{"point":[1009,1322],"date":1636623132359},{"point":[982,1309],"date":1636623132359},{"point":[982,1309],"date":1636623132359},{"point":[954,1297],"date":1636623132359},{"point":[961,1279],"date":1636623132359},{"point":[944,1266],"date":1636623132359},{"point":[955,1267],"date":1636623132359},{"point":[977,1267],"date":1636623132359},{"point":[964,1274],"date":1636623132359},{"point":[975,1275],"date":1636623132359},{"point":[975,1261],"date":1636623132359},{"point":[975,1247],"date":1636623132359},{"point":[975,1233],"date":1636623132359},{"point":[975,1220],"date":1636623132359},{"point":[972,1210],"date":1636623132359},{"point":[970,1201],"date":1636623132359},{"point":[967,1191],"date":1636623132359},{"point":[965,1182],"date":1636623132359},{"point":[957,1182],"date":1636623132359},{"point":[949,1182],"date":1636623132359},{"point":[941,1182],"date":1636623132359},{"point":[933,1182],"date":1636623132359},{"point":[925,1182],"date":1636623132359},{"point":[917,1182],"date":1636623132359},{"point":[909,1182],"date":1636623132359},{"point":[902,1182],"date":1636623132359},{"point":[894,1182],"date":1636623132359},{"point":[886,1182],"date":1636623132359},{"point":[878,1182],"date":1636623132359},{"point":[878,1182],"date":1636623132359},{"point":[878,1182],"date":1636623132359},{"point":[870,1182],"date":1636623132359},{"point":[870,1182],"date":1636623132359},{"point":[870,1182],"date":1636623132359},{"point":[870,1182],"date":1636623132359},{"point":[870,1182],"date":1636623132359},{"point":[870,1182],"date":1636623132359},{"point":[870,1182],"date":1636623132359},{"point":[870,1182],"date":1636623132359},{"point":[870,1182],"date":1636623132359},{"point":[870,1182],"date":1636623132359},{"point":[870,1182],"date":1636623132359},{"point":[870,1182],"date":1636623132359},{"point":[870,1182],"date":1636623132359},{"point":[870,1182],"date":1636623132359},{"point":[870,1182],"date":1636623132359},{"point":[870,1182],"date":1636623132359},{"point":[870,1182],"date":1636623132359},{"point":[870,1182],"date":1636623132359},{"point":[870,1182],"date":1636623132359},{"point":[870,1182],"date":1636623132359},{"point":[870,1182],"date":1636623132359},{"point":[870,1182],"date":1636623132359},{"point":[870,1182],"date":1636623132359},{"point":[854,1133],"date":1636623132359},{"point":[838,1085],"date":1636623132359},{"point":[822,1036],"date":1636623132359},{"point":[807,988],"date":1636623132359},{"point":[807,988],"date":1636623132359},{"point":[807,988],"date":1636623132359},{"point":[807,988],"date":1636623132359},{"point":[807,988],"date":1636623132359},{"point":[807,988],"date":1636623132359},{"point":[807,988],"date":1636623132359},{"point":[807,988],"date":1636623132359},{"point":[807,988],"date":1636623132359},{"point":[807,951],"date":1636623132359},{"point":[807,951],"date":1636623132359},{"point":[807,951],"date":1636623132359},{"point":[849,919],"date":1636623132359}];
     
        var p = new PathOptimization();
        p.init({
            threshold:30,   // 阈值
            basicPath:"../../../../assets/common/js/"  // 路网数据所在地址
        },function(){
            //轨迹优化
            p.interpolation(0,originalTrajectory,function(res){
                //返回优化后的轨迹
                //console.log(res);
                // res.forEach(element => {
                //     console.log(element.date);
                //     console.log(moment(element.date).format('YYYY-MM-DD HH:mm:ss'));
                // });
                console.log(res);
                return res;
            });
        });
    }
    //测试新轨迹样式
    showHistoryDate1(){
        let historyDate=[];
        let o = {
            map:0,
            points:[
                [790.5025,1148.237015],
                [1096.5025,871.247015],
                [1098.4925,527.237015],
                [1524.5025,517.237015],
                [1479.5025,1134.237015]
            ]
        }
        console.log(o);
        this.THREE_APP.showHistoryDate(o);
    }
    // 根据标签查询轨迹
    getHistoryByMarker(
        macaddr: string,
        queryBeginTime: moment.Moment,
        queryEndTime: moment.Moment
    ) {
        let self = this;
        self.allCoordinates=[];
        self.allCoordinateMapcodes=[];
        self.coordsAll=[];
        self.coordsOriginAll=[];
        self.allOriginCoordinates=[];
        self.HistoryCode=[];
        this._historyDataService
            .getHistoryList(macaddr, queryBeginTime, queryEndTime, '')
            .subscribe(
                (result: ListResultDtoOfGetMarkerLoctionHistoryForViewDto) => {
                    self.spinner.hide();
                    if (!result.items) {
                        self.pMessage.add({
                            severity: 'warn',
                            key: 'tc',
                            summary: '该时间段内无轨迹数据！',
                        });
                        return;
                    } else if (result.items) {
                        // 总图的信息
                        self.parentMap = self.getMapByCode(1);                                                 
                        result.items.forEach((item, index) => {                            
                            const { mapCode, geoJsonLineStr } = item['markerLoctionHistory'];
                            // console.log(mapCode)
                            let mapInfo = self.getMapByCode(
                                Number(mapCode) + 1
                            );
                            let allCoordinateMapcodes = [],
                                allCoordinates = [],
                                allCoordinateTimes = [],
                                allOriginCoordinates = [];
                            self.coordsAll[index] = [];
                            self.coordsOriginAll[index] = [];
                            let feature = new GeoJSON().readFeature(geoJsonLineStr);
                            let geoLine = feature.getGeometry() as LineString;
                            let coordinates = geoLine.getCoordinates();
                            //开启轨迹优化
                            if(self.TrajectoryOptimization==true){                                
                            }else{
                                allOriginCoordinates = [].concat(coordinates);
                                self.allOriginCoordinates.push(...allOriginCoordinates);
                            }                            
                            let aTime = feature.getProperties().dateIimeList;
                            let snapTime: moment.Moment;
                            // 将分图轨迹单独绘制到总图上                           
                            if (mapInfo.data.lMap.code !== self.parentMapCode) {
                                //开启轨迹优化
                                if(self.TrajectoryOptimization==true){
                                    allOriginCoordinates = [].concat(coordinates);
                                    self.allOriginCoordinates.push(...allOriginCoordinates);  
                                }                                                             
                                coordinates = self.childCoordToParentCoord(
                                    mapInfo,
                                    geoLine.getCoordinates(),
                                    self.parentMap
                                );                                
                            }
                            else{ 
                                //开启轨迹优化
                                if(self.TrajectoryOptimization==true){
                                    let originalTrajectory=[];
                                    for (let i = 0; i < coordinates.length; i++)
                                    {
                                        originalTrajectory.push({"point":[coordinates[i][0],coordinates[i][1]],"date":moment(aTime[i]).valueOf()});
                                    } 
                                    let newcoordinate=[];
                                    let newaTime=[];                                                           
                                    self.p.interpolation(0,originalTrajectory,function(res){                                  
                                        res.forEach(element => {
                                            let finalMasterPoint: POINT2D = [0, 0];
                                            finalMasterPoint[0]=element.point[0];
                                            finalMasterPoint[1]=element.point[1];
                                            newcoordinate.push(finalMasterPoint);
                                            newaTime.push(moment(element.date).format('YYYY-MM-DD HH:mm:ss'));
                                        });
                                    });                                                            
                                    coordinates=newcoordinate;
                                    aTime=newaTime;  
                                    allOriginCoordinates = [].concat(coordinates);
                                    self.allOriginCoordinates.push(...allOriginCoordinates);   
                                }                       
                            }       
                            for (let i = 0; i < coordinates.length; i++) {                               
                                coordinates[i][1] = mapInfo['data']['lMap']['height'] - coordinates[i][1];                              
                                    self.allCoordinateMapcodes.push(mapCode);
                                    self.allCoordinates.push(coordinates[i]);                                  
                                    allCoordinates.push(coordinates[i]);
                                    if (aTime[i]) {
                                        snapTime = moment(aTime[i]);
                                    }
                                    self.allCoordinateTimes.push(snapTime);                                  
                            }
                            self.coordsAll[index] = allCoordinates;
                            self.coordsOriginAll[index] = allOriginCoordinates;
                            geoLine.setCoordinates(coordinates);
                            feature.setGeometry(geoLine);
                            feature.setStyle(self.markStyles['line']);
                            self.featMap.push({
                                mapcode: mapCode,
                                feat: feature,
                            });
                        });


                        // var abc=[];
                        // console.log(new Date().getTime())
                        // result.items.forEach((item, index)=>{
                        //     const { mapCode, geoJsonLineStr } = item['markerLoctionHistory'];
                        //     let mapInfo = self.getMapByCode(
                        //         Number(mapCode) + 1
                        //     );
                        //     let feature = new GeoJSON().readFeature(geoJsonLineStr);
                        //     let aTime = feature.getProperties().dateIimeList;
                        //     let geoLine = feature.getGeometry() as LineString;
                        //     let coordinates = geoLine.getCoordinates();
                        //     let originalTrajectory=[];
                        //     if (mapInfo.data.lMap.code == self.parentMapCode) {
                        //         for (let i = 0; i < coordinates.length; i++)
                        //         {
                        //             originalTrajectory.push({"point":[coordinates[i][0],coordinates[i][1]],"date":moment(aTime[i]).valueOf()});
                        //         }  
                        //         abc.push(originalTrajectory);
                        //     }
                        // })
                        // console.log(JSON.stringify(abc));
                       // this.getaaa(abc);
                        
                        self.maxCoordsCount = self.allCoordinates.length;
                        self.isExitRoute = false;
                        self.features = [];
                        // 绘制线路
                        self.featMap.forEach((element) => {
                            //上湾版本 总图不展示分图轨迹
                           // this.routeSwitchMap(String(self.featMap[0].mapcode));
                            // if(element.mapcode==String(self.featMap[0].mapcode))
                            // {                                
                            //     self.drawGeoLine(element.feat);
                            // }   
                           self.drawGeoLine(element.feat);                         
                        });
                    }
                }
            );
    }
    getaaa(arr)
    {
        let num =0;
        const abc = ()=>{
            if(arr[num]){
                this.p.interpolation(0,arr[num],function(res){
                    console.log(res);
                    console.log(new Date().getTime())
                    num++;
                    abc();
                })  
            }
        } 
        abc();   
    }
    // 根据地图查询定位点
    getHistoryByMapCode(
        regionStr: string,
        queryBeginTime: moment.Moment,
        queryEndTime: moment.Moment,
        code: string,
        block?: boolean
    ) {
        // let firstShow = 20;
        this.isLoadMarker = true;
        this.blockRequestEndTime = queryEndTime;
        let self = this;
        // console.log(queryBeginTime.format("HH:mm"), queryEndTime.format("HH:mm"))
        this._historyDataService
            .getHistoryListByMap(regionStr, queryBeginTime, queryEndTime, code)
            .subscribe((result) => {
                // console.log(result)
                self.isLoadMarker = false;
                self.origionMapSearchMarker = [];
                if (result && result.length > 0) {
                    self.loadNullCount = 0;
                    self.spinner.hide();
                    // return
                }
                // 当分区查询为空时
                if (block && (!result || result.length === 0)) {
                    let times = self.splitTime(queryBeginTime.format('HH:mm:ss'), queryEndTime.format('HH:mm:ss'), 60 * self.requestIntervelMinute);
                    // console.log(times)
                    result = times.map(item => {
                        return {cntToUI: 0, macAddr: '', location: {time: item, mapcode: Number(code), x: 0, y: 0}};
                    });
                    self.loadNullCount++;
                }
                // console.log(result)
                let cIndex = self.currentIndex;
                // console.log(cIndex, result[cIndex])
                self.origionMapSearchMarker.length = cIndex;
                self.aMapSearchTime.length = cIndex;
                self.origionMapSearchMarker = self.origionMapSearchMarker.concat(...result);
                self.oMapSearchMarker = _.groupBy(self.origionMapSearchMarker, 'location.time');
                // console.log(self.oMapSearchMarker)
                let aMapSearchTime = Object.getOwnPropertyNames(self.oMapSearchMarker);
                self.aMapSearchTime = self.aMapSearchTime.concat(...aMapSearchTime);
                // console.log(self.aMapSearchTime)
                // let showMarkers =
                // self.origionMapSearchMarker.length > firstShow
                //         ? self.origionMapSearchMarker.splice(0, firstShow)
                //         : self.origionMapSearchMarker;
                // showMarkers.forEach((item) => {
                //     self.dealMarkerLocation(item);
                // });
                self.isExitRoute = false;
                // 再加载下一段requestIntervelMinute
                if (self.loadNullCount > 0) {
                    let startTime = self.getNextTime(queryBeginTime.format('HH:mm'), true);
                    let endTime = self.getNextTime(queryEndTime.format('HH:mm'), true);
                    self.getHistoryByMapCode(regionStr, startTime, endTime, code, block);
                } else {
                    let initMarkers = Object.keys(self.oMapSearchMarker)[0];
                    console.log(self.oMapSearchMarker[initMarkers])
                    self.oMapSearchMarker[initMarkers].forEach(element => {
                        self.dealMarkerLocation(element);
                    });
                }
            });
    }
    splitTime(start: string = '00:00:00', end: string = '23:59:59', amount: number) {
        let date = moment(this.historyQuary.selectDate).format('YYYY-MM-DD');
        let startTime = new Date(date + ' ' + start),
            endTime = new Date(date + ' ' + end),
            gap = (Number(endTime) - Number(startTime)) / amount
        ;
        // console.log(startTime, endTime)
        let temp = [];
        for (let i = 0; i < amount; i++) {
            startTime.setMilliseconds(startTime.getMilliseconds() + gap);
            temp[i] = moment(new Date(startTime.getTime())).format('YYYY-MM-DD HH:mm:ss');
        }
        return temp;
    }
    clearMarkers() {
        let self = this;
        self.origionMapSearchMarker.forEach((element) => {
            let currentFeat = self.vectorSource.getFeatureById(element.macAddr);
            // tslint:disable-next-line:no-unused-expression
            currentFeat && self.vectorSource.removeFeature(currentFeat);
        });
    }
    // 将子图坐标转化为总图坐标
    childCoordToParentCoord(datalayer: any, regionCoords: any, parentMap: any) {
        let mapAxis: IMapAxis = {
            leftTopX: datalayer['data']['lMap']['relatedLeftTopX'],
            leftTopY: datalayer['data']['lMap']['relatedLeftTopY'],
            rightBottomX: datalayer['data']['lMap']['relatedpRigthBottomX'],
            rightBottomY: datalayer['data']['lMap']['relatedpRigthBottomY'],
        };
        let self = this;
        regionCoords = regionCoords.map((item: any) => {
            let coord = self._calcService.GetMasterPoint(
                mapAxis,
                item,
                datalayer.data.lMap.splitType,
                datalayer.data.lMap.width,
                datalayer.data.lMap.height
            );
            return coord;
        });
        return regionCoords;
    }
    // 修正Y坐标
    correctRegionY(coordinates: any[]) {
        if (Object.prototype.toString.call(coordinates) === '[object Array]') {
            let aCoordinates = coordinates[0];
            coordinates = aCoordinates.map((item: any[]) => {
                item[1] = this.extent[3] - item[1];
                return item;
            });
            return coordinates;
        }
        return [];
    }
    // 绘制轨迹
    drawGeoLine(feature: Feature) {
        this.childrenLayerSource.addFeature(feature);
    }
    // 初始化播放
    initPlay() {
        clearTimeout(this.timeOutEvent);
        this.isPlaying = false;
        this.isPause = false;
        this.features = [];
        this.snapCoords = [];
        this.movedRouteCoords = [];
        this.moveRouteCode = [];
        this.vectorSource.clear();
        this.regionLayerSource.clear();
        this.isExitRoute = true;
        this.routeLayerSource.clear();
        let feats = this.childrenLayerSource.getFeatures();
        feats.forEach((item) => item.setStyle(this.markStyles['line']));
        this.selectedVlabelShows = [false, false, false];
        this.sliderVal = 0;
        this.currentIndex = 0;
        this.currentPlayTime = '00:00:00';
    }

    getMapByCode(code: number) {
        if (code === 1) {
            return this.layerTreeData[0];
        }
        return this.layerTreeData[0]['children'].find(
            (item) => item['data']['lMap']['code'] === code
        );
    }

    pause() {
        this.isPause = true;
    }
    play() {
        this.isPause = false;
    }
    stop() {
        this.initPlay();
    }
    labelShowChange(e: any, v: number) {
        const { checked } = e;
        this.selectedVlabelShows[v - 1] = checked;
    }

    styleFunction(feature: any, markerIconUrl: string) {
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
                src: markerIconUrl,
            }),
            text: new olText({
                textAlign: 'center',
                //文本基线
                textBaseline: 'middle',
                //字体样式
                font: 'normal 14px 微软雅黑',
                //文本内容
                text: feature.getProperties()['markname'],
                offsetY: -15,
                //填充样式
                fill: new Fill({
                    color: '#ff0000',
                }),
            }),
        });
    }
    ngOnInit() {     
        this.highDefinition=false;          
        let thisComponent = this;
        let projection = new Projection({
            code: 'xkcd-image',
            units: 'pixels',
            extent: this.extent,
        });
        let sourceConfig = {
            attributions: '',
            url: '/assets/images/loading.png',
            projection: projection,
            imageExtent: this.extent,
        };
        let layerSource: Static = new Static(sourceConfig);
        this.layer = new ImageLayer({
            visible: true,
            source: layerSource,
        });
        
        this.map = new Map({
            controls: defaultControls({ attribution: false }).extend([
                new ZoomToExtent({
                    label: '全',
                    tipLabel: '显示全图',
                }),
                // new ZoomSlider()
            ]),
            layers: [
                this.layer,
                this.childrenMapLayer,
                this.markLayer,
                this.routeMapLayer,
                this.regionMapLayer,
            ],
            // overlays: [overlay],
            view: new View({
                projection: projection,
                center: getCenter(this.extent),
                zoom: 1,
                maxZoom: 5,
                minZoom: 0.1,
            }),
        });
        this.getLayers();
        // 根据传递进来的mac地址查询某人的轨迹 原逻辑
        // this.activatedRoute.queryParams.subscribe((queryParam) => {
        //     if ('mac' in queryParam) {
        //         thisComponent.currentMac = queryParam['mac'];
        //         thisComponent.historyQuary.selectedMarker = thisComponent.findSelectMarker(thisComponent.currentMac);
        //         thisComponent.historyQuary.endTime = moment(new Date()).format('HH:mm');
        //         thisComponent.generateRoute(thisComponent.currentMac);
        //     }
        // });
        //浦东法院版本策略
        this.activatedRoute.queryParams.subscribe((queryParam) => {
            if ('mac' in queryParam) {
                thisComponent.currentMac = queryParam['mac'];
                thisComponent.historyQuary.selectedMarker={'labelName':queryParam['markName']};  
                thisComponent.currentName=queryParam['markName'];      
                thisComponent.historyQuary.selectDate = moment(Number(queryParam['startTime'])).toDate();
                console.log(thisComponent.historyQuary.selectDate);
                thisComponent.historyQuary.beginTime=moment(Number(queryParam['startTime'])).format('HH:mm');
                thisComponent.historyQuary.endTime=moment(Number(queryParam['endTime'])).format('HH:mm');
                //thisComponent.historyQuary.endTime = moment(new Date()).format('HH:mm');
                thisComponent.generateRoute1(thisComponent.currentMac);

                //获取访客信息
                //获取访客历史位置
                thisComponent._DataViewServiceProxy
                .getTodayCustomer(queryParam['mac'],queryParam['identityCardId'],queryParam['personName'],queryParam['bindTime'])
                .subscribe((res:SingleCustomerInfo)=>{
                    console.log(res)
                    thisComponent.g_customer=res;
                })
            }
        });
        this.map.addInteraction(this.selectPointerMove);
        this.map.on('contextmenu', function (event) {
            event.preventDefault();
            thisComponent.map.removeInteraction(thisComponent.drawEvent);
            thisComponent.regionLayerSource.clear();
            if (thisComponent.currentTabIdx === 1) {
                thisComponent.addInteractions();
            }
        });
        this.map.on('singleclick', function(event) {
            const { originalEvent } = event;
            if (originalEvent['target']['id'] === 'share') {
                thisComponent.pMessage.add({ key: 'custom', sticky: true, severity: 'info', summary: '地图操作需知', detail: '1：可在地图上直接绘制需要查询的区域，默认全图查询；', data: '2：左键点击开始绘制，左键双击结束绘制，再次左键单击清除上次区域，重新开始绘制\n' +
                        '右键清除绘制区域' });
                thisComponent.map.removeInteraction(thisComponent.drawEvent);
            }
        });
    }
    // 地图查询时设置相关地图配置
    setMapSearchMapServer() {
        let thisComponent = this;
        let markerContentTime: any;
        let container = document.getElementById('popup');
        let content = document.getElementById('popup-content');
        let close = document.getElementById('popup-close');
        let overlay = new Overlay({
            element: container,
            autoPan: true,
            // positioning: 'center-center',
            autoPanAnimation: {
                duration: 250,
            },
        });
        this.map.addOverlay(overlay);
        // console.log(this.map)
        this.selectPointerMove.on('select', function (evt: SelectEvent) {
            const { selected } = evt;
            // console.log(selected)
            thisComponent.showPopup = false;
			clearInterval(markerContentTime);
			if (selected.length === 1) {
				let feat = evt.selected[0];
				if (!feat || !feat.getId()) {
					overlay.setPosition(undefined);
					return;
				}
				let fid = feat.getId().toString();
				let aa = feat.getGeometry().getExtent();
				let coordinate = getCenter(aa);
				let node = thisComponent._olmapService.findTreeNodeRecursive(
					thisComponent.markerTreeData[0],
					fid,
					PTreeFindIdType.MacID
				);
				if (!node) {
                    // abp.notify.warn('标签配置中找不到标签：' + fid);
                    thisComponent.pMessage.add({ severity: 'warn', key: 'tc', summary: '标签配置中找不到标签：' + fid });
					return;
				}
				// 格式化缺省信息
				node.data.locationMaker.phoneNum = node.data.locationMaker.phoneNum ? node.data.locationMaker.phoneNum : '--';
				node.data.locationMaker.otherInfo = node.data.locationMaker.otherInfo
					? node.data.locationMaker.otherInfo
					: '--';
                // console.log(node)
                let userImgUrl = node.data.locationMaker.imgUr
                ? AppConsts.remoteServiceBaseUrl +
                node.data.locationMaker.imgUr
                : '/assets/images/head.png';
				// let userImgUrl = node.data.locationMaker.imgUr ? AppConsts.remoteServiceBaseUrl + node.data.locationMaker.imgUr : '';
                // <p style="margin-bottom: 0.3rem;">部门：${node.data.original}</p>
                content.innerHTML =
					`<div class="clearFloat">
						<div style="float: left;width: 150px;">
						<p style="margin-bottom: 0.3rem;">姓名：${node.data.locationMaker.name}</p>
						<p style="margin-bottom: 0.3rem;">电话：${node.data.locationMaker.phoneNum}</p>
						<p style="margin-bottom: 0.3rem;">ID：${node.data.locationMaker.identifyID}</p>
						</div>
						<div style="float: left; width: 52px; height: 64px; background-image: url(${userImgUrl}); background-repeat: no-repeat;
						background-size: contain;
						border-radius: 3px;
						background-color: #132133;"></div>
					</div>
					<div>
						<p style="margin-bottom: 0.3rem;">人员类别：${node.data.locationMaker.workType || '--'}</p>
						<p style="margin-bottom: 0.3rem;">交底时间：${thisComponent.formatDateTime(node.data.locationMaker.jiaoDiTime ? moment(node.data.locationMaker.jiaoDiTime).format('YYYY-MM-DD HH:mm') : '--')}</p>
						<p style="margin-bottom: 0.3rem;">教育时间：${thisComponent.formatDateTime(node.data.locationMaker.eduTime ? moment(node.data.locationMaker.eduTime).format('YYYY-MM-DD HH:mm') : '--')}</p>
						<p style="margin-bottom: 0.3rem;">其他信息：${node.data.locationMaker.otherInfo}</p>
					</div>`;
				overlay.setPosition(coordinate);
			} else if (selected.length > 1) {
				let contentHtml = '';
				let selectedTotal = selected.length; // 选取的人数
				let aFet = evt.selected;
				let aFid = aFet.map((item) => item.getId().toString());
				let aa = aFet[0].getGeometry().getExtent();
				let coordinate = getCenter(aa);
				let node = new Array();
				for (let i = 0; i < aFid.length; i++) {
					let fid = aFid[i];
					let cNode = thisComponent._olmapService.findTreeNodeRecursive(
						thisComponent.markerTreeData[0],
						fid,
						PTreeFindIdType.MacID
					);
					cNode && node.push(cNode['data']['locationMaker']['name']);
				}
				node.forEach((item, index) => {
					if (index === 0) {
						contentHtml += '<p style="margin-bottom: 0.3rem;">总人数：' + selectedTotal + '人</p>';
					}
					contentHtml += '<p style="margin-bottom: 0.3rem;">' + item + '</p>';
				});
				content.innerHTML = contentHtml;
				overlay.setPosition(coordinate);
			}
			// 关闭信息弹框
			close.addEventListener('click', function () {
                thisComponent.showPopup = true;
                overlay.setPosition(undefined);
            });
            markerContentTime = setTimeout(() => {
                overlay.setPosition(undefined);
                thisComponent.showPopup = true;
            }, thisComponent.contentDuration);
        });
        this.selectPointerMove.on('error', function () {
            let contentHtml = '';
            contentHtml += '<p>未知错误！</p>';
            content.innerHTML = contentHtml;
        });
    }
    // 过滤默认的日期显示格式
    formatDateTime(date: string) {
        let reg = RegExp(/1970|1969/);
        if (reg.exec(date)) {
            return '--';
        }
        return date;
    }
    ngAfterViewInit() {}
    ngOnDestroy() {
        this.initPlay();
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
            self.aMaps = res.map((item) => {
                let map = {
                    label: item.lMap.name,
                    value: item.lMap,
                };
                return map;
            });
            self.historyQuary.selectedMap = self.aMaps.find(
                (item) => item.value.code === 1
            )['value'];
            // console.log(self.aMaps);
            // console.log(self.historyQuary.selectedMap)
            res.forEach((lyr) => {
                if (lyr.lMap.type !== 0) {
                    self.layerTreeData[0].children.push({
                        label: lyr.lMap.name + '(' + lyr.lMap.code + ')',
                        data: lyr,
                        expandedIcon: 'fa fa-folder-open',
                        collapsedIcon: 'fa fa-folder',
                    });
                } else {
                    // console.log(self.layerTreeData[0])
                    self.layerTreeData[0].label = lyr.lMap.name;
                    self.layerTreeData[0].data = lyr;
                    self.extent = [0, 0, lyr.lMap.width, lyr.lMap.height];
                    let po: olx.ProjectionOptions = {
                        code: 'xkcd-image',
                        units: 'pixels',
                        extent: self.extent,
                    };
                    let lyrProjection = new Projection(po);
                    self.layer.setSource(
                        new Static({
                            attributions: '',
                            url:
                                AppConsts.remoteServiceBaseUrl +
                                lyr.lMap.filePath,
                            projection: lyrProjection,
                            imageExtent: self.extent,
                        })
                    );
                    self.map.setView(
                        new View({
                            projection: lyrProjection,
                            center: getCenter(self.extent),
                            zoom: 1,
                            maxZoom: 5,                           
                            minZoom: 0.1,
                            extent: self.extent
                        })
                    );
                    this.map.setTarget(self.mapDivView.nativeElement);
                    // console.log(lyr)
                    self.currentLayer = lyr;
                }
            });
        });
        this.getTreeDataFromServer();
    }
    private getTreeDataFromServer(): void {
        let self = this;
        let items = JSON.parse(window.localStorage.getItem('markerTreeData'));
        console.log(items);
        let onlinePeopleList=[];
        this._historyDataService
        .getCurrentDayOnlinePeopleList()
        .subscribe((res) => {
             console.log(res);  
             if (Object.keys(res).length > 0) {                
                for (let [key, value] of Object.entries(res)) {
                    if (value) {
                       console.log(key);
                       onlinePeopleList.push(key);
                    }                   
                }               
                console.log(onlinePeopleList);
                if(onlinePeopleList.length>0)
                {
                    items.forEach((item) => {                   
                        if (item.isMarker) {
                            onlinePeopleList.forEach(element => {                
                                if(element==item.locationMaker.identifyID){
                                    this.markers = [
                                        ...this.markers,
                                        {
                                            label:
                                                item.displayName +
                                                '(' +
                                                item.locationMaker.identifyID +
                                                ')',
                                            value: {
                                                id: item.locationMaker.id,
                                                macaddr: item.locationMaker.identifyID,
                                                labelName: item.locationMaker.name,
                                            },
                                        },
                                    ];
                                }      
                            }); 
                        } 
                    });  
                }
                console.log( this.markers);
                items.forEach((item) => {
                    if (item.id === 0) {
                        // 收集mac地址，用于判断返回标签的合法性
                        self.aOriginalMarker.push({
                            mac: item['locationMaker']['identifyID'],
                            hisMac: item['locationMaker']['historyMacInfo'],
                            parentId: item['parentId']
                        });
                    }
                    let flagOnline=false;
                    if (item.isMarker) {
                        onlinePeopleList.forEach(element => {
                            if(item.locationMaker.identifyID==element){
                                flagOnline=true;
                            }
                        });  
                        if(!flagOnline){
                            this.markers = [
                                ...this.markers,
                                {
                                    label:
                                        item.displayName +
                                        '(' +
                                        item.locationMaker.identifyID +
                                        ')',
                                    value: {
                                        id: item.locationMaker.id,
                                        macaddr: item.locationMaker.identifyID,
                                        labelName: item.locationMaker.name,
                                    },
                                },
                            ];
                        }          
                        
                    } else {
                        self.parentsOriginal.push(item);
                    }
                }); 
               
                console.log( this.markers);
                if (this.currentMac) {
                    this.historyQuary.selectedMarker = this.findSelectMarker(this.currentMac);
                    // this.historyQuary.selectedMarker = this.markers.find(
                    //     (item) => item.value.macaddr === this.currentMac
                    // )["value"];
                } else {
                    this.historyQuary.selectedMarker = this.markers[0].value;
                }       
                this.datePickerChange(new Date());
                this.markerTreeData = this._arrayToTreeConverterService.createTree(
                    items,
                    'parentId',
                    'id',
                    null,
                    'children',
                    [
                        {
                            target: 'label',
                            targetFunction(item) {
                                if (item.isMarker) {
                                    return (
                                        item.displayName +
                                        '(' +
                                        item.locationMaker.identifyID +
                                        ')'
                                    );
                                } else {
                                    return item.displayName;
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
                                    return 'fa fa-folder m--font-warning';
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
            }    
        });
       
        
    }

    findSelectMarker(mac: string) {
        return this.markers.find(
            (item) => item.value.macaddr === mac
        )['value'];
    }

    mapSelectById(mapcode: string): void {
        if (mapcode === '0') {
            let lyr = this.layerTreeData[0];
            this.mapNodeSelect({ node: lyr });
        } else {
            let lyr = this.getMapByCode(Number(mapcode) + 1);
            this.mapNodeSelect({ node: lyr });
        }
    }
    /**
     *
     * @param message socket接受数据包
     */
    dealMarkerLocation(message: any) {
        let thisComponent = this;
        // console.log(message)
        if (!message || !message.macAddr) {
            return;
        }
        let isExit = thisComponent.judgMarkerExitOriginal(message.macAddr.substring(3));
        // let marker = thisComponent.findMarkerParent(isExit);
        // console.log(marker)
        if (isExit) {
            let macAddr = isExit.mac;
            let geo =
                typeof message.location === 'string'
                    ? JSON.parse(message.location)
                    : message.location;
            let x = parseFloat(geo.x) || 0,
                y = parseFloat(geo.y) || 0;
            let markerTreeNode = thisComponent._olmapService.findTreeNodeRecursive(
                thisComponent.markerTreeData[0],
                isExit.mac,
                PTreeFindIdType.MacID
            );
            // console.log(markerTreeNode)
            if (thisComponent.currentLayer) {
                let currentMapCode = parseInt(geo.mapcode) + 1;
                if (
                    thisComponent.currentLayer.lMap.type === 0 &&
                    parseInt(geo.mapcode) !== 0
                ) {
                    let datalayer = thisComponent.layerTreeData[0].children.find(
                        (p) => p.data.lMap.code === currentMapCode
                    );
                    if (!datalayer || datalayer === null) {
                        let currentFeat = thisComponent.vectorSource.getFeatureById(
                            macAddr
                        );
                        if (currentFeat != null) {
                            thisComponent.vectorSource.removeFeature(
                                currentFeat
                            );
                            currentFeat.setProperties({
                                mapcode: currentMapCode,
                                markname: markerTreeNode.data.locationMaker.name,
                                originCoordinate: [geo.x, geo.y],
                                icon: thisComponent.markerImageUrl,
                            });
                        }
                        return;
                    }
                } else if (
                    thisComponent.currentLayer.lMap.code !== currentMapCode
                ) {
                    let currentFeat = thisComponent.vectorSource.getFeatureById(
                        macAddr
                    );
                    currentFeat.setProperties({
                        mapcode: currentMapCode,
                        markname: markerTreeNode.data.locationMaker.name,
                        originCoordinate: [geo.x, geo.y],
                    });
                    return;
                }
                y = thisComponent.currentLayer.lMap.height - y;
                let currentFeat = thisComponent.vectorSource.getFeatureById(
                    macAddr
                );
                // console.log(currentFeat)
                if (currentFeat) {
                    currentFeat.setGeometry(new Point([x, y]));
                    currentFeat.setProperties({
                        mapcode: currentMapCode,
                        markname: markerTreeNode.data.locationMaker.name,
                        originCoordinate: [geo.x, geo.y],
                        icon: thisComponent.markerImageUrl
                    });
                } else {
                    // console.log([x, y])
                    const mark = new Feature({
                        geometry: new Point([x, y]),
                    });
                    let markerIconUrl = thisComponent.markerImageUrl;
                        mark.setStyle((feature) => {
                        if (thisComponent.selectedVlabelShows[1]) {
                            return thisComponent.styleFunction(
                                feature,
                                markerIconUrl
                            );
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
                    });
                    mark.setId(macAddr);
                    thisComponent.features.push(mark);
                    thisComponent.vectorSource.addFeature(mark);
                }
            }
        }
    }
	// 判断返回的坐标点是否合法【已录入】
	judgMarkerExitOriginal(macAddr: string) {
        let markNode = this.aOriginalMarker.find((item) => item.mac === macAddr);
        if (markNode) {
            return markNode;
        } else {
            let isHis: any;
            for (let i = 0; i < this.aOriginalMarker.length; i++) {
                let item = this.aOriginalMarker[i];
                if (item['hisMac'] && item['hisMac'].includes(macAddr)) {
                    // item['macAddr'] =
                    isHis = item;
                    break;
                }
            }
            return isHis;
        }
	}
	findMarkerParent(isExit: boolean) {
		let markerParent: Object;
		if (isExit) {
			for (let i = 0; i < this.parentsOriginal.length; i++) {
				let parent = this.parentsOriginal[i];
				if (parent['id'] === isExit['parentId']) {
					markerParent = parent;
					break;
				}
			}
		}
		return markerParent;
	}
    // 将分图坐标投影成总图
    coordConversion(datalayer: any, coord: any) {
        let mapAxis: IMapAxis = {
            leftTopX: datalayer.data.lMap.relatedLeftTopX,
            leftTopY: datalayer.data.lMap.relatedLeftTopY,
            rightBottomX: datalayer.data.lMap.relatedpRigthBottomX,
            rightBottomY: datalayer.data.lMap.relatedpRigthBottomY,
        };
        return this._calcService.GetMasterPoint(
            mapAxis,
            coord,
            datalayer.data.lMap.splitType,
            datalayer.data.lMap.width,
            datalayer.data.lMap.height
        );
    }
    mapNodeSelect(event: any, extent?: Extent) {
        if (event.node) {
            let lyr = event.node.data;
            // let layerid = 0;
            if ( !lyr ) { return; }
            if (this.currentLayer) {
                // layerid = this.currentLayer.lMap.id;
                if (lyr.lMap.id === this.currentLayer.lMap.id) {
                    return;
                }
            }

            let lyrExtent: ol.Extent = [0, 0, lyr.lMap.width, lyr.lMap.height];
            this.extent = extent || lyrExtent;
            // let viewExtent = extent || lyrExtent;
            let po: olx.ProjectionOptions = {
                code: 'xkcd-image',
                units: 'pixels',
                extent: this.extent,
            };
            let lyrProjection = new Projection(po);
            // this.mapIsLoading = true;

            this.layer.setSource(
                new Static({
                    attributions: '',
                    url: AppConsts.remoteServiceBaseUrl + lyr.lMap.filePath,
                    projection: lyrProjection,
                    imageExtent: this.extent,
                })
            );
            this.map.setView(
                new View({
                    projection: lyrProjection,
                    center: getCenter(this.extent),
                    zoom: 1,
                    maxZoom: 5,
                    minZoom: 0.1,
                    extent: this.extent
                })
            );
            // this.mapIsLoading = false;
            // this.features = [];
            // this.vectorSource.clear();
            this.childrenLayerSource.clear(true);
            this.currentLayer = lyr;
        }
    }
    onSelectDate(event: any) {
        this.historyQuary.selectDate = moment(event).toDate();
    }
    /**
     *默认查询当前月份此人的活动状态
     *切换年月后，获取点击年月此人的活动状态
     */
    datePickerChange(event: any) {
        // console.log(event)
        const _this = this;
        this.selectMonth = event;
        // this.datesDisabled = []
        this.getDateParams(event).then(res => {
            // console.log(res)
            res['MacAddrFilter'] = _this.historyQuary['selectedMarker'][
                'macaddr'
            ];
            let datesDisabled = _this.getDiffDate(
                new Date(res['StartTimeFilter']),
                new Date(res['EndTimeFilter'])
            );
            _this.getHistoryDataService(
                moment(res['StartTimeFilter']),
                moment(res['EndTimeFilter']),
                _this.currentTabIdx === 0 ? res['MacAddrFilter'] : '',
                datesDisabled
            );
        });
    }
    getHistoryDataService(
        start: moment.Moment,
        end: moment.Moment,
        mac: string,
        dis: any[]
    ) {
        let _this = this;
        this._historyDataService
            .getDateList(mac, start, end, '')
            .subscribe((res) => {
                // console.log(res)
                let index = 0;
                // let disableds = [];
                if (Object.keys(res).length > 0) {
                    // for (let [value] of Object.entries(res)) {
                    //     !value && disableds.push(_this.datesDisabled[index]);
                    //     index++;
                    // }
                    // _this.datesDisabled = disableds;
                    for (let [key, value] of Object.entries(res)) {
                        if (value) {
                            // console.log(index);
                            dis.splice(index, 1);
                            index--;
                        }
                        index++;
                    }
                    _this.datesDisabled = dis;
                    // console.log(_this.datesDisabled)
                }
            });
    }
    getDateParams(date: any): any {
        return new Promise((resolve, reject) => {
            let currentDate = new Date(date);
            let year: number, month: string, monthLast: number;
            if (currentDate && typeof(currentDate.getFullYear) === 'function') {
                year = currentDate.getFullYear();
                month = String(currentDate.getMonth() + 1);
                let nextMonthFirstDay: number = new Date(
                    [year, Number(month) + 1, 1].join('-')
                ).getTime();
                monthLast = new Date(
                    (nextMonthFirstDay || 31) - 1000 * 24 * 60 * 60
                ).getDate();
                month = String(month).length === 1 ? `0${month}` : month;
            }
            resolve({
                StartTimeFilter: [year, month, '01'].join('-'),
                EndTimeFilter: [year, month, monthLast].join('-'),
            });
        });
    }
    /**
     * 获取两个日期间的所有日期
     * @param start
     * @param end
     */
    getDiffDate(start: Date, end: Date): Date[] {
        let startTime = start;
        let endTime = end;
        let dateArr = [];
        // console.log(endTime, startTime)
        if (endTime && startTime && typeof(startTime.getFullYear) === 'function') {
            while (endTime.getTime() - startTime.getTime() >= 0) {
                let year = startTime.getFullYear();
                let month =
                    startTime.getMonth().toString().length === 1
                        ? parseInt(startTime.getMonth().toString(), 10) + 1
                        : startTime.getMonth() + 1;
                let day =
                    startTime.getDate().toString().length === 1
                        ? '0' + startTime.getDate()
                        : startTime.getDate();
                let date = new Date(year + '-' + month + '-' + day);
                dateArr.push(date);
                startTime.setDate(startTime.getDate() + 1);
            }
        }
        return dateArr;
    }
    onChange(event: any) {
        const { value } = event;
        if (this.currentTabIdx === 1) {
            this.mapSelectById(String(value['code'] - 1));
        }
        this.initPlay();
        this.childrenLayerSource.clear();
        this.datePickerChange(this.selectMonth);
    }
    onMonthChange(event: any) {
        const { month, year } = event;
        this.datePickerChange(`${year}-${month}-1`);
    }
    onChangeSilder(event: any) {
        //console.log("onChangeSilder");       
        this.pause();
        const { value } = event;
        //console.log(event);
        let currentIndex = parseInt(
            String((value * this.maxCoordsCount) / 100)
        );
        //console.log(this.maxCoordsCount);
        //console.log(this.currentIndex);
        // if (this.currentIndex === this.maxCoordsCount) {
        //     this.initPlay();
        //     this.pMessage.add({
        //         severity: 'success',
        //         key: 'tc',
        //         summary: '播放结束',
        //     });
        //     return;
        // }
        this.currentIndex = currentIndex;
        // this.currentPlayTime = this.formatTime(this.currentIndex);
        let lastMoment = this.allCoordinateTimes[this.currentIndex];
        this.currentPlayTime = moment(lastMoment).format(
            'HH:mm:ss'
        );
        // 绘制拖动到此的轨迹
        if (this.currentTabIdx === 0) {
            this.drawLineByCurrentIndex1(this.currentIndex);
            this.timeOutFunction(100, this.currentIndex, 0);
        }
    }
    // 拖动完毕触发
    onSlideEnd(event: any): void {
        //console.log("onSlideEnd");
        //this.routeLayerSource.clear(true);
        const { value } = event;
        this.sliderVal = value;
        // 请求数据
        let currentIndex = parseInt(
            String((this.sliderVal * this.maxCoordsCount) / 100)
        );
        if (this.currentIndex === this.maxCoordsCount) {
            this.initPlay();
            this.pMessage.add({
                severity: 'success',
                key: 'tc',
                summary: '播放结束',
            });
            return;
        }
        if (this.currentTabIdx === 1) {           
            this.vectorSource.clear();           
            let startTime = this.formatTime(currentIndex);
            this.blockRequestEndTime = moment(this.historyQuary.selectDate).set({
                hour: parseInt(startTime.split(':')[0]) + 8,
                minute: parseInt(startTime.split(':')[1]) + this.requestIntervelMinute
            });
            let startTimeMoment = moment(this.historyQuary.selectDate).set({
                hour: parseInt(startTime.split(':')[0]) + 8,
                minute: parseInt(startTime.split(':')[1])
            });
            this.getHistoryByMapCode(
                this.regionGeojsonStr,
                startTimeMoment,
                this.blockRequestEndTime,
                this.requestMapCode,
                true
            );
        }
    }
    tabSelect(idx: number): void {
        if (idx !== this.currentTabIdx) {
            this.currentTabIdx = idx;
            this.regionLayerSource.clear();
            this.childrenLayerSource.clear();
            this.vectorSource.clear(true);
            this.sliderVal = 0;
            this.routeSwitchMap('0');
            this.initPlay();
            if (idx === 0) {
                this.historyQuary.speed = 8;
                this.map.removeInteraction(this.drawEvent);
                document.querySelector('#share').remove();
            } else {
                this.historyQuary.speed = 1;
                this.setMapSearchMapServer();
                this.addInteractions();
                this.addShareControl();
            }
            this.datePickerChange(this.selectMonth);
        }
    }
    // 添加绘图交互
    addInteractions(): void {
        let self = this;
        this.drawEvent = new Draw({
            source: self.regionLayerSource,
            type: GeometryType.POLYGON,
            style: self.markStyles['line'],
        });
        this.drawEvent.on('drawstart', (evt) => {
            self.regionLayerSource.clear();
        });
        this.map.addInteraction(self.drawEvent);
    }
    addShareControl(): void {
        let viewport = this.map.getViewport();
        let share = document.createElement('div');
        share.id = 'share';
        share.innerText = '操作需知';
        share.style.position = 'absolute';
        share.style.top = '10px';
        share.style.right = '20px';
        share.style.border = '1px';
        share.style.borderColor = '#333';
        share.style.backgroundColor = '#339999';
        share.style.color = '#fff';
        share.style.boxShadow = '0px 0px 2px #666';
        share.style.cursor = 'pointer';
        share.style.padding = '4px 8px 4px 8px';
        share.style.borderRadius = '3px';
        viewport.append(share);
    }
    onHideMapDialog(): void {
        if (this.map['interactions']['array_'].length === 10) {
            this.addInteractions();
        }
        this.pMessage.clear('custom');
    }
    onConfirm() {
        this.onHideMapDialog();
    }
    // 将秒转化为时分
    PadZero(str: any) {
        return new RegExp(/^\d$/g).test(str) ? `0${str}` : str;
    }
    formatTime(_seconds: number) {
        let hours: number, mins: number, seconds: number;
        let result = '';
        mins = Math.floor(_seconds % 3600 / 60);
        hours = Math.floor(_seconds / 3600);
        seconds = Math.floor(_seconds % 60);
        result = `${this.PadZero(hours)}:${this.PadZero(mins)}:${this.PadZero(seconds)}`;
        return result;
    }
}
