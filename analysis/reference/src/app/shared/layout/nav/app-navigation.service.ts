import { PermissionCheckerService } from '@abp/auth/permission-checker.service';
import { AppSessionService } from '@shared/common/session/app-session.service';

import { Injectable } from '@angular/core';
import { AppMenu } from './app-menu';
import { AppMenuItem } from './app-menu-item';

@Injectable()
export class AppNavigationService {

    constructor(
        private _permissionCheckerService: PermissionCheckerService,
        private _appSessionService: AppSessionService
    ) {
    }

    getMenu(): AppMenu {
        return new AppMenu('MainMenu', 'MainMenu', [
            // new AppMenuItem('', '系统首页', 'Pages.Administration.Host.Dashboard', 'flaticon-line-graph', '/app/main/mapLocation'),
            // new AppMenuItem('', '系统首页', 'Pages.Tenant.Dashboard', 'flaticon-line-graph', '/app/main/mapLocation'),
            new AppMenuItem('', '系统首页', 'Pages.Administration.Host.Dashboard', 'flaticon-line-graph', '/app/main/mapview'),
            new AppMenuItem('', '系统首页', 'Pages.Tenant.Dashboard', 'flaticon-line-graph', '/app/main/mapview'),
            new AppMenuItem('', '系统首页', 'Pages.Tenant.Dashboard', 'flaticon-line-graph', '/app/main/deviceview'),
            new AppMenuItem('', 'Tenants', 'Pages.Tenants', 'flaticon-list-3', '/app/admin/tenants'),
            new AppMenuItem('', 'Editions', 'Pages.Editions', 'flaticon-app', '/app/admin/editions'),

            new AppMenuItem('', 'LocationMarkers', 'Pages.LocationMarkers', 'flaticon-more', '/app/main/loc/locationMarkers'),

            new AppMenuItem('', 'LMaps', 'Pages.LMaps', 'flaticon-more', '/app/main/loc/lMaps'),

            new AppMenuItem('', 'AlarmHistories', 'Pages.AlarmHistories', 'flaticon-more', '/app/main/loc/alarmHistories'),
            new AppMenuItem('', 'Report', 'Pages.Report', 'flaticon-more', '/app/main/loc/report'),
            new AppMenuItem('', 'IpCameras', 'Pages.IpCameras', 'flaticon-more', '/app/main/loc/ipCameras'),
            new AppMenuItem('', 'Administration', '', 'flaticon-interface-8', '', [
                new AppMenuItem('', 'OrganizationUnits', 'Pages.Administration.OrganizationUnits', 'flaticon-map', '/app/admin/organization-units'),
                new AppMenuItem('', 'Roles', 'Pages.Administration.Roles', 'flaticon-suitcase', '/app/admin/roles'),
                new AppMenuItem('', 'Users', 'Pages.Administration.Users', 'flaticon-users', '/app/admin/users'),
                new AppMenuItem('', 'Languages', 'Pages.Administration.Languages', 'flaticon-tabs', '/app/admin/languages'),
                new AppMenuItem('', 'AuditLogs', 'Pages.Administration.AuditLogs', 'flaticon-folder-1', '/app/admin/auditLogs'),
                new AppMenuItem('', 'Maintenance', 'Pages.Administration.Host.Maintenance', 'flaticon-lock', '/app/admin/maintenance'),
                new AppMenuItem('', 'Subscription', 'Pages.Administration.Tenant.SubscriptionManagement', 'flaticon-refresh', '/app/admin/subscription-management'),
                new AppMenuItem('', 'VisualSettings', 'Pages.Administration.UiCustomization', 'flaticon-medical', '/app/admin/ui-customization'),
                new AppMenuItem('', 'Settings', 'Pages.Administration.Host.Settings', 'flaticon-settings', '/app/admin/hostSettings'),
                new AppMenuItem('', 'Settings', 'Pages.Administration.Tenant.Settings', 'flaticon-settings', '/app/admin/tenantSettings')
            ]),
            new AppMenuItem('', 'DemoUiComponents', 'Pages.DemoUiComponents', 'flaticon-shapes', '/app/admin/demo-ui-components')
        ]);
    }

