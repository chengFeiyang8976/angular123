/*
 * Copyright (c) 2021. Lorem ipsum dolor sit amet, consectetur adipiscing elit.
 * Morbi non lorem porttitor neque feugiat blandit. Ut vitae ipsum eget quam lacinia accumsan.
 * Etiam sed turpis ac ipsum condimentum fringilla. Maecenas magna.
 * Proin dapibus sapien vel ante. Aliquam erat volutpat. Pellentesque sagittis ligula eget metus.
 * Vestibulum commodo. Ut rhoncus gravida arcu.
 */

import { HTTP_INTERCEPTORS } from '@angular/common/http';
import { NgModule } from '@angular/core';
import * as ApiRealrProxies from './service-light';
import { AbpHttpInterceptor } from '@abp/abpHttpInterceptor';

@NgModule({
    providers: [
        ApiRealrProxies.ServicesLightService,
        ApiRealrProxies.ServicesControlService,
        ApiRealrProxies.ServicesTimeControlService,
        ApiRealrProxies.ServicesSeasonSettingService,
        ApiRealrProxies.ServicesAlarmControlService,
        ApiRealrProxies.ServicesEnergyService,
        ApiRealrProxies.ServicesMarkersService,
        { provide: HTTP_INTERCEPTORS, useClass: AbpHttpInterceptor, multi: true }
    ]
})
export class LightProxyModule { }
