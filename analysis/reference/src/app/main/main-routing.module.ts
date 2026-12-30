import { NgModule } from '@angular/core';
import { RouterModule } from '@angular/router';
import { IpCamerasComponent } from './loc/ipCameras/ipCameras.component';
import { AlarmHistoriesComponent } from './loc/alarmHistories/alarmHistories.component';
import { LocInspectsComponent } from './loc/locInspects/locInspects.component';
import {JudgeCarPositionListComponent} from './loc/locJudgeCarPosition/JudgeCarPositionList.component';
import { LocAlarmsComponent } from './loc/locAlarms/locAlarms.component';
import { StatisticInfosComponent } from './loc/statisticInfos/statisticInfos.component';
import { LocationMarkersComponent } from './loc/locationMarkers/locationMarkers.component';
import { LMapsComponent } from './loc/lMaps/lMaps.component';
import { DashboardComponent } from './dashboard/dashboard.component';
import { RealtimeLocationComponent } from './realtime-location/realtime-location.component';
import { MapLocationComponent } from './map-location/map-location.component';
import { HistoryDataShowComponent } from './loc/historyDataShow/history-data-show.component';
import { customerManagerComponent } from './loc/customerManager/customerManager.component';
import { EmployeeAttendanceComponent } from './loc/employeeAttendance/employee-attendance.component';
import { ReportInfoComponent } from './loc/reportInfo/reportInfo.component';
import { PerformmanceComponent } from './loc/performmance/performmance.component';
import { LightEquipmentComponent } from './loc/light-equipment/light-equipment.component';
import { EquipmentComponent } from './loc/equipment/equipment.component';
import { WhitelightComponent } from './loc/Whitelight/Whitelight.component';
import { ParaConfigComponent } from './loc/para-config/para-config.component';
import { RangeSettingComponent } from './loc/rangeSetting/rangeSetting.component';
import { DataViewComponent } from './map-location/data-view.component';
import { MapDataViewComponent } from './map-dataview/map-dataview.component';   
import { rangeSettingLMapLookupTableModalComponent  } from './loc/rangeSetting/rangeSetting-lMap-lookup-table-modal.component';
import { DynamicMarkIsOnlineComponent } from './loc/dynamic-mark-is-online/dynamic-mark-is-online.component';
import { DeviceManageComponent } from './loc/DeviceManage/DeviceManage.component';
import { DeviceCardAndLoraComponent } from './loc/DeviceCardAndLora/DeviceCardAndLora.component';
import {Device4GControlRealDataComponent} from './loc/Device4GControlRealData/Device4GControlRealData.component';
import {Device4GControlAndFireComponent} from './loc/Device4GControlAndFire/Device4GControlAndFire.component';
import {DeviceCardRealDataComponent} from './loc/DeviceCardRealData/DeviceCardRealData.component';
import {DeviceWorkOrderComponent} from './loc/DeviceWorkOrder/DeviceWorkOrder.component';
import {deviceDataViewComponent} from './device-dataview/device-dataview.component';