    getTopMenu(): AppMenu {
        return new AppMenu('MainMenu', 'MainMenu', [
           // new AppMenuItem('', '系统首页', 'Pages.Tenant.Dashboard', '/assets/images/1.png', '/app/main/mapLocation'),
            new AppMenuItem('', '系统首页', 'Pages.Tenant.Dashboard', '/assets/images/1.png', '/app/main/mapview',null, false),
          //  new AppMenuItem('', '系统首页', 'Pages.Tenant.Dashboard', '/assets/images/1.png', '/app/main/deviceview',null, false),
            new AppMenuItem('1', '地图管理', 'Pages.LMaps', '/assets/images/4.png', '/app/main/loc/lMaps'),
            new AppMenuItem('2', '标签管理', 'Pages.LocationMarkers', '/assets/images/2.png', '/app/main/loc/locationMarkers'),
            new AppMenuItem('8', '访客管理', 'Pages.LocationMarkers', '/assets/images/2.png', '/app/main/loc/customerManager'),
            new AppMenuItem('3', '统计管理', 'Pages.StatisticInfos', '/assets/images/5.png', '/app/main/loc/statisticInfos'),
            new AppMenuItem('4', '报警查询', 'Pages.LocAlarms', '/assets/images/3.png', '/app/main/loc/locAlarms'),
           // new AppMenuItem('5','巡检管理', 'Pages.LocInspects', '/assets/images/6.png', '/app/main/loc/locInspects'),
          
            new AppMenuItem('6','区域设置', 'Pages.LocInspects', '/assets/images/6.png', '/app/main/loc/RangeSetting'),
           // new AppMenuItem('7', '行为分析', 'Pages.History', '/assets/images/7.png', '/app/main/loc/history'),
          //  new AppMenuItem('8','车位管理', 'Pages.LocationMarkers', '/assets/images/6.png', '/app/main/loc/JudgeCarPosition'),
          //  new AppMenuItem('','考勤管理', 'Pages.Attend', '/assets/images/8.png', '/app/main/loc/attend', null, false, { title: '考勤管理' }),
            // new AppMenuItem('','统计报表', 'Pages.Report', '/assets/images/6.png', '/app/main/loc/report', null, false, { title: '统计报表' }),
            // new AppMenuItem('','进出统计', 'Pages.StatisticInfosOut', '/assets/images/7.png', '/app/main/loc/performmance'),
            //new AppMenuItem('6', '设备管理', 'Pages.light-equipment', '/assets/images/3.png', '/app/main/loc/light-equipment'),
            //new AppMenuItem('7', '智能照明', 'Pages.equipment', '/assets/images/3.png', '/app/main/loc/equipment'),
            //new AppMenuItem('8', '报表管理', 'Pages.reportInfo', '/assets/images/3.png', '/app/main/loc/reportInfo'),
            //   new AppMenuItem('', '实时定位', 'Pages.RealTimeLocation', '/assets/images/3.png', '/app/main/dataview', null, false, { title: '实时定位' }),
             //new AppMenuItem('8', '设备管理', 'Pages.LocationMarkers', '/assets/images/2.png', '/app/main/loc/DeviceManage'),
            //  new AppMenuItem('8', '设备管理', 'Pages.LocationMarkers', '/assets/images/2.png', '/app/main/loc/DeviceManage'),
            // new AppMenuItem('', '目标定位', 'Pages.LocationMarkers', '/assets/images/3.png', '/app/main/dataview'),
            // new AppMenuItem('8', '机构管理', 'Pages.Organization', '/assets/images/7.png', '/app/admin/organization-units'),
          //  new AppMenuItem('5', '工单管理', 'Pages.LocAlarms', '/assets/images/3.png', '/app/main/loc/DeviceWorkOrder'),
            //new AppMenuItem('6', '设备管理', 'Pages.LocAlarms', '/assets/images/3.png', '/app/main/loc/DeviceCardAndLora'),
            //new AppMenuItem('7', '实时数据', 'Pages.LocAlarms', '/assets/images/3.png', '/app/main/loc/DeviceCardRealData'),
             //new AppMenuItem('8', '焊机监控', 'Pages.LocAlarms', '/assets/images/3.png', '/app/main/loc/Device4GControlRealData'),
              //new AppMenuItem('3', '设备绑定', 'Pages.LocAlarms', '/assets/images/3.png', '/app/main/loc/Device4GControlAndFire'),
        ]);
    }
    // 所有路由，判断标签用
    getAllMenu(): AppMenu {
        return new AppMenu('MainMenu', 'MainMenu', [
            new AppMenuItem('', '系统首页', 'Pages.Tenant.Dashboard', '/assets/images/1.png', '/app/main/mapLocation'),
        // new AppMenuItem('', '系统首页', 'Pages.Tenant.Dashboard', '/assets/images/1.png', '/app/main/deviceview'),
             new AppMenuItem('1', '地图管理', 'Pages.LMaps', '/assets/images/4.png', '/app/main/loc/lMaps'),
             new AppMenuItem('2', '标签管理', 'Pages.LocationMarkers', '/assets/images/2.png', '/app/main/loc/locationMarkers'),
         new AppMenuItem('8', '访客管理', 'Pages.LocationMarkers', '/assets/images/2.png', '/app/main/loc/customerManager'),
             new AppMenuItem('3', '统计管理', 'Pages.StatisticInfos', '/assets/images/5.png', '/app/main/loc/statisticInfos'),
             new AppMenuItem('4', '报警查询', 'Pages.LocAlarms', '/assets/images/3.png', '/app/main/loc/locAlarms'),
        //     new AppMenuItem('5','巡检管理', 'Pages.LocInspects', '/assets/images/6.png', '/app/main/loc/locInspects'),
        new AppMenuItem('6','区域设置', 'Pages.LocInspects', '/assets/images/6.png', '/app/main/loc/RangeSetting'),
       //      new AppMenuItem('7', '行为分析', 'Pages.StatisticInfos', '/assets/images/7.png', '/app/main/loc/history'),
        //   //  new AppMenuItem('8','车位管理', 'Pages.LocationMarkers', '/assets/images/6.png', '/app/main/loc/JudgeCarPosition'),
        //     new AppMenuItem('7','考勤管理', 'Pages.StatisticInfos', '/assets/images/8.png', '/app/main/loc/attend'),
        //     //  new AppMenuItem('','进出统计', 'Pages.StatisticInfos', '/assets/images/7.png', '/app/main/loc/performmance'),
             new AppMenuItem('', '用户管理', 'Pages.Admin', '/assets/images/8.png', '/app/admin/admin-user'),
             new AppMenuItem('', '机构管理', 'Pages.Organization', '/assets/images/7.png', '/app/admin/organization-units'),
        //    // new AppMenuItem('8', '设备管理', 'Pages.Light', '/assets/images/3.png', '/app/main/loc/light-equipment')
        // new AppMenuItem('5', '工单管理', 'Pages.LocationMarkers', '/assets/images/3.png', '/app/main/loc/DeviceWorkOrder'),
          // new AppMenuItem('6', '设备管理', 'Pages.LocationMarkers', '/assets/images/3.png', '/app/main/loc/DeviceCardAndLora'),
           //new AppMenuItem('7', '实时数据', 'Pages.LocAlarms', '/assets/images/3.png', '/app/main/loc/DeviceCardRealData'),
           //new AppMenuItem('8', '焊机监控', 'Pages.LocAlarms', '/assets/images/3.png', '/app/main/loc/Device4GControlRealData'),
            //new AppMenuItem('3', '设备绑定', 'Pages.LocAlarms', '/assets/images/3.png', '/app/main/loc/Device4GControlAndFire'),
        ]);
    }
    getSideMenu(): AppMenu {
        return new AppMenu('MainMenu', 'MainMenu', [
            new AppMenuItem('', 'Dashboard', 'Pages.Administration.Host.Dashboard', 'flaticon-line-graph', '/app/admin/hostDashboard'),
            new AppMenuItem('', 'Dashboard', 'Pages.Tenant.Dashboard', 'flaticon-line-graph', '/app/main/dashboard'),
            //new AppMenuItem('realtimelocation', 'Pages.Tenant.Dashboard', 'flaticon-line-graph', '/app/main/realtimelocation'),
            new AppMenuItem('', 'mapLocation', 'Pages.Tenant.Dashboard', 'flaticon-line-graph',
                '/app/main/mapLocation'),
            new AppMenuItem('', 'Tenants', 'Pages.Tenants', 'flaticon-list-3', '/app/admin/tenants'),
            new AppMenuItem('', 'Editions', 'Pages.Editions', 'flaticon-app', '/app/admin/editions'),

            new AppMenuItem('', 'LMaps', 'Pages.LMaps', 'flaticon-more',
                '/app/main/loc/lMaps'),
            new AppMenuItem('', 'LocationMarkers', 'Pages.LocationMarkers', 'flaticon-more',
                '/app/main/loc/locationMarkers'),
            new AppMenuItem('', 'Administration', '', 'flaticon-interface-8', '', [
                new AppMenuItem('', 'OrganizationUnits', 'Pages.Administration.OrganizationUnits', 'flaticon-map', '/app/admin/organization-units'),
                new AppMenuItem('', 'Roles', 'Pages.Administration.Roles', 'flaticon-suitcase', '/app/admin/roles'),
                new AppMenuItem('', 'Users', 'Pages.Administration.Users', 'flaticon-users', '/app/admin/users'),
                new AppMenuItem('', 'Languages', 'Pages.Administration.Languages', 'flaticon-tabs', '/app/admin/languages'),
                new AppMenuItem('', 'AuditLogs', 'Pages.Administration.AuditLogs', 'flaticon-folder-1', '/app/admin/auditLogs'),
                new AppMenuItem('', 'Maintenance', 'Pages.Administration.Host.Maintenance', 'flaticon-lock', '/app/admin/maintenance'),
                new AppMenuItem('', 'Subscription', 'Pages.Administration.Tenant.SubscriptionManagement', 'flaticon-refresh', '/app/admin/subscription-management'),
                new AppMenuItem('', 'VisualSettings', 'Pages.Administration.UiCustomization', 'flaticon-medical', '/app/admin/ui-customization'),
                new AppMenuItem('', 'Settings', 'Pages.Administration.Host.Settings', 'flaticon-settings', '/app/admin/hostSettings'),
                new AppMenuItem('', 'Settings', 'Pages.Administration.Tenant.Settings', 'flaticon-settings', '/app/admin/tenantSettings')
            ]),
            new AppMenuItem('', 'DemoUiComponents', 'Pages.DemoUiComponents', 'flaticon-shapes', '/app/admin/demo-ui-components')
        ]);
    }



