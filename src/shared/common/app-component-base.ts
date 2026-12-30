import { Injector } from '@angular/core';
import { PermissionCheckerService } from '@abp/auth/permission-checker.service';
import { FeatureCheckerService } from '@abp/features/feature-checker.service';
import { LocalizationService } from '@abp/localization/localization.service';
import { MessageService } from '@abp/message/message.service';
import { AbpMultiTenancyService } from '@abp/multi-tenancy/abp-multi-tenancy.service';
import { NotifyService } from '@abp/notify/notify.service';
import { SettingService } from '@abp/settings/setting.service';
import { AppConsts } from '@shared/AppConsts';
import { MessageService as pMessageService } from 'primeng/api';
import { AppUrlService } from '@shared/common/nav/app-url.service';
import { AppSessionService } from '@shared/common/session/app-session.service';
import { AppUiCustomizationService } from '@shared/common/ui/app-ui-customization.service';
import { PrimengTableHelper } from 'shared/helpers/PrimengTableHelper';
import { UiCustomizationSettingsDto } from '@shared/service-proxies/service-proxies';
import { NgxSpinnerService } from 'ngx-spinner';
import { FilterOriganizationPipe } from '../../../src/app/shared/filter/index';

const DIRECTIVES = [
    FilterOriganizationPipe
];



export abstract class AppComponentBase {

    localizationSourceName = AppConsts.localization.defaultLocalizationSourceName;
    localization: LocalizationService;
    permission: PermissionCheckerService;
    feature: FeatureCheckerService;
    notify: NotifyService;
    setting: SettingService;
    message: MessageService;
    multiTenancy: AbpMultiTenancyService;
    appSession: AppSessionService;
    primengTableHelper: PrimengTableHelper;
    ui: AppUiCustomizationService;
    appUrlService: AppUrlService;
    pMessage: pMessageService;
    spinner: NgxSpinnerService;
    tableCloumHeight = 32;
    tableDiff = 60;
    public superUser: any[] = ['admin', 'cadmin', 'hfadmin', 'qmadmin'];

    constructor(injector: Injector) {
        this.localization = injector.get(LocalizationService);
        this.permission = injector.get(PermissionCheckerService);
        this.feature = injector.get(FeatureCheckerService);
        this.notify = injector.get(NotifyService);
        this.setting = injector.get(SettingService);
        this.message = injector.get(MessageService);
        this.multiTenancy = injector.get(AbpMultiTenancyService);
        this.appSession = injector.get(AppSessionService);
        this.ui = injector.get(AppUiCustomizationService);
        this.appUrlService = injector.get(AppUrlService);
        this.primengTableHelper = new PrimengTableHelper();
        this.pMessage = injector.get(pMessageService);
        this.spinner = injector.get(NgxSpinnerService);
    }
    getMapCode(name: string) {
                let layerTreeData = window.localStorage.getItem('layerTreeData');
                layerTreeData = JSON.parse(layerTreeData);
        console.log(        layerTreeData );
                if (Object.keys(layerTreeData[0]).length > 0 && name === layerTreeData[0]['label']) {
                    return '01';
                } else {
                    let childMap = layerTreeData[0]['children'];
                    for (let i = 0; i < childMap.length; i++) {
                        let item = childMap[i];
                        if (item.label === name) {
                            let sCode = item['data']['lMap']['code'];
                            let code = sCode < 10 ? '0' + String(sCode) : String(sCode);
                            return code;
                        }
                    }
                }
            }
    
    getTableViewMaxCount() {
        let tableView = document.getElementsByClassName('table_list');
        let maxCount = 10;
        if (tableView[0] && 'clientHeight' in tableView[0]) {
            let clientHeight = tableView[0]['clientHeight'];
            maxCount = Math.floor((clientHeight - this.tableDiff) / this.tableCloumHeight);
            let aString = String(maxCount).split('');
            maxCount = Number(aString.join(''));
        }
        return maxCount >= 20 ? 20 : maxCount;
    }

    flattenDeep(array) {
        return array.reduce((acc, val) =>
            Array.isArray(val) ?
            acc.concat(this.flattenDeep(val)) :
            acc.concat(val),
            []);
    }

