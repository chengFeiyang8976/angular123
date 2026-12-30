import {
    Component,
    OnInit,
    ViewChild,
    Injector,
    NgZone,
    OnDestroy,
    AfterViewInit
} from "@angular/core";
import { Router } from "@angular/router";
import { Map, View } from "ol";
import ImageLayer from "ol/layer/Image";
import { Extent } from "ol/extent";
import Feature from "ol/Feature";
import { AppComponentBase } from "@shared/common/app-component-base";
import {
    LMapsServiceProxy,
    GetLMapForViewDto,
    LMapDto,
    MarkerLoctionHistoriesServiceProxy,
    ListResultDtoOfGetMarkerLoctionHistoryForViewDto,
    ReportServiceProxy
} from "@shared/service-proxies/service-proxies";
import * as moment from "moment";
import { TreeNode, SelectItem } from "primeng/api";
import * as _ from "lodash";
import { DrawMapModalComponent } from "./drawMap/draw-map-modal.component";
import { AppConsts } from '@shared/AppConsts';
import { PerOriganizationComponent } from './per-origanization/per-origanization.component';
interface HistoryData {
    mapcode: string;
    feat: Feature;
}

interface PerParams {
    selectDate: Date;
    departmentId: number;
    macAddrFilter: string;
    regionGeojsonStr: string;
    mapCodeFilter: string;
    beginTime: any;
    endTime: any;
    sorting?: string;
    skipCount: number;
    maxResultCount: number;
    selectedMarker?: any;
    selectedOri?: any;
    selectedMap?: any;
}

