import { Component, OnInit, Injector } from '@angular/core';
import { Router, ActivatedRoute } from '@angular/router';
import { ExternalLoginProviderInfoModel } from '@shared/service-proxies/service-proxies';
import { AppComponentBase } from '@shared/common/app-component-base';
import { UrlHelper } from '@shared/helpers/UrlHelper';
import { LogService } from '@abp/log/log.service';
import { TokenService } from '@abp/auth/token.service';
import { UtilsService } from '@abp/utils/utils.service';
import { AppConsts } from '@shared/AppConsts';
import { LoginService, ExternalLoginProvider } from '../login/login.service';
@Component({
    template: ''
})
export class WxLoginCallbackComponent extends AppComponentBase implements OnInit {
    public constructor(
        injector: Injector,
        private _router: Router,
        private _activatedrouter: ActivatedRoute,
        private _utilsService: UtilsService,
        private _tokenService: TokenService,
        public loginService: LoginService,
    ) {
        super(injector);
    }
    ngOnInit(): void {
        this._activatedrouter.queryParams.subscribe(params => {
            let code: string = params['code'];
            let state: string = params['state'];
            if (code !== undefined && code.length !== 0 && state !== undefined && state.length !== 0) {
                let elpim = new ExternalLoginProviderInfoModel();
                elpim.name = 'WeChat';
                let prd = new ExternalLoginProvider(elpim);
                prd.providerState = state;
                prd.providerCode = code;
                this.loginService.externalAuthenticate(prd);
                return;
            } else {
                location.href = '/';
            }
        });
    }



}
