import {AbpSessionService} from '@abp/session/abp-session.service';
import {Component, Injector, OnInit, AfterViewInit} from '@angular/core';
import {Router} from '@angular/router';
import {AppConsts} from '@shared/AppConsts';
import {accountModuleAnimation} from '@shared/animations/routerTransition';
import {AppComponentBase} from '@shared/common/app-component-base';
import {SessionServiceProxy, UpdateUserSignInTokenOutput} from '@shared/service-proxies/service-proxies';
import {CodeService} from '@shared/code/code';
import {UrlHelper} from 'shared/helpers/UrlHelper';
import {ExternalLoginProvider, LoginService} from './login.service';
import {Htengine3dStarter} from 'htengine3d';

@Component({
    templateUrl: './login.component.html',
    animations: [accountModuleAnimation()],
    styleUrls: ['./login.component.less']
})
export class LoginComponent extends AppComponentBase implements OnInit, AfterViewInit {
    submitting = false;
    isMultiTenancyEnabled: boolean = this.multiTenancy.isEnabled;
    qrcode = false;
    loginCode: string;
    isOpenCode: boolean;
    codeUrl: string = AppConsts.remoteServiceBaseUrl + '/Code/getCode';

    constructor(
        injector: Injector,
        public loginService: LoginService,
        private _router: Router,
        private _sessionService: AbpSessionService,
        private _sessionAppService: SessionServiceProxy,
        private _codeService: CodeService
    ) {
        super(injector);
    }

    ngAfterViewInit(): void {

    }

    get multiTenancySideIsTeanant(): boolean {
        return this._sessionService.tenantId > 0;
    }

    get isTenantSelfRegistrationAllowed(): boolean {
        return this.setting.getBoolean('App.TenantManagement.AllowSelfRegistration');
    }

    get isWeChatEnabled(): boolean {
        let res = this.setting.getBoolean('Authentication.WeChat.IsEnabled');
        return res;
    }

    get isSelfRegistrationAllowed(): boolean {
        if (!this._sessionService.tenantId) {
            return false;
        }

        return this.setting.getBoolean('App.UserManagement.AllowSelfRegistration');
    }

    ngOnInit(): void {
        //预加载模型
        // Htengine3dStarter.createStarter(
        //     {
        //         basicPath:"../../../assets/",
        //         decoderModel:{
        //             model:0,
        //             textStream:""
        //         }
        //     }
        //   )
        //   let start = Htengine3dStarter.Instance();          
        //   start.preloadModel();

        if (this._sessionService.userId > 0 && UrlHelper.getReturnUrl() && UrlHelper.getSingleSignIn()) {
            this._sessionAppService.updateUserSignInToken().subscribe((result: UpdateUserSignInTokenOutput) => {
                const initialReturnUrl = UrlHelper.getReturnUrl();
                const returnUrl =
                    initialReturnUrl +
                    (initialReturnUrl.indexOf('?') >= 0 ? '&' : '?') +
                    'accessToken=' +
                    result.signInToken +
                    '&userId=' +
                    result.encodedUserId +
                    '&tenantId=' +
                    result.encodedTenantId;

                location.href = returnUrl;
            });
        }
        let state = UrlHelper.getQueryParametersUsingHash().state;
        this.isOpenCode = abp.setting.get('AppConfig:IsOpenCode') === 'true';
    }

    referCode() {
        this._codeService.getCode().subscribe((result) => {
            let oCode = document.getElementById('code');
            oCode['src'] = this.codeUrl;
        });
    }

    login(): void {
        abp.ui.setBusy(undefined, '', 1);
        this.submitting = true;
        let self = this;
        this.loginService.authenticate(() => {
            self.submitting = false;
            abp.ui.clearBusy();
        });
    }

    loginWithWeChat() {
        this.qrcode = !this.qrcode;
        return;
    }
}
