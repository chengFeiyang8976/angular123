import {CommonModule} from '@angular/common';
import {NgModule} from '@angular/core';
import {FormsModule} from '@angular/forms';
import {AppCommonModule} from '@app/shared/common/app-common.module';
import {IpCamerasComponent} from './loc/ipCameras/ipCameras.component';
import {CreateOrEditIpCameraModalComponent} from './loc/ipCameras/create-or-edit-ipCamera-modal.component';
import {IpCameraLMapLookupTableModalComponent} from './loc/ipCameras/ipCamera-lMap-lookup-table-modal.component';

import {AlarmHistoriesComponent} from './loc/alarmHistories/alarmHistories.component';
import {CreateOrEditAlarmHistoryModalComponent} from './loc/alarmHistories/create-or-edit-alarmHistory-modal.component';

import {LocInspectsComponent} from './loc/locInspects/locInspects.component';
import {JudgeCarPositionListComponent} from './loc/locJudgeCarPosition/JudgeCarPositionList.component';
import {JudgeCarPositionComponent} from './loc/locJudgeCarPosition/JudgeCarPosition/JudgeCarPosition.component';
import {ViewLocInspectModalComponent} from './loc/locInspects/view-locInspect-modal.component';
import {CreateOrEditLocInspectModalComponent} from './loc/locInspects/create-or-edit-locInspect-modal.component';

import {LocAlarmsComponent} from './loc/locAlarms/locAlarms.component';
import {ViewLocAlarmModalComponent} from './loc/locAlarms/view-locAlarm-modal.component';
import {CreateOrEditLocAlarmModalComponent} from './loc/locAlarms/create-or-edit-locAlarm-modal.component';
import {CreateOrEditrangeSettingModalComponent} from './loc/rangeSetting/create-or-edit-rangeSetting-modal.component';
import {CreateOrEditrangeSettingOptimizationModalComponent} from './loc/rangeSetting/create-or-edit-rangeSettingOptimization-modal.component';
import {LocAlarmLMapLookupTableModalComponent} from './loc/locAlarms/locAlarm-lMap-lookup-table-modal.component';
import {ContextMenuModule} from 'primeng/contextmenu';

import {StatisticInfosComponent} from './loc/statisticInfos/statisticInfos.component';
import {ViewStatisticInfoModalComponent} from './loc/statisticInfos/view-statisticInfo-modal.component';
import {CreateOrEditStatisticInfoModalComponent} from './loc/statisticInfos/create-or-edit-statisticInfo-modal.component';
import {StatisticInfoLMapLookupTableModalComponent} from './loc/statisticInfos/statisticInfo-lMap-lookup-table-modal.component';

import {LocationMarkersComponent} from './loc/locationMarkers/locationMarkers.component';
import {ViewLocationMarkerModalComponent} from './loc/locationMarkers/view-locationMarker-modal.component';
import {CreateOrEditLocationMarkerModalComponent} from './loc/locationMarkers/create-or-edit-locationMarker-modal.component';
import {LocationMarkerOrganizationUnitLookupTableModalComponent} from './loc/locationMarkers/locationMarker-organizationUnit-lookup-table-modal.component';
import {DeviceCardAndLoraOrganizationUnitLookupTableModalComponent} from './loc/DeviceCardAndLora/DeviceCardAndLora-organizationUnit-lookup-table-modal.component';
import {lightPositionComponent} from './loc/equipment/light-Position/light-Position.component';

import { DeviceManageComponent } from './loc/DeviceManage/DeviceManage.component';
import {DeviceCardAndLoraComponent} from './loc/DeviceCardAndLora/DeviceCardAndLora.component';
import {Device4GControlRealDataComponent} from './loc/Device4GControlRealData/Device4GControlRealData.component';
import {Device4GControlAndFireComponent} from './loc/Device4GControlAndFire/Device4GControlAndFire.component';
import { DeviceCardRealDataComponent} from './loc/DeviceCardRealData/DeviceCardRealData.component';
import { DeviceWorkOrderComponent } from './loc/DeviceWorkOrder/DeviceWorkOrder.component';
import {deviceDataViewComponent} from './device-dataview/device-dataview.component';