    l(key: string, ...args: any[]): string {
        args.unshift(key);
        args.unshift(this.localizationSourceName);
        return this.ls.apply(this, args);
    }

    ls(sourcename: string, key: string, ...args: any[]): string {
        let localizedText = this.localization.localize(key, sourcename);

        if (!localizedText) {
            localizedText = key;
        }

        if (!args || !args.length) {
            return localizedText;
        }

        args.unshift(localizedText);
        return abp.utils.formatString.apply(this, this.flattenDeep(args));
    }

    isGranted(permissionName: string): boolean {
       // console.log(permissionName+":"+this.permission.isGranted(permissionName));

        return this.permission.isGranted(permissionName);
    }

    isGrantedAny(...permissions: string[]): boolean {
        if (!permissions) {
            return false;
        }

        for (const permission of permissions) {
            if (this.isGranted(permission)) {
                return true;
            }
        }

        return false;
    }
    // 检测输入的名称是否是大小写、汉字、数字或者下划线
    validateLabel(value: string) {
        // tslint:disable-next-line:indent
		let reg = /^[a-zA-Z0-9_\u4e00-\u9fa5]+$/;
        // tslint:disable-next-line:indent
		return reg.test(value);
	}
    // 检测特殊rtsp地址特殊字符
    validateUrl(value: string) {
        // tslint:disable-next-line:indent
		let reg = /^[a-zA-Z0-9_@?&\/:=.]+$/;
        // tslint:disable-next-line:indent
		return reg.test(value);
    }

    // 检测输入的名称是否是大小写、数字
    validateUserLabel(value: string) {
        let reg = /^[a-zA-Z0-9]+$/;
        return reg.test(value);
    }
     // 检测输入的名称是否是数字
     validateIsNumber(value: string) {
        let reg = /^[0-9]+$/;
        return reg.test(value);
    }

    s(key: string): string {
        return abp.setting.get(key);
    }

    appRootUrl(): string {
        return this.appUrlService.appRootUrl;
    }

    get currentTheme(): UiCustomizationSettingsDto {
        return this.appSession.theme;
    }

    getMap(map: number) {
        if (!map && map === -1) {
            return;
        }
        let layerTreeData = window.localStorage.getItem('layerTreeData');
        layerTreeData = JSON.parse(layerTreeData);
        if (layerTreeData && layerTreeData[0] && layerTreeData[0]['data']) {
            let isMainMap = layerTreeData[0]['data']['lMap']['id'] === map;
            if (isMainMap) {
                return layerTreeData[0]['data']['lMap'];
            } else {
                let children = layerTreeData[0]['children'];
                // console.log(children, map);
                let mapInfo = children.find(item => item['data']['lMap']['id'] === map);
                return mapInfo ? mapInfo['data']['lMap'] : {};
            }
        }
    }
    //chen
    getAllMap() {
        var mapinfo=[];       
        let layerTreeData = window.localStorage.getItem('layerTreeData');
        layerTreeData = JSON.parse(layerTreeData);       
        if (layerTreeData && layerTreeData[0] && layerTreeData[0]['data']) {
            let children = layerTreeData[0]['children'];
            children.forEach(element => {                
                mapinfo.push(element['data']['lMap']);
            });           
        }
        console.log(mapinfo);
        return mapinfo;
    }
    getMarker(mid: number) {
        if (!mid && mid === -1) {
            return null;
        }
        let markerTreeData = window.localStorage.getItem('markerTreeData');
        markerTreeData = JSON.parse(markerTreeData);
        if (Array.isArray(markerTreeData)) {
            let marker: any;
            marker = markerTreeData.filter(item => item.isMarker).find(item => item.markerId === mid);
            return marker;
        }
        return null;
    }

    getDepartment(pid: number) {
        if (!pid && pid === -1) {
            return null;
        }
        let markerTreeData = window.localStorage.getItem('markerTreeData');
        markerTreeData = JSON.parse(markerTreeData);
        if (Array.isArray(markerTreeData)) {
            let department: any;
            department = markerTreeData.filter(item => !item.isMarker).find(item => item.id === pid);
            return department;
        }
        return null;
    }
    // 不足补0
    prefixInteger(num, length) {
        return ( '0000000000000000' + num ).substr( -length );
    }
}
