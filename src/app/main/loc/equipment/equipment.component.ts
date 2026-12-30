import {
    Component,
    ChangeDetectorRef,
    Injector,
    OnInit,
    ViewEncapsulation,
    ViewChild,
    AfterViewInit,
    OnDestroy,
} from '@angular/core';
import {
    AlarmType,
    AlarmHistoryDto,
    UpdateAlarmContentDto,
} from '@shared/service-proxies/service-proxies';
import { ServicesLightService, ServicesControlService, ServicesTimeControlService, ServicesAlarmControlService, ServicesEnergyService,ServicesSeasonSettingService } from '@shared/service-light/service-light';
import { AppComponentBase } from '@shared/common/app-component-base';
import { appModuleAnimation } from '@shared/animations/routerTransition';
import { Table } from 'primeng/components/table/table';
import { Paginator } from 'primeng/components/paginator/paginator';
import { LazyLoadEvent } from 'primeng/components/common/lazyloadevent';
import { FileDownloadService } from '@shared/utils/file-download.service';
import * as moment from 'moment';
import { ActivatedRoute } from '@angular/router';
import { SetSwitchComponent } from '../light-equipment/set-switch/set-switch.component';
import { LightTaskComponent } from './light-task/light-task.component';
import { SeasonSettingComponent } from './season-setting/season-setting.component';
import { AlarmEditComponent } from './alarm-edit/alarm-edit.component';
import {BsDatepickerConfig } from 'ngx-bootstrap/datepicker';
import { SetTimeComponent } from './set-time/set-time.component';
import { lightAlarmType } from '@app/shared/dict/alarm';
import * as echarts  from 'echarts';
import {SelectItem} from '@node_modules/primeng/api';
// import {SelectItem} from '@node_modules/_primeng@7.1.3@primeng/api';
import { AppConsts } from '@shared/AppConsts';
import { PrimengTableHelper } from 'shared/helpers/PrimengTableHelper';
import {  
   chenChart2,
   chenChart3,
   chenChart4
} from '@app/shared/common/chart/charts';
import { isNgTemplate } from '@angular/compiler';
@Component({
    selector: 'app-equipment',
    templateUrl: './equipment.component.html',
    styleUrls: ['./equipment.component.less'],
    encapsulation: ViewEncapsulation.None,
    animations: [appModuleAnimation()],
})
export class EquipmentComponent
    extends AppComponentBase
    implements OnInit, AfterViewInit, OnDestroy {
    @ViewChild('dataTable', { static: true }) dataTable: Table;
    @ViewChild('paginator', { static: true }) paginator: Paginator;
    @ViewChild('setSwitchModel', { static: true }) setSwitchModel: SetSwitchComponent;
    @ViewChild('lightTaskModel', { static: false }) lightTaskModel: LightTaskComponent;
    @ViewChild('seasonSettingModel', { static: false }) seasonSettingModel: SeasonSettingComponent;
    @ViewChild('alarmEditModel', { static: false }) alarmEditModel: AlarmEditComponent;
    @ViewChild('setTimeControlModel', { static: false }) setTimeControlModel: SetTimeComponent;
    currentTabIdx = 4;
    advancedFiltersAreShown = false;
    filterText = '';
    recordsHis: any[] = [];
    recordsHisTotal = 0;
    alarmTypeFilter = -1;
    maxBeginTimeFilter: moment.Moment;
    minBeginTimeFilter: moment.Moment;
    lMapNameFilter = '';
    alarmType = AlarmType;
    minGenerateTimeFilter: any = moment().add(-1, 'days').set({
        hour: 8,
        minute: 0,
    });
    maxGenerateTimeFilter: any = moment().add(0, 'days').set({
        hour: 8,
        minute: 0,
    });
    skipCount = 0; // 页码，默认从0开始
    maxResultCount = 20; // 每页最多显示条数
    lightMaxResultCount = 20; // 灯具监控界面每页最多显示条数
    predefinedRecordsCountPerPage = [20, 25, 50, 100, 250, 500];
    primengTableHelperEquipment = new PrimengTableHelper();
    isLoading = true;
    isSearchList = false;
    editParams: UpdateAlarmContentDto = new UpdateAlarmContentDto();
    loadTimer: any; // 加载数据定时器
    MAX_LOAD_TIME: number = 60 * 1000; // 定时刷新间隔
    showBrounds: Boolean;
    light: Object;
    maxDate: Date = new Date();
    public bsRangeConfig: Partial<BsDatepickerConfig> = new BsDatepickerConfig();
    bsInlineRangeValue: Date[];
    lightName: string;
    aAlarmType: any[] = lightAlarmType;
    aContronl: SelectItem[] = [];
    pageInfo: SelectItem[] = [];
    aEquipment: SelectItem[] = [];
    aLMap: SelectItem[] = [];
    // 控台选择过滤条件
    controlIDFilter = -1;
    LMapFilter=-1;
    lightMac = '';
    IsOpenControlAuthority=false;//是否拥有控制权限
    IsOpenSeasonSetting=false;//是否显示季节设置功能
    uploadLink: string = AppConsts.lightServiceBaseUrl + '/File/DownLoadLightReportExcel';
    PermissionView=false;//只查看权限
    AllLightState=2;
    // 全选标签
    markerCondition = {
        checkedAccountAll: false,
        checked: []
    };
    //报表弹窗
    displayModelChen = false; 
    //报表柱状图
    public chenChartData2 = chenChart2;
    public lchenChartData2: any;

    public chenChartData3 = chenChart3;
    public lchenChartData3: any;

    public chenChartData4 = chenChart4;
    public lchenChartData4: any;
    constructor(
        injector: Injector,
        private _fileDownloadService: FileDownloadService,
        private activatedRoute: ActivatedRoute,
        private cd: ChangeDetectorRef,
        private _servicesLight: ServicesLightService,
        private _controlService: ServicesControlService,
        private _timeControlService: ServicesTimeControlService,
        private _alarmControlService: ServicesAlarmControlService,
        private _energyService: ServicesEnergyService,
        private _servicesSeasonSettingService:ServicesSeasonSettingService
    ) {
        super(injector);
        this.bsRangeConfig['isAnimated'] = true;
        this.bsRangeConfig['useUtc'] = true;
        this.bsRangeConfig['ranges'] = [{
            value: [new Date(new Date().setDate(new Date().getDate() - 1)), new Date(new Date().setDate(new Date().getDate() - 1))],
            label: '昨天'
        }, {
            value: [new Date(new Date().setDate(new Date().getDate() - 7)), new Date(new Date().setDate(new Date().getDate() - 1))],
            label: '近一周'
        }, {
            value: [new Date(new Date().setDate(new Date().getDate() - 30)), new Date(new Date().setDate(new Date().getDate() - 1))],
            label: '近一月'
        }];
    }

    ngOnInit() {
        console.log("PermissionView:"+AppConsts.PermissionView);
        if(AppConsts.PermissionView==undefined)
        {
            AppConsts.PermissionView=false;
        }
        if(AppConsts.PermissionView==true)
        {
            this.PermissionView=true;          
        } 
        else
        {
            this.PermissionView=false;           
        }
        // console.log("IsOpenControlAuthority:"+AppConsts.IsOpenControlAuthority);
        // if(AppConsts.IsOpenControlAuthority==undefined)
        // {
        //     AppConsts.IsOpenControlAuthority==false;
        // }
        // if(AppConsts.IsOpenControlAuthority==true)
        // {
        //     this.IsOpenControlAuthority=true;          
        // } 
        // else
        // {
        //     this.IsOpenControlAuthority=false;           
        // }

        console.log("IsOpenSeasonSetting:"+AppConsts.IsOpenSeasonSetting);
        if(AppConsts.IsOpenSeasonSetting==undefined)
        {
            AppConsts.IsOpenSeasonSetting==false;
        }
        if(AppConsts.IsOpenSeasonSetting==true)
        {
            this.IsOpenSeasonSetting=true;          
        } 
        else
        {
            this.IsOpenSeasonSetting=false;           
        }
        const _this = this;
        this.bsInlineRangeValue = [
            new Date(this.minGenerateTimeFilter),
            new Date(this.maxGenerateTimeFilter),
        ];
        this.showBrounds = abp.setting.get('AppConfig:CrossIsOpen') === 'true';
        this.getControlTable();
        this.activatedRoute.queryParams.subscribe((queryParam) => {
            if ('type' in queryParam) {               
                _this.currentTabIdx = 3;
                _this.alarmTypeFilter = queryParam['type'];
                _this.getAlarmAll();
            }
        });
        // let pages=[20,50,100,200];
        // let result = [].concat(pages);
        // // @ts-ignore
        // if (result) {
        //     result.forEach((item) => {
        //         _this.pageInfo = [
        //             ..._this.pageInfo,
        //             {
        //                 label:
        //                     item,
        //                 value: {
        //                     id: item                           
        //                 },
        //             },
        //         ];
        //     });
        // }
    }

    ngAfterViewInit(): void {       
        let _this = this;
        _this.loadTimer = setInterval(function () {
            _this.reloadPage();
        }, _this.MAX_LOAD_TIME);
    }

    ngOnDestroy() {
        clearInterval(this.loadTimer);
        this.currentTabIdx = 4;
        // this._locAlarmSignalrService.disconnect();
    }

    tabSelect(index: number) {
        this.currentTabIdx = index;
        this.skipCount = 0;
        this.recordsHisTotal = 0;
        this.recordsHis = [];
        this.initSearchParams();
        this.reloadPage();
    }
    
    // 照明设备查询
    getLightSystemHistories(event?: LazyLoadEvent) {
        // this.maxResultCount = this.getTableViewMaxCount();
        console.log(this.primengTableHelperEquipment.defaultRecordsCountPerPage);
        if(this.lightMaxResultCount<20)
        {
            this.lightMaxResultCount=20;           
        }            
        this.spinner.show();
        let _this = this;
        _this._servicesLight.getAllLight(
            _this.AllLightState,
            _this.skipCount,
            _this.lightMac,
            _this.lightMaxResultCount,
            _this.controlIDFilter,
            _this.LMapFilter
        ).subscribe(res => {
             console.log(res);
            // @ts-ignore
            const { totalCount, items } = res;
            _this.recordsHisTotal = totalCount;
            _this.recordsHis = items;
            _this.isSearchList = false;
             //存取全局灯数据列表 陈
             this.primengTableHelper.totalRecordsCount = totalCount;
             this.primengTableHelper.records = items;
            _this.spinner.hide();
        });
    }
    //报表初始化
    onChartInit(event: any, type: number) {    
        if(type==1){
            this.lchenChartData3=event;
        } else if(type==2){
            this.lchenChartData2=event;
        } else if(type==3){
            this.lchenChartData4=event;
        }    
        
    }
    /**
     * TODO 根据日期、灯具mac、地图编号获取亮灯时长、耗电量
     */
     getAllLightEnergy() {
        const _this = this;
        this._energyService.getAllLightEnergy(
            this.minGenerateTimeFilter,
            this.maxGenerateTimeFilter,
            this.lightMac,
            _this.LMapFilter,
            '',            
            _this.skipCount,
            _this.maxResultCount
        ).subscribe(res => {           
            _this.lchenChartData3.setOption({
                backgroundColor:'rgba(0, 21, 64, 1)',
                grid: {
                    left: '5%',
                    right: '5%',
                    top:'20%',
                    bottom: '15%',
                    containLabel: true
                },
                tooltip : {
                    show: true,
                    trigger: 'item',
                    position:'top',
                    formatter:function(params){                        
                        let str=params.name+'<br/>'
                        if(params.seriesName=='亮灯时长'){
                            str+=params.marker+params.seriesName+': '+parseFloat(params.data).toFixed(2)+'(min)';
                        }else if(params.seriesName=='耗电量'){
                            str+=params.marker+params.seriesName+': '+parseFloat(params.data).toFixed(2)+'(kw/h)';
                        }
                        return str;
                    }                
                },
                legend: {
                    show:true,
                    x:'center',
                    y:'35',
                    icon: 'stack',
                    itemWidth:10,
                    itemHeight:10,
                    textStyle:{
                        color:'#1bb4f6'
                    },
                    data:['亮灯时长','耗电量']
                },
                xAxis : [
                    {
                        type : 'category',
                        boundaryGap : false,
                        axisLabel:{
                            color: '#30eee9'
                        },
                        axisLine:{
                            show:true,
                            lineStyle:{
                                color:'#397cbc'
                            }
                        },
                        axisTick:{
                            show:false,
                        },  
                        splitLine:{
                            show:true,
                            lineStyle:{
                                color:'#195384'
                            }
                        },
                        data : res['label']
                    }
                ],
                yAxis : [
                    {
                        type : 'value',
                        name : '耗电量',                                             
                        scale:true,
                        axisLabel : {
                            formatter: '{value}(kw/h)',
                            textStyle:{
                                color:'#2ad1d2'
                            }
                        },
                        axisLine:{
                            lineStyle:{
                                color:'#27b4c2'
                            }
                        },
                        axisTick:{
                            show:false,
                        },
                        splitLine:{
                            show:true,
                            lineStyle:{
                                color:'#11366e'
                            }
                        }
                    },
                    {
                        type : 'value',
                        name : '亮灯时长',   
                        scale:true,
                        axisLabel : {
                            formatter: '{value}(min)',
                            textStyle:{
                                color:'#186afe'
                            }
                        },
                        axisLine:{
                            lineStyle:{
                                color:'#186afe'
                            }
                        },
                        axisTick:{
                            show:false,
                        },
                        splitLine:{
                            show:true,
                            lineStyle:{
                                color:'#11366e'
                            }
                        }
                    }
                ],
                series : [
                    {
                        name:'亮灯时长',
                        type:'line',
                        stack: '总量',
                        symbol:'circle',
                        symbolSize: 8,    
                        yAxisIndex: 0,                   
                        itemStyle: {
                            normal: {
                                color:'#0092f6',
                                lineStyle: {
                                    color: "#0092f6",
                                    width:1
                                },
                                areaStyle: {                                    
                                    color: new echarts.graphic.LinearGradient(0, 1, 0, 0, [{
                                        offset: 0,
                                        color: 'rgba(7,44,90,0.3)'
                                    }, {
                                        offset: 1,
                                        color: 'rgba(0,146,246,0.9)'
                                    }]),
                                }
                            }
                        },                        
                        markPoint:{
                            itemStyle:{
                                normal:{
                                    color:'red'
                                }
                            }
                        },
                        data:res['openLightLengthData']                       
                    },
                    {
                        name:'耗电量',
                        type:'line',
                        stack: '总量',
                        symbol:'circle',
                        yAxisIndex: 1,
                        symbolSize: 8,                       
                        itemStyle: {
                            normal: {
                                color:'#00d4c7',
                                lineStyle: {
                                    color: "#00d4c7",
                                    width:1
                                },
                                areaStyle: {                                    
                                    color: new echarts.graphic.LinearGradient(0, 1, 0, 0, [{
                                        offset: 0,
                                        color: 'rgba(7,44,90,0.3)'
                                    }, {
                                        offset: 1,
                                        color: 'rgba(0,212,199,0.9)'
                                    }]),
                                }
                            }
                        },
                        data:res['electricityConsumptionLengthData']                      
                    }
                ]
            });
        });      
    }
    /**
     * TODO 根据日期、灯具mac、地图编号获取总报警数量的报警统计
     */    
     getAllLightSumAlarm() {
        const _this = this;
        let chen_colorList = ['#73DDFF', '#73ACFF', '#FDD56A', '#FDB36A', '#FD866A', '#9E87FF', '#58D5FF'];
        this._energyService.getAllLightSumAlarm(
            this.minGenerateTimeFilter,
            this.maxGenerateTimeFilter,
            this.lightMac,
            _this.LMapFilter,
            '',            
            _this.skipCount,
            _this.maxResultCount
        ).subscribe(res => {                 
            _this.lchenChartData2.setOption({
                backgroundColor: 'rgba(0, 21, 64, 1)',
                title: {
                    text: '报警统计',
                    x: 'center',
                    y: 'center',        
                    textStyle: {
                        fontSize: 16,
                        color:'#000'
                    }
                },
                tooltip: {
                    trigger: 'item',
                    position:'top',
                    formatter:function(params) {                       
                        return params.marker+params.name+':'+params.value+'次'
                    }    
                },
                series: [{
                    type: 'pie',
                    center: ['50%', '50%'],
                    radius: ['0%', '50%'],
                    clockwise: true,
                    avoidLabelOverlap: true,
                    hoverOffset: 15,
                    itemStyle: {
                        normal: {
                            color: function(params) {
                                return chen_colorList[params.dataIndex]
                            }
                        }
                    },
                    label: {
                        show: true,
                        position: 'outside',
                        formatter: '{a|{b}：{d}%}\n{hr|}',
                        rich: {
                            hr: {                               
                                backgroundColor: 't',
                                borderRadius: 3,
                                width: 3,
                                height: 3,
                                padding: [3, 3, 0, -12]
                            },
                            a: {
                                padding: [-30, 15, -20, 15]
                            }
                        }
                    },
                    labelLine: {
                        normal: {
                            length: 10,
                            length2: 10,
                            lineStyle: {
                                width: 1
                            }
                        }
                    },
                    data: res,
                }]
            });
        });      
    }
    /**
     * TODO 根据日期、灯具mac、地图编号获取报警统计
     */    
     getAllLightAlarm() {
        const _this = this;
        let chen_colorList = ['#73DDFF', '#73ACFF', '#FDD56A', '#FDB36A', '#FD866A', '#9E87FF', '#58D5FF'];
        this._energyService.getAllLightAlarm(
            this.minGenerateTimeFilter,
            this.maxGenerateTimeFilter,
            this.lightMac,
            _this.LMapFilter,
            '',            
            _this.skipCount,
            _this.maxResultCount
        ).subscribe(res => {   
            console.log(res);        
            _this.lchenChartData4.setOption({
                backgroundColor: "rgba(0, 21, 64, 1)",
                tooltip: {},
                grid: {
                    top: '20%',
                    left: '5%',
                    right: '5%',
                    bottom: '15%',
                    containLabel: true,
                },
                color:['#0ec1ff','#fff'],
                legend: {        
                    data: ['报警个数' ,'报警总量'],
                    show:true,
                    x:'center',
                    y:'35',
                    icon: 'stack',                   
                    itemWidth:10,
                    itemHeight:10,
                    textStyle:{
                        color:'#1bb4f6'
                    },
                },
                xAxis: [{
                    type: 'category',
                    boundaryGap: true,
                    axisLine: { //坐标轴轴线相关设置。数学上的x轴
                        show: true,
                        lineStyle: {
                            color: '#f9f9f9'
                        },
                    },
                    axisLabel: { //坐标轴刻度标签的相关设置
                        textStyle: {
                            color: '#d1e6eb',
                            margin: 15,
                        },
                    },
                    axisTick: {
                        show: false,
                    },
                    data: res['label'],
                }],
                yAxis: [{
                    type: 'value',
                    scale:true,
                    splitNumber: 7,
                    splitLine: {
                        show: true,
                        lineStyle: {
                            color: '#0a3256'
                        }
                    },
                    axisLine: {
                        show: false,
                    },
                    axisLabel: {
                        margin: 20,
                        textStyle: {
                            color: '#d1e6eb',

                        },
                    },
                    axisTick: {
                        show: false,
                    },
                }],
                series: [{
                    name: '报警总量',
                    type: 'line',
                    // smooth: true, //是否平滑曲线显示
                    // 			symbol:'circle',  // 默认是空心圆（中间是白色的），改成实心圆
                    showAllSymbol: true,
                    symbol: 'emptyCircle',
                    symbolSize: 6,
                    lineStyle: {
                        normal: {
                            color: "#28ffb3", // 线条颜色
                        },
                        borderColor: '#f0f'
                    },
                    label: {
                        show: true,
                        position: 'top',
                        textStyle: {
                            color: '#fff',
                        }
                    },
                    itemStyle: {
                        normal: {
                            color: "#28ffb3",

                        }
                    },
                    tooltip: {
                        show: false
                    },
                    areaStyle: { //区域填充样式
                        normal: {
                            //线性渐变，前4个参数分别是x0,y0,x2,y2(范围0~1);相当于图形包围盒中的百分比。如果最后一个参数是‘true’，则该四个值是绝对像素位置。
                            color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [{
                                    offset: 0,
                                    color: 'rgba(0,154,120,1)'
                                },
                                {
                                    offset: 1,
                                    color: 'rgba(0,0,0, 0)'
                                }
                            ], false),
                            shadowColor: 'rgba(53,142,215, 0.9)', //阴影颜色
                            shadowBlur: 20 //shadowBlur设图形阴影的模糊大小。配合shadowColor,shadowOffsetX/Y, 设置图形的阴影效果。
                        }
                    },
                    data:res['alarmCount'] 
                }, {
                    name: '报警个数',
                    type: 'bar',
                    barWidth: 20,
                    tooltip: {
                        show: false
                    },
                    label: {
                        show: true,
                        position: 'top',
                        textStyle: {
                            color: '#fff',
                        }
                    },
                    itemStyle: {
                        normal: {
                            // barBorderRadius: 5,
                            // color: new echarts.graphic.LinearGradient(
                            //     0, 0, 0, 1,
                            //     [{
                            //             offset: 0,
                            //             color: '#14c8d4'
                            //         },
                            //         {
                            //             offset: 1,
                            //             color: '#43eec6'
                            //         }
                            //     ]
                            // )
                            color: function(params) {
                                var colorList = ['#0ec1ff', '#10cdff', '#12daff', '#15ebff', '#17f8ff', '#1cfffb', '#1dfff1'];
                                return colorList[0];
                            }
                        }
                    },
                    data: res['dayAlarmCount']
                }]
            });
        });      
    }

     /**
     * TODO 日、月、年报表
     */
      getAllLightEnergyDay(type: number) {
        const _this = this;
        this._energyService.getAllLightEnergyInfo(
            type
        ).subscribe(res => {           
            _this.lchenChartData3.setOption({
                backgroundColor:'rgba(0, 21, 64, 1)',
                grid: {
                    left: '5%',
                    right: '5%',
                    top:'20%',
                    bottom: '15%',
                    containLabel: true
                },
                tooltip : {
                    show: true,
                    trigger: 'item',
                    position:'top',
                    formatter:function(params){                        
                        let str=params.name+'<br/>'
                        if(params.seriesName=='亮灯时长'){
                            str+=params.marker+params.seriesName+': '+parseFloat(params.data).toFixed(2)+'(min)';
                        }else if(params.seriesName=='耗电量'){
                            str+=params.marker+params.seriesName+': '+parseFloat(params.data).toFixed(2)+'(kw/h)';
                        }
                        return str;
                    }                
                },
                legend: {
                    show:true,
                    x:'center',
                    y:'35',
                    icon: 'stack',
                    itemWidth:10,
                    itemHeight:10,
                    textStyle:{
                        color:'#1bb4f6'
                    },
                    data:['亮灯时长','耗电量']
                },
                xAxis : [
                    {
                        type : 'category',
                        boundaryGap : false,
                        axisLabel:{
                            color: '#30eee9'
                        },
                        axisLine:{
                            show:true,
                            lineStyle:{
                                color:'#397cbc'
                            }
                        },
                        axisTick:{
                            show:false,
                        },  
                        splitLine:{
                            show:true,
                            lineStyle:{
                                color:'#195384'
                            }
                        },
                        data : res['label']
                    }
                ],
                yAxis : [
                    {
                        type : 'value',
                        name : '耗电量',                                             
                        scale:true,
                        axisLabel : {
                            formatter: '{value}(kw/h)',
                            textStyle:{
                                color:'#2ad1d2'
                            }
                        },
                        axisLine:{
                            lineStyle:{
                                color:'#27b4c2'
                            }
                        },
                        axisTick:{
                            show:false,
                        },
                        splitLine:{
                            show:true,
                            lineStyle:{
                                color:'#11366e'
                            }
                        }
                    },
                    {
                        type : 'value',
                        name : '亮灯时长',   
                        scale:true,
                        axisLabel : {
                            formatter: '{value}(min)',
                            textStyle:{
                                color:'#186afe'
                            }
                        },
                        axisLine:{
                            lineStyle:{
                                color:'#186afe'
                            }
                        },
                        axisTick:{
                            show:false,
                        },
                        splitLine:{
                            show:true,
                            lineStyle:{
                                color:'#11366e'
                            }
                        }
                    }
                ],
                series : [
                    {
                        name:'亮灯时长',
                        type:'line',
                        stack: '总量',
                        symbol:'circle',
                        symbolSize: 8,    
                        yAxisIndex: 0,                   
                        itemStyle: {
                            normal: {
                                color:'#0092f6',
                                lineStyle: {
                                    color: "#0092f6",
                                    width:1
                                },
                                areaStyle: {                                    
                                    color: new echarts.graphic.LinearGradient(0, 1, 0, 0, [{
                                        offset: 0,
                                        color: 'rgba(7,44,90,0.3)'
                                    }, {
                                        offset: 1,
                                        color: 'rgba(0,146,246,0.9)'
                                    }]),
                                }
                            }
                        },                        
                        markPoint:{
                            itemStyle:{
                                normal:{
                                    color:'red'
                                }
                            }
                        },
                        data:res['openLightLengthData']                       
                    },
                    {
                        name:'耗电量',
                        type:'line',
                        stack: '总量',
                        symbol:'circle',
                        yAxisIndex: 1,
                        symbolSize: 8,                       
                        itemStyle: {
                            normal: {
                                color:'#00d4c7',
                                lineStyle: {
                                    color: "#00d4c7",
                                    width:1
                                },
                                areaStyle: {                                    
                                    color: new echarts.graphic.LinearGradient(0, 1, 0, 0, [{
                                        offset: 0,
                                        color: 'rgba(7,44,90,0.3)'
                                    }, {
                                        offset: 1,
                                        color: 'rgba(0,212,199,0.9)'
                                    }]),
                                }
                            }
                        },
                        data:res['electricityConsumptionLengthData']                      
                    }
                ]
            });
        });      
    }
    /**
     * TODO 日、月、年报表
     */    
     getAllLightSumAlarmDay(type: number) {
        const _this = this;
        let chen_colorList = ['#73DDFF', '#73ACFF', '#FDD56A', '#FDB36A', '#FD866A', '#9E87FF', '#58D5FF'];
        this._energyService.getAllLightSumAlarmInfo(
            type
        ).subscribe(res => {                 
            _this.lchenChartData2.setOption({
                backgroundColor: 'rgba(0, 21, 64, 1)',
                title: {
                    text: '报警统计',
                    x: 'center',
                    y: 'center',        
                    textStyle: {
                        fontSize: 16,
                        color:'#000'
                    }
                },
                tooltip: {
                    trigger: 'item',
                    position:'top',
                    formatter:function(params) {                       
                        return params.marker+params.name+':'+params.value+'次'
                    }    
                },
                series: [{
                    type: 'pie',
                    center: ['50%', '50%'],
                    radius: ['0%', '50%'],
                    clockwise: true,
                    avoidLabelOverlap: true,
                    hoverOffset: 15,
                    itemStyle: {
                        normal: {
                            color: function(params) {
                                return chen_colorList[params.dataIndex]
                            }
                        }
                    },
                    label: {
                        show: true,
                        position: 'outside',
                        formatter: '{a|{b}：{d}%}\n{hr|}',
                        rich: {
                            hr: {                               
                                backgroundColor: 't',
                                borderRadius: 3,
                                width: 3,
                                height: 3,
                                padding: [3, 3, 0, -12]
                            },
                            a: {
                                padding: [-30, 15, -20, 15]
                            }
                        }
                    },
                    labelLine: {
                        normal: {
                            length: 10,
                            length2: 10,
                            lineStyle: {
                                width: 1
                            }
                        }
                    },
                    data: res,
                }]
            });
        });      
    }
    /**
     * TODO 日、月、年报表
     */    
     getAllLightAlarmDay(type: number) {
        const _this = this;
        let chen_colorList = ['#73DDFF', '#73ACFF', '#FDD56A', '#FDB36A', '#FD866A', '#9E87FF', '#58D5FF'];
        this._energyService.getAllLightAlarmInfo(
            type
        ).subscribe(res => {   
            console.log(res);        
            _this.lchenChartData4.setOption({
                backgroundColor: "rgba(0, 21, 64, 1)",
                tooltip: {},
                grid: {
                    top: '20%',
                    left: '5%',
                    right: '5%',
                    bottom: '15%',
                    containLabel: true,
                },
                color:['#0ec1ff','#fff'],
                legend: {        
                    data: ['报警个数' ,'报警总量'],
                    show:true,
                    x:'center',
                    y:'35',
                    icon: 'stack',                   
                    itemWidth:10,
                    itemHeight:10,
                    textStyle:{
                        color:'#1bb4f6'
                    },
                },
                xAxis: [{
                    type: 'category',
                    boundaryGap: true,
                    axisLine: { //坐标轴轴线相关设置。数学上的x轴
                        show: true,
                        lineStyle: {
                            color: '#f9f9f9'
                        },
                    },
                    axisLabel: { //坐标轴刻度标签的相关设置
                        textStyle: {
                            color: '#d1e6eb',
                            margin: 15,
                        },
                    },
                    axisTick: {
                        show: false,
                    },
                    data: res['label'],
                }],
                yAxis: [{
                    type: 'value',
                    scale:true,
                    splitNumber: 7,
                    splitLine: {
                        show: true,
                        lineStyle: {
                            color: '#0a3256'
                        }
                    },
                    axisLine: {
                        show: false,
                    },
                    axisLabel: {
                        margin: 20,
                        textStyle: {
                            color: '#d1e6eb',

                        },
                    },
                    axisTick: {
                        show: false,
                    },
                }],
                series: [{
                    name: '报警总量',
                    type: 'line',
                    // smooth: true, //是否平滑曲线显示
                    // 			symbol:'circle',  // 默认是空心圆（中间是白色的），改成实心圆
                    showAllSymbol: true,
                    symbol: 'emptyCircle',
                    symbolSize: 6,
                    lineStyle: {
                        normal: {
                            color: "#28ffb3", // 线条颜色
                        },
                        borderColor: '#f0f'
                    },
                    label: {
                        show: true,
                        position: 'top',
                        textStyle: {
                            color: '#fff',
                        }
                    },
                    itemStyle: {
                        normal: {
                            color: "#28ffb3",

                        }
                    },
                    tooltip: {
                        show: false
                    },
                    areaStyle: { //区域填充样式
                        normal: {
                            //线性渐变，前4个参数分别是x0,y0,x2,y2(范围0~1);相当于图形包围盒中的百分比。如果最后一个参数是‘true’，则该四个值是绝对像素位置。
                            color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [{
                                    offset: 0,
                                    color: 'rgba(0,154,120,1)'
                                },
                                {
                                    offset: 1,
                                    color: 'rgba(0,0,0, 0)'
                                }
                            ], false),
                            shadowColor: 'rgba(53,142,215, 0.9)', //阴影颜色
                            shadowBlur: 20 //shadowBlur设图形阴影的模糊大小。配合shadowColor,shadowOffsetX/Y, 设置图形的阴影效果。
                        }
                    },
                    data:res['alarmCount'] 
                }, {
                    name: '报警个数',
                    type: 'bar',
                    barWidth: 20,
                    tooltip: {
                        show: false
                    },
                    label: {
                        show: true,
                        position: 'top',
                        textStyle: {
                            color: '#fff',
                        }
                    },
                    itemStyle: {
                        normal: {
                            // barBorderRadius: 5,
                            // color: new echarts.graphic.LinearGradient(
                            //     0, 0, 0, 1,
                            //     [{
                            //             offset: 0,
                            //             color: '#14c8d4'
                            //         },
                            //         {
                            //             offset: 1,
                            //             color: '#43eec6'
                            //         }
                            //     ]
                            // )
                            color: function(params) {
                                var colorList = ['#0ec1ff', '#10cdff', '#12daff', '#15ebff', '#17f8ff', '#1cfffb', '#1dfff1'];
                                return colorList[0];
                            }
                        }
                    },
                    data: res['dayAlarmCount']
                }]
            });
        });      
    }
    importRepot() {
        let url_ = AppConsts.lightServiceBaseUrl + '/File/DownLoadLightReportExcel?';
        if (this.minGenerateTimeFilter !== undefined) {
            url_ += 'MinGenerateTimeFilter=' + encodeURIComponent(this.minGenerateTimeFilter ? '' + this.minGenerateTimeFilter.toJSON() : '') + '&';
        }
        if (this.maxGenerateTimeFilter !== undefined) {
            url_ += 'MaxGenerateTimeFilter=' + encodeURIComponent(this.maxGenerateTimeFilter ? '' + this.maxGenerateTimeFilter.toJSON() : '') + '&';
        }
        if (this.lightMac !== undefined) {
            url_ += 'LightMac=' + encodeURIComponent('' + this.lightMac) + '&';
        }
        if (this.LMapFilter !== undefined) {
            url_ += 'LMapId=' + encodeURIComponent('' + this.LMapFilter) + '&';
        }        
        if (this.skipCount !== undefined) {
            url_ += 'SkipCount=' + encodeURIComponent('' + this.skipCount) + '&';
        }
        if (this.maxResultCount !== undefined) {
            url_ += 'MaxResultCount=' + encodeURIComponent('' + this.maxResultCount) + '&';
        }
        url_ = url_.replace(/[?&]$/, '');
        let downloadA = document.createElement('a');
        downloadA.setAttribute('download', '');
        downloadA.setAttribute('href', url_);
        downloadA.click();
    }
    getLightDay(){
        console.log('日');
        this.getAllLightEnergyDay(1);
        this.getAllLightSumAlarmDay(1);
        this.getAllLightAlarmDay(1);
    }
    getLightMonth(){
        console.log('月');
        this.getAllLightEnergyDay(2);
        this.getAllLightSumAlarmDay(2);
        this.getAllLightAlarmDay(2);
    }
    getLightYear(){
        console.log('年');
        this.getAllLightEnergyDay(3);
        this.getAllLightSumAlarmDay(3);
        this.getAllLightAlarmDay(3);
    }
    reloadPage(): void {
        
        //初始化页面
        this.markerCondition.checkedAccountAll=false;
        this.markerCondition.checked=[];
        this.spinner.show();
        this.maxResultCount = this.getTableViewMaxCount();
        if(this.maxResultCount<15)
        {
            this.maxResultCount=20;           
        }
        if (this.currentTabIdx === 0) {
            this.GetAllMapSelectList();
            this.getAllControls();
            this.getAllEquipment();
            this.getLightSystemHistories();
        } else if (this.currentTabIdx === 4) {
            this.getControlTable();
        }else if(this.currentTabIdx === 5){
            this.getSeasonTable();
        }else if (this.currentTabIdx === 1) {
            this.getTimeAll();
        } else if (this.currentTabIdx === 3) {
            this.getAlarmAll();
        } else if (this.currentTabIdx === 2) {
            //清除定时器
            clearInterval(this.loadTimer);

            this.getStaticAll();
            this.GetAllMapSelectList();
            this.getAllEquipment();

            this.getAllLightEnergy();
            this.getAllLightSumAlarm();
            this.getAllLightAlarm();
        }  else {
            this.recordsHis = [];
            this.recordsHisTotal = 0;
            this.spinner.hide();
        }
    }
    deleteLocAlarmsHis(alarmHistory?: AlarmHistoryDto): void {
        this.message.confirm('确认要删除吗？', (isConfirmed) => {
            if (isConfirmed) {

            }
        });
    }
    // 查询报警
    searchLocAlarm(): void {
        this.skipCount = 0;
        this.isSearchList = true;
        this.getLightSystemHistories(null);
    }

    // 报警查询分页触发
    paginate(event: any): void {
        console.log(event);
        if (this.currentTabIdx === 0)
        {
            //灯控列表
            this.lightMaxResultCount=event.rows;
            this.getLightSystemHistories(null);
        }
        const { page } = event;
        this.skipCount = page;
        this.reloadPage();
    }

    formatTime(time: string): string {
        let dateTime = moment(time);
        let current = dateTime.format('YYYY/MM/DD HH:mm:ss');
        if (current === '0001/01/01 00:00:00') {
            return '--';
        }
        return current;
    }
    // 刷新
    toReplay() {
        this.initSearchParams();
        // this.skipCount = 0;
        this.tabSelect(this.currentTabIdx);
    }
    initSearchParams() {
        this.alarmTypeFilter = -1;
        this.lightName = '';
        this.isSearchList = true;
        this.minGenerateTimeFilter = moment().add(-1, 'days').set({
            hour: 8,
            minute: 0,
        });
        this.maxGenerateTimeFilter = moment().add(0, 'days').set({
            hour: 8,
            minute: 0,
        });
        this.bsInlineRangeValue = [
            new Date(this.minGenerateTimeFilter),
            new Date(this.maxGenerateTimeFilter),
        ];
    }
    openLight(e, record, index) {
        // if (!!record.isEnabled) {
        //     return;lightStatus
        // }
        if (!record.lightStatus) {
            return;
        }
        let status = !record.lightOpenOrCloseStatus;
        let params = {
            'lightId': record.id,
            'brighting': 50,
            'type': status ? 1 : 2
        };
        let text = status ? '开启' : '关闭';
        const _this = this;
        _this.message.confirm(`确认${text}?`, (isConfirmed) => {
            if (isConfirmed) {
                _this._servicesLight.editControl(params).subscribe(res => {
                    _this.pMessage.add({ severity: 'success', key: 'tc', summary: '指令发送成功' });
                });
                _this.recordsHis[index]['lightOpenOrCloseStatus'] = status;
                // setTimeout(() => {
                //     _this.reloadPage();
                // }, 2000);
            }
        });
    }
    // 根据id查询组织名称
    getDepartmentLabel(pid: number) {
        if (pid === -1) {
            return '--';
        } else {
            let department = this.getDepartment(pid);
            return department ? department['displayName'] : '--';
        }
    }
    getMapLabel(mapId: number) {
        if (mapId === -1) {
            return '--';
        } else {
            let map = this.getMap(mapId);
            return map ? map['name'] : '--';
        }
    }
    getMarkerLabel(mid: number) {
        mid = Number(mid);
        if (!mid || mid === -1) {
            return '--';
        } else {
            let marker = this.getMarker(mid);
            return marker ? marker['displayName'] : '--';
        }
    }
    /**
     * TODO 查询控台
     * @param event
     */
    getControlTable(event?: LazyLoadEvent) {
        this.maxResultCount = this.getTableViewMaxCount();
        if(this.maxResultCount<15)
        {
            this.maxResultCount=20;           
        }
        this.spinner.show();
        let _this = this;
        _this._controlService.getAll(
            2,
            _this.skipCount,
            _this.maxResultCount
        ).subscribe((res: any) => {
            const { totalCount, items } = res;
            _this.recordsHisTotal = totalCount;
            _this.recordsHis = items;
            _this.isSearchList = false;
            _this.spinner.hide();
        });
    }
    /**
     * TODO 查询季节设置
     * @param event
     */
     getSeasonTable(event?: LazyLoadEvent) {
        this.maxResultCount = this.getTableViewMaxCount();
        if(this.maxResultCount<15)
        {
            this.maxResultCount=20;           
        }
        this.spinner.show();
        let _this = this;
        _this._servicesSeasonSettingService.getAll(
            _this.skipCount,
            _this.maxResultCount
        ).subscribe((res: any) => {
            const { totalCount, items } = res;
            _this.recordsHisTotal = totalCount;
            _this.recordsHis = items;
            _this.isSearchList = false;
            _this.spinner.hide();
        });
    }
    onChangeSwitchType(e, record) {
        // console.log(e, record);
        let params = {
            'LightId': record.id,
            'Mode': e ? 1 : 0
        };
        this._servicesLight.editControlType(params).subscribe(() => {
            this.pMessage.add({ severity: 'success', key: 'tc', summary: '指令发送成功' });
        });
    }
    saveSwitch() {
        this.reloadPage();
    }
    // 时间同步
    toTimeSync() {       
        this.message.confirm(`确认给所选灯进行时间同步吗?`, (isConfirmed) => {
            if (isConfirmed) {
                let switchModeFlag=false;
                this.primengTableHelper.records.map((item) => {
                    console.log(item);            
                    if(item.checked===true)
                    {
                        switchModeFlag=true;
                        console.log(item);                       
                        this._servicesLight.timeControl(item.controlTableMac,item.linkNumber,item.lightAddress).subscribe(res => {
                            console.log('指令发送成功');                            
                        });               
                    } 
                }); 
                if(switchModeFlag==false)
                {
                    this.primengTableHelper.records.map((item) => {
                        console.log(item);  
                        this._servicesLight.timeControl(item.controlTableMac,item.linkNumber,item.lightAddress).subscribe(res => {
                            console.log('指令发送成功');                            
                        });  
                    }); 
                }
                this.pMessage.add({ severity: 'success', key: 'tc', summary: '指令发送成功' });
            }
        });  
    }
    dateSelectChange(event) {
        // console.log(event)
        if (event && event.length > 0) {
            let minGenerateTimeFilter: moment.Moment,
                maxGenerateTimeFilter: moment.Moment;
            [minGenerateTimeFilter, maxGenerateTimeFilter] = event;
            this.minGenerateTimeFilter = moment(minGenerateTimeFilter)
                .add(0, 'days')
                .set({
                    hour: 8,
                    minute: 0,
                });
            this.maxGenerateTimeFilter = moment(maxGenerateTimeFilter)
                .add(0, 'days')
                .set({
                    hour: 8,
                    minute: 0,
                });
        }
    }
    search() {
        this.reloadPage();
    }
    // 获取时控计划列表
    getTimeAll() {
        const _this = this;
        this.maxResultCount = this.getTableViewMaxCount();
        if(this.maxResultCount<15)
        {
            this.maxResultCount=20;           
        }
        this._timeControlService.getAll(
            _this.skipCount,
            _this.maxResultCount
        ).subscribe(res => {
            // @ts-ignore
            const { totalCount, items } = res;
            _this.recordsHisTotal = totalCount;
            _this.recordsHis = items;
            _this.isSearchList = false;
            _this.spinner.hide();
        });
    }
    //切换手动模式
    toSwitchMode1(){
        // if(this.IsOpenControlAuthority==false){
        //     this.pMessage.add({ severity: 'success', key: 'tc', summary: '暂无权限操作' });   
        //     return;
        // } 
        console.log('切换手动模式');   
        this.message.confirm(`确认切换手动模式吗?`, (isConfirmed) => {
            if (isConfirmed) {
                let switchModeFlag=false;
                this.primengTableHelper.records.map((item) => { 
                    if(item.checked===true)
                    {
                        switchModeFlag=true;
                        console.log(item);
                        let params = {
                            'LightId': item.id,
                            'Mode': 0
                        };
                        this._servicesLight.editControlType(params).subscribe(() => {
                            console.log('指令发送成功');                            
                        });
                    }            
                });  
                if(switchModeFlag==false)
                {
                    this.primengTableHelper.records.map((item) => { 
                        console.log(item);   
                        let params = {
                            'LightId': item.id,
                            'Mode': 0
                        };
                        this._servicesLight.editControlType(params).subscribe(() => {
                            console.log('指令发送成功');                            
                        });           
                    });  
                } 
                this.pMessage.add({ severity: 'success', key: 'tc', summary: '指令发送成功' });
            }
        });
        
    }
    //切换自动模式
    toSwitchMode2(){
        // if(this.IsOpenControlAuthority==false){
        //     this.pMessage.add({ severity: 'success', key: 'tc', summary: '暂无权限操作' });   
        //     return;
        // } 
        console.log('切换自动模式'); 
        this.message.confirm(`确认切换自动模式吗?`, (isConfirmed) => {
            if (isConfirmed) {
                let switchModeFlag=false;
                this.primengTableHelper.records.map((item) => { 
                    if(item.checked===true)
                    {
                        switchModeFlag=true;
                        console.log(item);
                        let params = {
                            'LightId': item.id,
                            'Mode': 1
                        };
                        this._servicesLight.editControlType(params).subscribe(() => {
                            console.log('指令发送成功');                            
                        });
                    }            
                });   
                if(switchModeFlag==false)
                {
                    this.primengTableHelper.records.map((item) => { 
                        console.log(item);   
                        let params = {
                            'LightId': item.id,
                            'Mode': 1
                        };
                        this._servicesLight.editControlType(params).subscribe(() => {
                            console.log('指令发送成功');                            
                        });           
                    });   
                }
                this.pMessage.add({ severity: 'success', key: 'tc', summary: '指令发送成功' });
            }
        });    
       
    }
    //开启所有灯
    toOpenAllLight(){  
        // if(this.IsOpenControlAuthority==false){
        //     this.pMessage.add({ severity: 'success', key: 'tc', summary: '暂无权限操作' });   
        //     return;
        // }       
        console.log('开启所有灯');
        this.message.confirm(`确认开启所选灯吗?`, (isConfirmed) => {
            if (isConfirmed) {
                let switchModeFlag=false;
                this.primengTableHelper.records.map((item) => {
                    console.log(item);            
                    if(item.checked===true)
                    {
                        switchModeFlag=true;
                        console.log(item);
                        let params = {
                            'lightId': item.id,
                            'brighting': 50,
                            'type': 1
                        };
                        this._servicesLight.editControl(params).subscribe(res => {
                            console.log('指令发送成功');                            
                        });               
                    } 
                }); 
                if(switchModeFlag==false)
                {
                    this.primengTableHelper.records.map((item) => {
                        console.log(item);   
                        let params = {
                            'lightId': item.id,
                            'brighting': 50,
                            'type': 1
                        };
                        this._servicesLight.editControl(params).subscribe(res => {
                            console.log('指令发送成功');                            
                        }); 
                    }); 
                }
                this.pMessage.add({ severity: 'success', key: 'tc', summary: '指令发送成功' });
            }
        });  
        
    }
    //关闭所有灯
    toCloseAllLight(){    
        // if(this.IsOpenControlAuthority==false){
        //     this.pMessage.add({ severity: 'success', key: 'tc', summary: '暂无权限操作' });   
        //     return;
        // }     
        console.log('关闭所有灯');
        this.message.confirm(`确认关闭所选灯吗?`, (isConfirmed) => {
            if (isConfirmed) {
                let switchModeFlag=false;
                this.primengTableHelper.records.map((item) => {
                    console.log(item);            
                    if(item.checked===true)
                    {
                        switchModeFlag=true;
                        console.log(item);
                        let params = {
                            'lightId': item.id,
                            'brighting': 50,
                            'type': 2
                        };
                        this._servicesLight.editControl(params).subscribe(res => {
                            console.log('指令发送成功');                            
                        });               
                    } 
                }); 
                if(switchModeFlag==false){
                    this.primengTableHelper.records.map((item) => {
                        console.log(item);   
                        let params = {
                            'lightId': item.id,
                            'brighting': 50,
                            'type': 2
                        };
                        this._servicesLight.editControl(params).subscribe(res => {
                            console.log('指令发送成功');                            
                        });  
                    }); 
                }
                this.pMessage.add({ severity: 'success', key: 'tc', summary: '指令发送成功' });
            }
        });
        
    }
    //设置所有灯光亮
    toSwitchLightBright(){
        
        console.log('设置所有灯光亮');

    }
    //设置所有灯时控
    toSwitchTimeControl(){
        
        console.log('设置所有灯时控');

    }
    //报表弹窗
    showDialogModel(){
        console.log('报表弹窗');
        this.displayModelChen=true;
    }
    //行选触发事件 陈
    checkedBoxChanged(event: any) {
        // console.log(event);
        // console.log(event['number']);
        //const { locationlight } = event;
        const { checkedAccountAll } = this.markerCondition;
        //console.log(checkedAccountAll);
        if (event['number']===undefined) {
            let aChecked = this.primengTableHelper.records.map((item) => {
                item.checked = checkedAccountAll;
                return item.id;
            });
            //console.log(aChecked);
            this.markerCondition.checked = checkedAccountAll ? aChecked : [];
        } else {
            let mid = event.id;
            let exit = this.markerCondition.checked.indexOf(mid);
            if (exit === -1) {
                this.markerCondition.checked.push(mid);
            } else {
                this.markerCondition.checked.splice(exit, 1);
            }
        }
        console.log(this.markerCondition.checked)
    }

    // 获取灯具报警
    getAlarmAll() {
        const _this = this;
        this.maxResultCount = this.getTableViewMaxCount();
        if(this.maxResultCount<15)
        {
            this.maxResultCount=20;           
        }
        this._alarmControlService.getHistoryAll(
            this.minGenerateTimeFilter,
            this.maxGenerateTimeFilter,
            this.alarmTypeFilter,
            '',
            _this.skipCount,
            _this.maxResultCount
        ).subscribe(res => {
            // @ts-ignore
            const { totalCount, items } = res;
            _this.recordsHisTotal = totalCount;
            _this.recordsHis = items;
            _this.isSearchList = false;
            _this.spinner.hide();
        });
    }
    // 获取统计信息
    getStaticAll() {
        const _this = this;
        this.maxResultCount = this.getTableViewMaxCount();
        if(this.maxResultCount<15)
        {
            this.maxResultCount=20;           
        }
        this._energyService.getEnyStatic(
            this.minGenerateTimeFilter,
            this.maxGenerateTimeFilter,
            this.lightMac,
            _this.LMapFilter,
            '',            
            _this.skipCount,
            _this.maxResultCount
        ).subscribe(res => {
            // console.log(res);
            // @ts-ignore
            const { totalCount, items } = res;
            _this.recordsHisTotal = totalCount;
            _this.recordsHis = items;
            _this.isSearchList = false;
            _this.spinner.hide();
        });
    }
    saveTask(event) {
        // tslint:disable-next-line:no-unused-expression
        event && this.reloadPage();
    }
    saveSeason(event) {
        // tslint:disable-next-line:no-unused-expression
        event && this.reloadPage();
    }
    saveTime(event) {
        // tslint:disable-next-line:no-unused-expression
        event && this.reloadPage();
    }
    saveAlarm(event) {
        // tslint:disable-next-line:no-unused-expression
        event && this.reloadPage();
    }
    deleteTime(id: number) {
        const _this = this;
        this.message.confirm('确定删除此计划吗？', (isConfirmed) => {
            if (isConfirmed) {
                _this._timeControlService
                    .delete(id)
                    .subscribe(() => {
                        _this.reloadPage();
                        _this.pMessage.add({
                            severity: 'success',
                            key: 'tc',
                            summary: '删除成功',
                        });
                    });
            }
        });
    }
    SetAllLightTimeControl(id: number){
        const _this = this;
        this.message.confirm('确定给所有设置过该计划的灯重新下发此计划吗？', (isConfirmed) => {
            if (isConfirmed) {
                let params = {           
                    'timeControlId': id
                };
                // console.log(params);
                this._servicesLight.setTimeControlAllLight(params).subscribe(res => {
                    console.log(res);
                    // @ts-ignore
                    if (res) {
                        _this.pMessage.add({ severity: 'success', key: 'tc', summary: '绑定成功' });
                    } else {
                        _this.pMessage.add({ severity: 'warn', key: 'tc', summary: '绑定失败' });
                    }           
                });
            }
        });
        
    }
    deleteSeasonSetting(id: number){
        const _this = this;
        this.message.confirm('确定删除此季节设定吗？', (isConfirmed) => {
            if (isConfirmed) {
                _this._servicesSeasonSettingService
                    .delete(id)
                    .subscribe(() => {
                        _this.reloadPage();
                        _this.pMessage.add({
                            severity: 'success',
                            key: 'tc',
                            summary: '删除成功',
                        });
                    });
            }
        });
    }
    formatDay(date: string) {
        if (!date) { return '--'; }
        return moment(String(date)).format('YYYY-MM-DD');
    }
    //获取地图列表下拉框数据
    GetAllMapSelectList(){
        const _this = this;
        this.aLMap=[];
        var maplist=this.getAllMap();
        maplist.forEach((item)=>{
            this.aLMap=[
                ..._this.aLMap,
                {
                    label:
                        item.name,
                    value: {
                        id: item.id,                        
                        labelName: item.name,
                    },
                },
            ];
        })
    }
    getAllControls() {
        const _this = this;
        this.aContronl = [];
        this._controlService.getAllNoType().subscribe(res => {
            // console.log(res);
            let result = [].concat(res);
            // @ts-ignore
            if (result) {
                result.forEach((item) => {
                    _this.aContronl = [
                        ..._this.aContronl,
                        {
                            label:
                                item.controlTableName + '(' + item.controlTableAddress + ')',
                            value: {
                                id: item.id,
                                controlTableAddress: item.controlTableAddress,
                                labelName: item.controlTableAddress,
                            },
                        },
                    ];
                });
            }
        });
    }

    // 筛选标签
    onSelectMarker(event: any): void {
        const { value } = event;
        // console.log(value);
        if (value) {
            this.controlIDFilter = value['id'];
        } else {
            this.controlIDFilter = -1;
        }
        this.skipCount = 0;
        // this.isSearchList = true;
        this.getLightSystemHistories(null);
    }
    // 筛选标签
    onSelectLMap(event: any): void {
        //灯具监控
        if (this.currentTabIdx === 0){
            const { value } = event;
            console.log(value);
            if (value) {
                this.LMapFilter = value['id'];
            } else {
                this.LMapFilter = -1;
            }        
            this.skipCount = 0;
            // this.isSearchList = true;
            this.getLightSystemHistories(null);
        }else if(this.currentTabIdx === 2){
            //统计分析
            const { value } = event;
            console.log(value);
            if (value) {
                this.LMapFilter = value['id'];
            } else {
                this.LMapFilter = -1;
            }        
            this.skipCount = 0;
        }
       
    }
    onSelectLight(event: any): void {
        //灯具监控
        if (this.currentTabIdx === 0){
            console.log(event);
            const { value } = event;
            if (value) {
                this.lightMac = value['lightAddress'];
            } else {
                this.lightMac = '';
            }
            this.skipCount = 0;
            this.getLightSystemHistories(null);
        }else if(this.currentTabIdx === 2){
            //统计分析
            console.log(event);
            const { value } = event;
            if (value) {
                this.lightMac = value['lightAddress'];
            } else {
                this.lightMac = '';
            }
            this.skipCount = 0;
        }
        
    }
    onPageInfo(event: any): void {
        console.log(event);
        const { value } = event;
        if (value) {
            this.lightMaxResultCount = value['id'];
        } else {
            this.lightMaxResultCount=20;
        }
        this.getLightSystemHistories(null);
    }
    toFixed(electricityConsumption: any) {
        if (electricityConsumption) {
            return electricityConsumption.toFixed(3);
        }
        return electricityConsumption;
    }
    getAllEquipment() {
        const _this = this;
        this.aEquipment = [];
        this._servicesLight.getAllByLightName('').subscribe(res => {
            // console.log(res);
            let result = [].concat(res);
            // @ts-ignore
            if (result) {
                result.forEach((item) => {
                    _this.aEquipment = [
                        ..._this.aEquipment,
                        {
                            label:
                                item.lightName + '(' + item.lightAddress + ')',
                            value: {
                                id: item.id,
                                lightAddress: item.lightAddress,
                                labelName: item.lightAddress,
                            },
                        },
                    ];
                });
            }
        });
    }
    flex(value: any) {
        if (value) {
            return value.toFixed(2);
        } else {
            return '--';
        }
    }
}

