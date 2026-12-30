export class AppConsts {

    static readonly tenancyNamePlaceHolderInUrl = '{TENANCY_NAME}';
    static appAutoLoginConifg: boolean;

    static remoteServiceBaseUrl: string;
    static remoteServiceBaseUrlFormat: string;
    static appBaseUrl: string;
    static appBaseHref: string; // returns angular's base-href parameter value if used during the publish
    static appBaseUrlFormat: string;
    static recaptchaSiteKey: string;
    static subscriptionExpireNootifyDayCount: number;
    static lightServiceBaseUrl: string;
    static modelServiceBaseUrl: string;
    static HKCameraUrl: string;
    static Is3DDisplay: boolean;
    static IsOpenSeasonSetting: boolean;
    static IsOpenControlAuthority: boolean;
    static IsIframe:boolean;
    static PermissionView:boolean;
    static DealAlarmShow:boolean;
    static IsOpenHeatRate:boolean;
    static IsOpenDebug:boolean;
    static turnDistance:number;
    static cycleInterval:number;
    static SimulateLocation:string;
    static heightScale:string;
    static IsUseCameraCode:boolean;
    static IsHKCamera:boolean;
    static peopleModelScale:number;
    static IsJumpVideoAnalysisSystem:boolean;
    static IsShowFaceRecognition:boolean;
    static VideoAnalysisSystemURL: string;
    static generalDrawing: string;
    static VideoServiceBaseUrl: string;
    static ConvertPosition:boolean;
    static IsHaveLightDataView:boolean;
    static linkList: string;
    static linkListSelectIndex:number;

    static localeMappings: any = [];

    static readonly userManagement = {
        defaultAdminUserName: 'admin'
    };

    static readonly localization = {
        defaultLocalizationSourceName: 'IndoorLbs'
    };

    static readonly authorization = {
        encrptedAuthTokenName: 'enc_auth_token'
    };

    static readonly grid = {
        defaultPageSize: 10
    };
}