@Component({
    selector: "app-performmance",
    templateUrl: "./performmance.component.html",
    styleUrls: ["./performmance.component.less"],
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
        `,
    ],
})
export class PerformmanceComponent extends AppComponentBase implements OnInit, OnDestroy, AfterViewInit {
    @ViewChild("drawMapModal", { static: false })
    drawMapModal: DrawMapModalComponent;
    @ViewChild("perOriModal", {static: false})
    perOriModal: PerOriganizationComponent;
    public map: Map;
    parentsOriginal: any[] = [];
    aOriginalMarker: any[] = [];
    currentMap: LMapDto;
    featMap: HistoryData[] = [];
    markers: SelectItem[] = [];
    oriMarkers: SelectItem[] = [];
    layerTreeData: TreeNode[];
    locationLabel = "";
    extent: Extent = [0, 0, 2640, 1940];
    isLoading = true;
    showLoading = false; // 查询轨迹加载
    childrenMapFeatures: Feature[] = [];
    routeMapFeature: Feature[] = [];
    // 跳转过来的mac地址
    currentMac: string;
    maxDate: Date = new Date();
    datesDisabled = [];
    datesLoad: boolean;
	uploadLink: string = AppConsts.remoteServiceBaseUrl + '/File/DownExcelForReportHainei';
    en = {
        firstDayOfWeek: 0,
        dayNames: ["周日", "周一", "周二", "周三", "周四", "周五", "周六"],
        dayNamesShort: ["日", "一", "二", "三", "四", "五", "六"],
        dayNamesMin: ["日", "一", "二", "三", "四", "五", "六"],
        monthNames: [
            "一月",
            "二月",
            "三月",
            "四月",
            "五月",
            "六月",
            "七月",
            "八月",
            "九月",
            "十月",
            "十一月",
            "十二月",
        ],
        monthNamesShort: [
            "一月",
            "二月",
            "三月",
            "四月",
            "五月",
            "六月",
            "七月",
            "八月",
            "九月",
            "十月",
            "十一月",
            "十二月",
        ],
        today: "今天",
        clear: "Clear",
        dateFormat: "mm/dd/yy",
        weekHeader: "Wk",
    };
    currentTabIdx: number = 0;
    // 地图列表
    aMaps: any[] = [];
    recordsHis: any[] = [];
    recordsHisTotal = 0;
    isSearchList: boolean;
    displayIntervalTime: boolean;
    constructor(
        injector: Injector,
        public _router: Router,
        public _zone: NgZone,
        private _historyDataService: MarkerLoctionHistoriesServiceProxy,
        private _lMapsServiceProxy: LMapsServiceProxy,
        private _reportService: ReportServiceProxy
    ) {
        super(injector);
    }
    currentLayer: GetLMapForViewDto;
    layer: ImageLayer;
    features: Feature[] = [];
    selectFeature: any = null;
    isLoadfeat = true;
    resultLineFeatures: ListResultDtoOfGetMarkerLoctionHistoryForViewDto;
    // 总图mapcode
    parentMapCode: number = 1;
    movedRouteCoords = [];
    moveRouteCode = [];
    snapCoords = new Array({ code: "", coords: [] });
    parentMap: any;
    selectMonth: string; // 当前日期
    origanizationSelect: SelectItem[] = [];
    filterMarkers: any;
    allSelectItem: SelectItem = { label: "全部", value: -1 };
    performParams: PerParams = {
        selectDate: new Date(),
        departmentId: -1,
        macAddrFilter: "",
        regionGeojsonStr: '',
        mapCodeFilter: "1",
        beginTime: "09:00",
        endTime: "09:59",
        sorting: "",
        skipCount: 0,
        maxResultCount: 15,
    };
    skipCount = 0;
    maxResultCount = 15;
    oriBtnText: string = '全部组织';
    currentIntervalTime: any[] = [];

    initPlay() {}
    ngOnInit() {
        this.getLayers();
    }
    getReportList() {
        let beginTime =
            typeof this.performParams.beginTime === "string"
                ? this.performParams.beginTime
                : moment(this.performParams.beginTime).format("HH:mm");
        let endTime =
            typeof this.performParams.endTime === "string"
                ? this.performParams.endTime
                : moment(this.performParams.endTime).format("HH:mm");
        let queryBeginTime = moment(this.performParams.selectDate).set({
            hour: parseInt(beginTime.split(":")[0]) + 8,
            minute: parseInt(beginTime.split(":")[1]),
            second: 0,
        });
        let queryEndTime = moment(this.performParams.selectDate).set({
            hour: parseInt(endTime.split(":")[0]) + 8,
            minute: parseInt(endTime.split(":")[1]),
            second: 0,
        });
        this.getReportServiceList(queryBeginTime, queryEndTime);
    }
    // 过滤默认的日期显示格式
    formatDateTime(date: string) {
        let reg = RegExp(/1970|1969/);
        if (reg.exec(date)) {
            return "--";
        }
        return date;
    }
    getReportServiceList(beginTime: moment.Moment, endTime: moment.Moment) {
        let self = this;
        this.isLoading = true;
        this.performParams.maxResultCount = this.getTableViewMaxCount();
        this._reportService
            .getReport(
                self.performParams.departmentId,
                self.performParams.macAddrFilter,
                self.performParams.regionGeojsonStr,
                self.performParams.mapCodeFilter,
                endTime,
                beginTime,
                "",
                self.performParams.skipCount,
                self.performParams.maxResultCount
            )
            .subscribe((result) => {
                if (result.totalCount === 0) {
                    self.pMessage.add({ severity: 'warn', key: 'tc', summary: '暂无数据' });
                }
                self.recordsHisTotal = result.totalCount;
                self.primengTableHelper.totalRecordsCount = result.totalCount;
                self.primengTableHelper.records = result.items;
                self.isLoading = false;
            });
    }
    ngAfterViewInit() {}
    ngOnDestroy() {
        this.initPlay();
    }
    perpareUploadUrl() {
        let importData = moment(this.performParams.selectDate).format('YYYY-MM-DD');
        let beginTime =
            typeof this.performParams.beginTime === "string"
                ? this.performParams.beginTime + ':00'
                : moment(this.performParams.beginTime).format("HH:mm:ss");
        let endTime =
            typeof this.performParams.endTime === "string"
                ? this.performParams.endTime + ':00'
                : moment(this.performParams.endTime).format("HH:mm:ss");
        let params = {
            DepartmentId: this.performParams.departmentId,
            MacAddrFilter: this.performParams.macAddrFilter,
            RegionGeojsonStr: this.performParams.regionGeojsonStr,
            MapCodeFilter: this.performParams.mapCodeFilter,
            MaxGenerateTimeFilter: endTime,
            MinGenerateTimeFilter: beginTime,
            datestr: importData
        }
        let sParams: string='';
        for (let key in params) {
            if (key !== 'DepartmentId') {
                sParams += `&${key}=${params[key]}`;
            } else {
                sParams += `${key}=${params[key]}`;
            }
        }
        return this.uploadLink + '?' + sParams;
    }
    importExcel() {

        if (this.performParams.regionGeojsonStr === '') {
			this.pMessage.add({ severity: 'warn', key: 'tc', summary: '请选择区域' });
			return;
        }
        let url = this.perpareUploadUrl();
        let downloadA = document.createElement('a');
        downloadA.setAttribute('download', '');
        downloadA.setAttribute('href', url);
        downloadA.click();
    }
    private getLayers(): void {
        this.layerTreeData = [
            {
                label: "总图",
                data: null,
                expandedIcon: "fa fa-folder-open",
                collapsedIcon: "fa fa-folder",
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
            self.performParams.selectedMap = self.aMaps.find(
                (item) => item.value.code === 1
            )["value"];
            res.forEach((lyr) => {
                if (lyr.lMap.type !== 0) {
                    self.layerTreeData[0].children.push({
                        label: lyr.lMap.name + "(" + lyr.lMap.code + ")",
                        data: lyr,
                        expandedIcon: "fa fa-folder-open",
                        collapsedIcon: "fa fa-folder",
                    });
                } else {
                    self.currentLayer = lyr;
                    self.currentMap = lyr.lMap;
                }
            });
        });
        this.getTreeDataFromServer();
    }
    private getTreeDataFromServer(): void {
        let self = this;
        let items = JSON.parse(window.localStorage.getItem("markerTreeData"));
        items.forEach((item: any) => {
            if (item.isMarker) {
                this.oriMarkers = [
                    ...this.oriMarkers,
                    {
                        label:
                            item.displayName +
                            "(" +
                            item.locationMaker.identifyID +
                            ")",
                        value: {
                            id: item.locationMaker.id,
                            macaddr: item.locationMaker.identifyID,
                            labelName: item.locationMaker.name,
                            parentId: item.parentId,
                        },
                    },
                ];
            } else {
                self.parentsOriginal.push({
                    label: item.displayName,
                    value: {
                        id: item.id,
                        parentId: item.parentId,
                        level: item.code.split(".").length,
                    },
                });
            }
        });
        this.markers = [this.allSelectItem].concat(...this.oriMarkers);
        self.parentsOriginal.unshift(this.allSelectItem);
        this.performParams.selectedMarker = this.markers[0].value;
        this.datePickerChange(new Date());
        this.isLoading = false;
    }
    onSelectDate(event: any) {
        this.performParams.selectDate = moment(event).toDate();
    }
    /**
     *默认查询当前月份此人的活动状态
     *切换年月后，获取点击年月此人的活动状态
     */
    datePickerChange(event: any) {
        const _this = this;
        this.selectMonth = event;
        let dateParams = this.getDateParams(event);
        dateParams["MacAddrFilter"] = this.performParams["selectedMarker"][
            "macaddr"
        ];
        _this.datesDisabled = this.getDiffDate(
            new Date(dateParams["StartTimeFilter"]),
            new Date(dateParams["EndTimeFilter"])
        );
        _this.getHistoryDataService(
            moment(dateParams["StartTimeFilter"]),
            moment(dateParams["EndTimeFilter"]),
            _this.currentTabIdx === 0 ? dateParams["MacAddrFilter"] : ""
        );
    }
    getHistoryDataService(
        start: moment.Moment,
        end: moment.Moment,
        mac: string
    ) {
        let _this = this;
        this._historyDataService
            .getDateList(mac, start, end, "")
            .subscribe((res) => {
                let index = 0;
                let disableds = [];
                if (Object.keys(res).length > 0) {
                    for (let [key, value] of Object.entries(res)) {
                        if (!value) {
                            disableds.push(_this.datesDisabled[index]);
                        }
                        index++;
                    }
                    _this.datesDisabled = disableds;
                }
            });
    }
    getDateParams(date: any): Object {
        let currentDate = new Date(date);
        let year: number = currentDate.getFullYear();
        let month: string = String(currentDate.getMonth() + 1);
        let nextMonthFirstDay: number = new Date(
            [year, Number(month) + 1, 1].join("-")
        ).getTime();
        let monthLast: number = new Date(
            (nextMonthFirstDay || 31) - 1000 * 24 * 60 * 60
        ).getDate();
        month = String(month).length === 1 ? `0${month}` : month;
        return {
            StartTimeFilter: [year, month, "01"].join("-"),
            EndTimeFilter: [year, month, monthLast].join("-"),
        };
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
        while (endTime.getTime() - startTime.getTime() >= 0) {
            let year = startTime.getFullYear();
            let month =
                startTime.getMonth().toString().length === 1
                    ? parseInt(startTime.getMonth().toString(), 10) + 1
                    : startTime.getMonth() + 1;
            let day =
                startTime.getDate().toString().length === 1
                    ? "0" + startTime.getDate()
                    : startTime.getDate();
            let date = new Date(year + "-" + month + "-" + day);
            dateArr.push(date);
            startTime.setDate(startTime.getDate() + 1);
        }
        return dateArr;
    }
    onChange(event: any) {
        const { value } = event;
        // console.log(value)
        this.currentMap = value;
        this.performParams.mapCodeFilter = value['code'];
        this.performParams.regionGeojsonStr = '';
    }
    // 选择标签触发
    onChangeMarker(event: any) {
        const { value } = event;
        this.performParams.macAddrFilter = value['macaddr'];
    }
    onMonthChange(event: any) {
        const { month, year } = event;
        this.datePickerChange(`${year}-${month}-1`);
    }
    getNewLMapId(event: any) {
        this.performParams.regionGeojsonStr = event;
    }
    onChangeOri(event: any) {
        const { id, level, displayName } = event;
        this.performParams.departmentId = id;
        this.oriBtnText = displayName;
        if (level === 3) {
            this.markers = this.oriMarkers.filter(
                (item) => item["value"]["parentId"] === id
            );
        } else if (level === 1 || !level) {
            this.markers = this.oriMarkers;
        } else {
            this.markers = this.oriMarkers.filter((item) =>
                this.checkThreeLevelParent(item["value"]["parentId"], id)
            );
        }
        this.markers.unshift(this.allSelectItem);
    }
    checkThreeLevelParent(mParentId: number, gId: number) {
        let gItem = this.parentsOriginal.find(
            (item) => item["value"]["id"] === mParentId
        );
        return gItem["value"]["parentId"] === gId;
    }
    // 查询绩效
    generateRoute() {
        if (this.performParams.regionGeojsonStr === '') {
			this.pMessage.add({ severity: 'warn', key: 'tc', summary: '请选择区域' });
			return;
		}
        this.getReportList()
    }
    // 分页查询
    paginate(event: any) {
        const { page } = event;
        this.performParams.skipCount = page;
        this.getReportList()
    }
    openInterval(value: string) {
        this.currentIntervalTime = [];
        let aValue = value.split(',');
        // this.currentIntervalTime = _.groupBy(aValue, 7);
        for(var i=0,len=aValue.length;i<len;i+=7){
            this.currentIntervalTime.push(aValue.slice(i,i+7));
        }
        this.displayIntervalTime = true;
    }
}