import {LMapsComponent} from './loc/lMaps/lMaps.component';
import {ViewLMapModalComponent} from './loc/lMaps/view-lMap-modal.component';
import {CreateOrEditLMapModalComponent} from './loc/lMaps/create-or-edit-lMap-modal.component';
import {CreateOrEditVideoModalComponent} from './loc/lMaps/create-or-edit-video-modal.component';
import {LMapOrganizationUnitLookupTableModalComponent} from './loc/lMaps/lMap-organizationUnit-lookup-table-modal.component';
import {FileUploadModule as PrimeNgFileUploadModule} from 'primeng/primeng';
import {VideoLMapLookupTableModalComponent} from './loc/lMaps/video-lMap-lookup-table-modal.component';

import {AutoCompleteModule} from 'primeng/primeng';
import {PaginatorModule} from 'primeng/primeng';
import {EditorModule} from 'primeng/primeng';
import {InputMaskModule} from 'primeng/primeng';
import {FileUploadModule} from 'primeng/primeng';
import {TableModule} from 'primeng/table';
import {DropdownModule} from 'primeng/dropdown';
import {UtilsModule} from '@shared/utils/utils.module';
import {CountoModule} from 'angular2-counto';
import { ModalModule } from 'ngx-bootstrap/modal';
import { PopoverModule } from 'ngx-bootstrap/popover';
import { TabsModule } from 'ngx-bootstrap/tabs';
import { TooltipModule } from 'ngx-bootstrap/tooltip';
import { BsDropdownModule } from 'ngx-bootstrap/dropdown';
import { TimepickerModule } from 'ngx-bootstrap/timepicker'
import {DashboardComponent} from './dashboard/dashboard.component';
import {MainRoutingModule} from './main-routing.module';
import {CheckboxModule} from 'primeng/checkbox';
import {InputTextModule} from 'primeng/inputtext';
import {SliderModule} from 'primeng/slider';
import {TreeModule} from 'primeng/tree';
import {ToastModule} from 'primeng/toast';
import {DialogModule} from 'primeng/dialog';
import {InputSwitchModule} from 'primeng/inputswitch';
import {RadioButtonModule} from 'primeng/radiobutton';
import {SplitButtonModule} from 'primeng/splitbutton';

import {CalendarModule} from 'primeng/calendar';
import {MessagesModule} from 'primeng/messages';
import { NgxSpinnerModule } from 'ngx-spinner';


import {AlertModule} from 'ngx-bootstrap/alert';
import {
    BsDatepickerModule,
    BsDatepickerConfig,
    BsDaterangepickerConfig,
    BsLocaleService
} from 'ngx-bootstrap/datepicker';
import {NgxBootstrapDatePickerConfigService} from 'assets/ngx-bootstrap/ngx-bootstrap-datepicker-config.service';
import {AngularOpenlayersModule} from 'ngx-openlayers';
import {RealtimeLocationComponent} from './realtime-location/realtime-location.component';
import {MapLocationComponent} from './map-location/map-location.component';
import {MapSignalrService} from './map-location/maplocation.services';
import { MapViewSignalrService } from './map-dataview/maplocation.services';
import {deviceViewSignalrService} from './device-dataview/maplocation.services';
import {locAlarmSignalrService} from './loc/locAlarms/locAlarms.services';
import {CalculateService} from '@app/shared/common/calculate.service';
import {OlmapService} from '@app/shared/common/olmap.service';
import {HistoryDataShowComponent} from './loc/historyDataShow/history-data-show.component';
import {EmployeeAttendanceComponent} from './loc/employeeAttendance/employee-attendance.component';
import { customerManagerComponent } from './loc/customerManager/customerManager.component';

