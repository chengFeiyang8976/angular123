import { HTTP_INTERCEPTORS } from '@angular/common/http';
import { NgModule } from '@angular/core';
import * as ApiRealrProxies from './service-outline';
import { CatchErrorInjector } from '@shared/service-outline/service-interceptor';

@NgModule({
    providers: [
        ApiRealrProxies.ServicesOutService,
        { provide: HTTP_INTERCEPTORS, useClass: CatchErrorInjector, multi: true }
    ]
})
export class OutLineProxyModule { }