@NgModule({
    imports: [
        RouterModule.forChild([
            {
                path: '',
                children: [
                    // { path: 'loc/ipCameras', component: IpCamerasComponent, data: { permission: 'Pages.IpCameras' }  },
                    // { path: 'loc/alarmHistories', component: AlarmHistoriesComponent, data: { permission: 'Pages.AlarmHistories' } },
                    // { path: 'loc/lMaps', component: LMapsComponent, data: { permission: 'Pages.LMaps', title: '地图管理' } },
                    // { path: 'loc/locationMarkers', component: LocationMarkersComponent, data: { permission: 'Pages.LocationMarkers' } },
                    // { path: 'loc/locInspects', component: LocInspectsComponent, data: { permission: 'Pages.LocInspects' } },
                    // { path: 'loc/locAlarms', component: LocAlarmsComponent, data: { permission: 'Pages.LocAlarms' } },
                    // { path: 'loc/statisticInfos', component: StatisticInfosComponent, data: { permission: 'Pages.StatisticInfos' } },
                    // { path: 'loc/history', component: HistoryDataShowComponent, data: { permission: 'Pages.LocationMarkers' } },
                    // { path: 'loc/attend', component: EmployeeAttendanceComponent, data: { permission: 'Pages.LocationMarkers' } },
                    // { path: 'dashboard', component: DashboardComponent, data: { permission: 'Pages.Tenant.Dashboard' } },
                    // { path: 'realtimelocation', component: RealtimeLocationComponent, data: { permission: 'Pages.Tenant.Dashboard' } },
                    // { path: 'mapLocation', component: MapLocationComponent, data: { permission: 'Pages.Tenant.Dashboard', keep: true } },                   
                    // { path: 'loc/performmance', component: PerformmanceComponent, data: { permission: 'Pages.LocationMarkers' } },
                    // { path: 'loc/light-equipment', component: LightEquipmentComponent, data: { permission: 'Pages.LocationMarkers'} },
                    // { path: 'loc/equipment', component: EquipmentComponent, data: { permission: 'Pages.LocationMarkers'} }

                    { path: 'loc/ipCameras', component: IpCamerasComponent, data: { permission: '' }  },
                    { path: 'loc/alarmHistories', component: AlarmHistoriesComponent, data: { permission: '' } },
                    { path: 'loc/lMaps', component: LMapsComponent, data: { permission: '', title: '地图管理' } },
                    { path: 'loc/locationMarkers', component: LocationMarkersComponent, data: { permission: '' } },
                    { path: 'loc/locInspects', component: LocInspectsComponent, data: { permission: '' } },
                    { path: 'loc/JudgeCarPosition', component: JudgeCarPositionListComponent, data: { permission: '' } },
                    { path: 'loc/locAlarms', component: LocAlarmsComponent, data: { permission: '' } },
                    { path: 'loc/statisticInfos', component: StatisticInfosComponent, data: { permission: '' } },
                    { path: 'loc/history', component: HistoryDataShowComponent, data: { permission: '' } },
                    { path: 'loc/attend', component: EmployeeAttendanceComponent, data: { permission: '' } },
                    { path: 'loc/reportInfo', component: ReportInfoComponent, data: { permission: '' } },
                    { path: 'dashboard', component: DashboardComponent, data: { permission: '' } },
                    { path: 'realtimelocation', component: RealtimeLocationComponent, data: { permission: '' } },
                    { path: 'mapLocation', component: MapLocationComponent, data: { permission: '' } },                   
                    { path: 'loc/performmance', component: PerformmanceComponent, data: { permission: '' } },
                    { path: 'loc/light-equipment', component: LightEquipmentComponent, data: { permission: ''} },
                    { path: 'loc/equipment', component: EquipmentComponent, data: { permission: ''} },
                    { path: 'loc/Whitelight', component: WhitelightComponent, data: { permission: ''} },
                    { path: 'loc/ParaConfig', component: ParaConfigComponent, data: { permission: ''} },
                    { path: 'loc/RangeSetting', component: RangeSettingComponent, data: { permission: ''} },
                    { path: 'loc/customerManager', component: customerManagerComponent, data: { permission: ''} },
                    { path: 'dataview', component: DataViewComponent, data: { permission: '', keep: true } },
                    { path: 'mapview', component: MapDataViewComponent, data: { permission: '', keep: true } },
                    { path: 'deviceview', component: deviceDataViewComponent, data: { permission: '', keep: true } },
                    { path: 'loc/DynamicMarkIsOnline', component: DynamicMarkIsOnlineComponent, data: { permission: '' } },                   
                    { path: 'loc/DeviceManage', component: DeviceManageComponent, data: { permission: '' } },   
                    { path: 'loc/DeviceCardAndLora', component: DeviceCardAndLoraComponent, data: { permission: '' } },   
                     { path: 'loc/Device4GControlRealData', component: Device4GControlRealDataComponent, data: { permission: '' } },     
                      { path: 'loc/Device4GControlAndFire', component: Device4GControlAndFireComponent, data: { permission: '' } },     
                    { path: 'loc/DeviceCardRealData', component: DeviceCardRealDataComponent, data: { permission: '' } },  
                     { path: 'loc/DeviceWorkOrder', component: DeviceWorkOrderComponent, data: { permission: '' } },                      
                ]
            }
        ])
    ],
    exports: [
        RouterModule
    ]
})
export class MainRoutingModule { }