NgxBootstrapDatePickerConfigService.registerNgxBootstrapDatePickerLocales();
import {PerfectScrollbarModule, PERFECT_SCROLLBAR_CONFIG, PerfectScrollbarConfigInterface} from 'ngx-perfect-scrollbar';
import { NgxEchartsModule } from 'ngx-echarts';
import { SetSoundLightComponent } from './loc/locAlarms/set-sound-light/set-sound-light/set-sound-light.component';
import { PerformmanceComponent } from './loc/performmance/performmance.component';
import { DrawMapModalComponent } from './loc/performmance/drawMap/draw-map-modal.component';
import { PerOriganizationComponent } from './loc/performmance/per-origanization/per-origanization.component';
import { InspectsPointComponent } from './loc/locInspects/inspects-point/inspects-point.component';
import { InspectsRouteComponent } from './loc/locInspects/inspects-route/inspects-route.component';
import { ServiceModelComponent } from './loc/locInspects/service-model/service-model.component';
import { ElecModelComponent } from './map-location/elec-model/elec-model.component';
import {ElecModelInfoComponent } from './map-dataview/elec-model/elec-model-info.component';
import { LightEquipmentComponent } from './loc/light-equipment/light-equipment.component';
import { WhitelightComponent } from './loc/Whitelight/Whitelight.component';
import { RangeSettingComponent } from './loc/rangeSetting/rangeSetting.component';
import {DataViewComponent} from './map-location/data-view.component';
import { MapDataViewComponent } from './map-dataview/map-dataview.component';
import { rangeSettingLMapLookupTableModalComponent  } from './loc/rangeSetting/rangeSetting-lMap-lookup-table-modal.component';
import { ReportInfoComponent } from './loc/reportInfo/reportInfo.component';
import {NzButtonModule} from '@node_modules/ng-zorro-antd/button';
import {NzProgressModule} from '@node_modules/ng-zorro-antd/progress';
import {NzIconModule, NZ_ICONS, NzIconService} from '@node_modules/ng-zorro-antd/icon';
import {NzListModule} from '@node_modules/ng-zorro-antd/list';
import {NzTagModule} from '@node_modules/ng-zorro-antd/tag';
import {NzRadioModule} from '@node_modules/ng-zorro-antd/radio';
// import {NzButtonModule} from '@node_modules/_ng-zorro-antd@11.4.1@ng-zorro-antd/button';
// import {NzProgressModule} from '@node_modules/_ng-zorro-antd@11.4.1@ng-zorro-antd/progress';
// import {NzIconModule, NZ_ICONS, NzIconService} from '@node_modules/_ng-zorro-antd@11.4.1@ng-zorro-antd/icon';
// import {NzListModule} from '@node_modules/_ng-zorro-antd@11.4.1@ng-zorro-antd/list';
// import {NzTagModule} from '@node_modules/_ng-zorro-antd@11.4.1@ng-zorro-antd/tag';
// import {NzRadioModule} from '@node_modules/_ng-zorro-antd@11.4.1@ng-zorro-antd/radio';
import * as AllIcons from '@ant-design/icons-angular/icons';
import { IconDefinition } from '@ant-design/icons-angular';
import { EquipmentComponent } from './loc/equipment/equipment.component';
// import { NzSwitchModule } from '@node_modules/_ng-zorro-antd@11.4.1@ng-zorro-antd/switch';
// import {NzInputModule} from '@node_modules/_ng-zorro-antd@11.4.1@ng-zorro-antd/input';
import { NzSwitchModule } from '@node_modules/ng-zorro-antd/switch';
import {NzInputModule} from '@node_modules/ng-zorro-antd/input';
import { LightControlComponent } from './loc/light-equipment/light-control/light-control.component';
import { OriganizationPersonComponent } from './loc/light-equipment/origanization-person/origanization-person.component';
import { OriganizationGroupComponent } from './loc/light-equipment/origanization-group/origanization-group.component';
import { LightDeviceComponent } from './loc/light-equipment/light-device/light-device.component';
import { SetSwitchComponent } from './loc/light-equipment/set-switch/set-switch.component';
import { LightControlTableComponent } from './loc/light-equipment/light-control-table/light-control-table.component';
import { LightTaskComponent } from './loc/equipment/light-task/light-task.component';
import { SeasonSettingComponent } from './loc/equipment/season-setting/season-setting.component';
import {NzDividerModule} from '@node_modules/ng-zorro-antd/divider';
// import {NzDividerModule} from '@node_modules/_ng-zorro-antd@11.4.1@ng-zorro-antd/divider';
import { AlarmEditComponent } from './loc/equipment/alarm-edit/alarm-edit.component';
import { SetTimeComponent } from './loc/equipment/set-time/set-time.component';
// import { NzCarouselModule } from '@node_modules/_ng-zorro-antd@11.4.1@ng-zorro-antd/carousel';
import { NzCarouselModule } from '@node_modules/ng-zorro-antd/carousel';
import { NzResizeService, NzDragService } from 'ng-zorro-antd/core/services';
import { ParaConfigComponent } from './loc/para-config/para-config.component';
import { DynamicMarkIsOnlineComponent } from './loc/dynamic-mark-is-online/dynamic-mark-is-online.component';