    checkChildMenuItemPermission(menuItem): boolean {

        for (let i = 0; i < menuItem.items.length; i++) {
            let subMenuItem = menuItem.items[i];

            if (subMenuItem.permissionName && this._permissionCheckerService.isGranted(subMenuItem.permissionName)) {
                return true;
            } else if (subMenuItem.items && subMenuItem.items.length) {
                return this.checkChildMenuItemPermission(subMenuItem);
            }
        }

        return false;
    }

    showMenuItem(menuItem: AppMenuItem): boolean {
        console.log("showMenuItem:"+menuItem.permissionName);
        if (menuItem.permissionName === 'Pages.Administration.Tenant.SubscriptionManagement' && this._appSessionService.tenant && !this._appSessionService.tenant.edition) {
            return false;
        }

        let hideMenuItem = false;

        if (menuItem.requiresAuthentication && !this._appSessionService.user) {
            hideMenuItem = true;
        }

        if (menuItem.permissionName && !this._permissionCheckerService.isGranted(menuItem.permissionName)) {
            hideMenuItem = true;
        }

        if (this._appSessionService.tenant || !abp.multiTenancy.ignoreFeatureCheckForHostUsers) {
            if (menuItem.hasFeatureDependency() && !menuItem.featureDependencySatisfied()) {
                hideMenuItem = true;
            }
        }

        if (!hideMenuItem && menuItem.items && menuItem.items.length) {
            return this.checkChildMenuItemPermission(menuItem);
        }

        return !hideMenuItem;
    }
}