import { CreateOrEditDeviceManageModalComponent } from './loc/DeviceManage/create-or-edit-DeviceManage-modal.component';
import { CreateOrEditDeviceInHandManageModalComponent } from './loc/DeviceManage/create-or-edit--DeviceInHandManage-modal.component';

import {CreateOrEditDeviceLoraManageModalComponent} from './loc/DeviceCardAndLora/create-or-edit--DeviceLora-modal.component';
import {CreateOrEditDevice4GControlManageModalComponent} from './loc/Device4GControlAndFire/create-or-edit-Device4GControl-modal.component';
import {CreateOrEditDeviceFireManageModalComponent} from './loc/Device4GControlAndFire/create-or-edit-DeviceFire-modal.component';
import {CreateOrEditDeviceCardManageModalComponent} from './loc/DeviceCardAndLora/create-or-edit-DeviceCard-modal.component';
import {CreateOrEditDeviceWorkOrderModalComponent} from './loc/DeviceWorkOrder/create-or-edit-DeviceWorkOrder-modal.component';
import {CreateOrEditDeviceGroupManageModalComponent} from './loc/DeviceCardAndLora/create-or-edit-DeviceGroup-modal.component';
import {CreateOrEditDeviceOnlineEditWorkOrderModalComponent} from './loc/DeviceWorkOrder/create-or-edit-DeviceOnlineEditWorkOrder-modal.component';
// import {NzTabsModule} from '@node_modules/_ng-zorro-antd@11.4.1@ng-zorro-antd/tabs';
const DEFAULT_PERFECT_SCROLLBAR_CONFIG: PerfectScrollbarConfigInterface = {
    //suppressScrollX: true
};
const antDesignIcons = AllIcons as {
    [key: string]: IconDefinition;
};

const icons: IconDefinition[] = Object.keys(antDesignIcons).map(key => {
    const i = antDesignIcons[key];
    return i;
});

@NgModule({
    imports: [
        FileUploadModule,
        AutoCompleteModule,
        PaginatorModule,
        CalendarModule,
        EditorModule,
        InputMaskModule,
        TableModule,
        CheckboxModule,
        SliderModule,
        DialogModule,
        InputSwitchModule,
        RadioButtonModule,
        InputTextModule,
        CommonModule,
        FormsModule,
        ModalModule,
        TabsModule,
        AlertModule.forRoot(),
        TooltipModule,
        AppCommonModule,
        UtilsModule,
        MainRoutingModule,
        CountoModule,
        PrimeNgFileUploadModule,
        PerfectScrollbarModule,
        TreeModule, DropdownModule, ToastModule,
        ContextMenuModule,
        AngularOpenlayersModule,
        BsDatepickerModule.forRoot(),
        BsDropdownModule.forRoot(),
        PopoverModule.forRoot(),
        TimepickerModule.forRoot(),
        SplitButtonModule,
        NgxSpinnerModule,
        MessagesModule,
        NgxEchartsModule,
        NzButtonModule,
        NzProgressModule, NzListModule, NzTagModule, NzRadioModule, NzIconModule, NzSwitchModule, NzInputModule, NzDividerModule, NzCarouselModule
    ],
    declarations: [
        IpCamerasComponent,
        CreateOrEditIpCameraModalComponent,
        IpCameraLMapLookupTableModalComponent,
        AlarmHistoriesComponent,
        deviceDataViewComponent,
        CreateOrEditAlarmHistoryModalComponent,
        LMapsComponent,
        ViewLMapModalComponent, CreateOrEditLMapModalComponent, CreateOrEditVideoModalComponent,
        LocationMarkersComponent,
        ViewLocationMarkerModalComponent, CreateOrEditLocationMarkerModalComponent,
        LocInspectsComponent,
        JudgeCarPositionListComponent,JudgeCarPositionComponent,
        ViewLocInspectModalComponent, CreateOrEditLocInspectModalComponent,
        LocAlarmsComponent,
        ViewLocAlarmModalComponent, CreateOrEditLocAlarmModalComponent,
        CreateOrEditrangeSettingModalComponent,
        CreateOrEditrangeSettingOptimizationModalComponent,
        LocAlarmLMapLookupTableModalComponent,
        StatisticInfosComponent,
        ViewStatisticInfoModalComponent, CreateOrEditStatisticInfoModalComponent,
        StatisticInfoLMapLookupTableModalComponent, VideoLMapLookupTableModalComponent,
        LMapsComponent,
        ViewLMapModalComponent, CreateOrEditLMapModalComponent, CreateOrEditVideoModalComponent,
        LocationMarkersComponent,
        ViewLocationMarkerModalComponent, CreateOrEditLocationMarkerModalComponent,
        LocationMarkerOrganizationUnitLookupTableModalComponent,
        lightPositionComponent,
        DeviceCardAndLoraOrganizationUnitLookupTableModalComponent,
        LMapsComponent,
        ViewLMapModalComponent, CreateOrEditLMapModalComponent, CreateOrEditVideoModalComponent,
        LMapOrganizationUnitLookupTableModalComponent,
        LMapsComponent,
        ViewLMapModalComponent, CreateOrEditLMapModalComponent, CreateOrEditVideoModalComponent,
        DashboardComponent,            
        DataViewComponent,
        MapDataViewComponent,
        RealtimeLocationComponent,
        MapLocationComponent,
        HistoryDataShowComponent,
        EmployeeAttendanceComponent,
        customerManagerComponent,
        SetSoundLightComponent,
        DeviceManageComponent,
        CreateOrEditDeviceLoraManageModalComponent,
        CreateOrEditDevice4GControlManageModalComponent,
        CreateOrEditDeviceFireManageModalComponent,
        CreateOrEditDeviceGroupManageModalComponent,
        CreateOrEditDeviceCardManageModalComponent,
        CreateOrEditDeviceWorkOrderModalComponent,
        CreateOrEditDeviceOnlineEditWorkOrderModalComponent,
        DeviceCardAndLoraComponent,
        Device4GControlRealDataComponent,
        Device4GControlAndFireComponent,
        DeviceCardRealDataComponent,
        DeviceWorkOrderComponent,
        CreateOrEditDeviceManageModalComponent,
        CreateOrEditDeviceInHandManageModalComponent,
        PerformmanceComponent, DrawMapModalComponent, PerOriganizationComponent, InspectsPointComponent, InspectsRouteComponent, ServiceModelComponent, ElecModelComponent,ElecModelInfoComponent, LightEquipmentComponent,WhitelightComponent,RangeSettingComponent, rangeSettingLMapLookupTableModalComponent,ReportInfoComponent,EquipmentComponent, LightControlComponent, OriganizationPersonComponent,OriganizationGroupComponent, LightDeviceComponent, SetSwitchComponent, LightControlTableComponent, LightTaskComponent,SeasonSettingComponent,AlarmEditComponent, SetTimeComponent, ParaConfigComponent, DynamicMarkIsOnlineComponent,
    ],
    providers: [
        MapSignalrService,
        MapViewSignalrService,
        deviceViewSignalrService,
        CalculateService,
        OlmapService,
        locAlarmSignalrService,
        NzIconService,
        NzResizeService,
        NzDragService,
        {
            provide: NZ_ICONS,
            useValue: icons
        },
        {
            provide: PERFECT_SCROLLBAR_CONFIG,
            useValue: DEFAULT_PERFECT_SCROLLBAR_CONFIG
        },
        {provide: BsDatepickerConfig, useFactory: NgxBootstrapDatePickerConfigService.getDatepickerConfig},
        {provide: BsDaterangepickerConfig, useFactory: NgxBootstrapDatePickerConfigService.getDaterangepickerConfig},
        {provide: BsLocaleService, useFactory: NgxBootstrapDatePickerConfigService.getDatepickerLocale}
    ]
})
export class MainModule {
}
