/*
 * Copyright (c) 2021. Lorem ipsum dolor sit amet, consectetur adipiscing elit.
 * Morbi non lorem porttitor neque feugiat blandit. Ut vitae ipsum eget quam lacinia accumsan.
 * Etiam sed turpis ac ipsum condimentum fringilla. Maecenas magna.
 * Proin dapibus sapien vel ante. Aliquam erat volutpat. Pellentesque sagittis ligula eget metus.
 * Vestibulum commodo. Ut rhoncus gravida arcu.
 */

import { mergeMap as _observableMergeMap, catchError as _observableCatch, catchError } from 'rxjs/operators';
import { Observable, throwError as _observableThrow, of as _observableOf } from 'rxjs';
import { HttpClient,  HttpHeaders, HttpResponse, HttpResponseBase } from '@angular/common/http';
import { Injectable, Inject, Optional, InjectionToken } from '@angular/core';
import { AppConsts } from '@shared/AppConsts';
// import * as moment from '@node_modules/_moment@2.29.1@moment';
import * as moment from 'moment';


export const API_BASE_URL = new InjectionToken<string>('API_BASE_URL');
// http://219.155.6.181:22742/api/services/app/Light/GetAllList?SkipCount=0&MaxResultCount=10

@Injectable()
export class ServicesLightService {
    private http: HttpClient;
    private baseUrl: string;
    protected jsonParseReviver: ((key: string, value: any) => any) | undefined = undefined;

    constructor(@Inject(HttpClient) http: HttpClient, @Optional()  @Inject(API_BASE_URL) baseUrl?: string) {
        this.http = http;
        this.baseUrl = AppConsts.lightServiceBaseUrl + '/api/services/app';
        // this.baseUrl = 'http://219.155.6.181:22742/api/services/app';
    }
    /**
     * @return Success
     */
     DeleteAllByNoParamter(): Observable<void> {
        let url_ = this.baseUrl + '/WhiteLight/DeleteAllByNoParamter';
        url_ = url_.replace(/[?&]$/, "");

        let options_ : any = {
            observe: "response",
            responseType: "blob",
            headers: new HttpHeaders({
            })
        };

        return this.http.request("delete", url_, options_).pipe(_observableMergeMap((response_ : any) => {
            return this.processDeleteAllByNoParamter(response_);
        })).pipe(_observableCatch((response_: any) => {
            if (response_ instanceof HttpResponseBase) {
                try {
                    return this.processDeleteAllByNoParamter(<any>response_);
                } catch (e) {
                    return <Observable<void>><any>_observableThrow(e);
                }
            } else
                return <Observable<void>><any>_observableThrow(response_);
        }));
    }

    protected processDeleteAllByNoParamter(response: HttpResponseBase): Observable<void> {
        const status = response.status;
        const responseBlob = 
            response instanceof HttpResponse ? response.body : 
            (<any>response).error instanceof Blob ? (<any>response).error : undefined;

        let _headers: any = {}; if (response.headers) { for (let key of response.headers.keys()) { _headers[key] = response.headers.get(key); }};
        if (status === 200) {
            return blobToText(responseBlob).pipe(_observableMergeMap(_responseText => {
            return _observableOf<void>(<any>null);
            }));
        } else if (status !== 200 && status !== 204) {
            return blobToText(responseBlob).pipe(_observableMergeMap(_responseText => {
            return throwException("An unexpected server error occurred.", status, _responseText, _headers);
            }));
        }
        return _observableOf<void>(<any>null);
    }

    UpdateLightPosition(): Observable<void> {
        let url_ = AppConsts.lightServiceBaseUrl+'/File/UpdateLightPosition';
        url_ = url_.replace(/[?&]$/, "");

        let options_ : any = {
            observe: "response",
            responseType: "blob",
            headers: new HttpHeaders({
            })
        };

        return this.http.request("get", url_, options_).pipe(_observableMergeMap((response_ : any) => {
            return this.processUpdateLightPosition(response_);
        })).pipe(_observableCatch((response_: any) => {
            if (response_ instanceof HttpResponseBase) {
                try {
                    return this.processUpdateLightPosition(<any>response_);
                } catch (e) {
                    return <Observable<void>><any>_observableThrow(e);
                }
            } else
                return <Observable<void>><any>_observableThrow(response_);
        }));
    }

    protected processUpdateLightPosition(response: HttpResponseBase): Observable<void> {
        const status = response.status;
        const responseBlob = 
            response instanceof HttpResponse ? response.body : 
            (<any>response).error instanceof Blob ? (<any>response).error : undefined;

        let _headers: any = {}; if (response.headers) { for (let key of response.headers.keys()) { _headers[key] = response.headers.get(key); }};
        if (status === 200) {
            return blobToText(responseBlob).pipe(_observableMergeMap(_responseText => {
            return _observableOf<void>(<any>null);
            }));
        } else if (status !== 200 && status !== 204) {
            return blobToText(responseBlob).pipe(_observableMergeMap(_responseText => {
            return throwException("An unexpected server error occurred.", status, _responseText, _headers);
            }));
        }
        return _observableOf<void>(<any>null);
    }
    /**
     * @description 获取白名单
     */
     getAllWhiteLight(skipCount: number | null | undefined, maxResultCount: number | null | undefined): Observable<void> {
        let url_ = this.baseUrl + '/WhiteLight/GetAll?';
        if (skipCount !== undefined) {
            url_ += 'SkipCount=' + encodeURIComponent('' + skipCount) + '&';
        }
        if (maxResultCount !== undefined) {
            url_ += 'MaxResultCount=' + encodeURIComponent('' + maxResultCount) + '&';
        }       
        url_ = url_.replace(/[?&]$/, '');
        let options_: any = {
            observe: 'response',
            responseType: 'blob',
            headers: new HttpHeaders({
                'Content-Type': 'application/json',
                'Accept': 'application/json'
            })
        };
        return this.http.request('get', url_, options_).pipe(_observableMergeMap((response_: any) => {
            return this.processgetAllWhiteLight(response_);
        })).pipe(_observableCatch((response_: any) => {
            if (response_ instanceof HttpResponseBase) {
                try {
                    return this.processgetAllWhiteLight(<any>response_);
                } catch (e) {
                    return <Observable<void>><any>_observableThrow(e);
                }
            } else {
                return <Observable<void>><any>_observableThrow(response_);
            }
        }));
    }
    protected processgetAllWhiteLight(response: HttpResponseBase): Observable<any> {
        const status = response.status;
        const responseBlob =
            response instanceof HttpResponse ? response.body :
                (<any>response).error instanceof Blob ? (<any>response).error : undefined;

        let _headers: any = {}; if (response.headers) { for (let key of response.headers.keys()) { _headers[key] = response.headers.get(key); }}
        if (status === 200) {
            return blobToText(responseBlob).pipe(_observableMergeMap(_responseText => {
                // let result200: any = null;
                let resultData200 = _responseText === '' ? null : JSON.parse(_responseText, this.jsonParseReviver);
                // result200 = resultData200 ? ListResultDtoOfMarkerOrganizationUnitViewDto.fromJS(resultData200) : new ListResultDtoOfMarkerOrganizationUnitViewDto();
                return _observableOf(resultData200);
            }));
        } else if (status !== 200 && status !== 204) {
            return blobToText(responseBlob).pipe(_observableMergeMap(_responseText => {
                return throwException('An unexpected server error occurred.', status, _responseText, _headers);
            }));
        }
        return _observableOf<any>(<any>null);
    }

    /**
     * @description 获取灯列表
     */
    getAllLight(allLightStatus: number | null | undefined,skipCount: number | null | undefined, lightMac: string | null | undefined, maxResultCount: number | null | undefined, controlTableId: number | null | undefined,lMapId: number | null | undefined): Observable<void> {
        let url_ = this.baseUrl + '/Light/GetAllList?';
        if (skipCount !== undefined) {
            url_ += 'AllLightStatus=' + encodeURIComponent('' + allLightStatus) + '&';
        }
        if (skipCount !== undefined) {
            url_ += 'SkipCount=' + encodeURIComponent('' + skipCount) + '&';
        }
        if (maxResultCount !== undefined) {
            url_ += 'MaxResultCount=' + encodeURIComponent('' + maxResultCount) + '&';
        }
        if (controlTableId !== undefined) {
            url_ += 'ControlTableId=' + encodeURIComponent('' + controlTableId) + '&';
        }
        if (lMapId !== undefined) {
            url_ += 'LMapId=' + encodeURIComponent('' + lMapId) + '&';
        }
        if (lightMac !== undefined) {
            url_ += 'LightMac=' + encodeURIComponent('' + lightMac) + '&';
        }
        url_ = url_.replace(/[?&]$/, '');
        let options_: any = {
            observe: 'response',
            responseType: 'blob',
            headers: new HttpHeaders({
                'Content-Type': 'application/json',
                'Accept': 'application/json'
            })
        };
        return this.http.request('get', url_, options_).pipe(_observableMergeMap((response_: any) => {
            return this.processGetAllLight(response_);
        })).pipe(_observableCatch((response_: any) => {
            if (response_ instanceof HttpResponseBase) {
                try {
                    return this.processGetAllLight(<any>response_);
                } catch (e) {
                    return <Observable<void>><any>_observableThrow(e);
                }
            } else {
                return <Observable<void>><any>_observableThrow(response_);
            }
        }));
    }
    protected processGetAllLight(response: HttpResponseBase): Observable<any> {
        const status = response.status;
        const responseBlob =
            response instanceof HttpResponse ? response.body :
                (<any>response).error instanceof Blob ? (<any>response).error : undefined;

        let _headers: any = {}; if (response.headers) { for (let key of response.headers.keys()) { _headers[key] = response.headers.get(key); }}
        if (status === 200) {
            return blobToText(responseBlob).pipe(_observableMergeMap(_responseText => {
                // let result200: any = null;
                let resultData200 = _responseText === '' ? null : JSON.parse(_responseText, this.jsonParseReviver);
                // result200 = resultData200 ? ListResultDtoOfMarkerOrganizationUnitViewDto.fromJS(resultData200) : new ListResultDtoOfMarkerOrganizationUnitViewDto();
                return _observableOf(resultData200);
            }));
        } else if (status !== 200 && status !== 204) {
            return blobToText(responseBlob).pipe(_observableMergeMap(_responseText => {
                return throwException('An unexpected server error occurred.', status, _responseText, _headers);
            }));
        }
        return _observableOf<any>(<any>null);
    }
    /**
     * TODO 操作灯具的开关
     * @param input (optional)
     * @return Success
     */
    editControl(input: object | null | undefined): Observable<void> {
        let url_ = this.baseUrl + '/LightControl/OpenControl';
        if (input && input['type'] === 2) {
            url_ = this.baseUrl + '/LightControl/CloseControl';
        }
        if (input && input['type'] === 3) {
            url_ = this.baseUrl + '/LightControl/ChangeOpenBrightingControl';
        }
        url_ = url_.replace(/[?&]$/, '');
        delete input['type'];
        const content_ = JSON.stringify(input);

        let options_: any = {
            body: content_,
            observe: 'response',
            responseType: 'blob',
            headers: new HttpHeaders({
                'Content-Type': 'application/json',
            })
        };

        return this.http.request('post', url_, options_).pipe(_observableMergeMap((response_: any) => {
            return this.processEditControl(response_);
        })).pipe(_observableCatch((response_: any) => {
            if (response_ instanceof HttpResponseBase) {
                try {
                    return this.processEditControl(<any>response_);
                } catch (e) {
                    return <Observable<void>><any>_observableThrow(e);
                }
            } else {
                return <Observable<void>><any>_observableThrow(response_);
            }
        }));
    }
    protected processEditControl(response: HttpResponseBase): Observable<void> {
        const status = response.status;
        const responseBlob =
            response instanceof HttpResponse ? response.body :
                (<any>response).error instanceof Blob ? (<any>response).error : undefined;

        let _headers: any = {}; if (response.headers) { for (let key of response.headers.keys()) { _headers[key] = response.headers.get(key); }}
        if (status === 200) {
            return blobToText(responseBlob).pipe(_observableMergeMap(_responseText => {
                return _observableOf<void>(<any>null);
            }));
        } else if (status !== 200 && status !== 204) {
            return blobToText(responseBlob).pipe(_observableMergeMap(_responseText => {
                return throwException('An unexpected server error occurred.', status, _responseText, _headers);
            }));
        }
        return _observableOf<void>(<any>null);
    }
    /**
     * TODO 设置感应距离和感应时间
     * @param input (optional)
     * @return Success
     */
     CreateSignalLimit(input: SignalLimitDto | null | undefined): Observable<void> {
        let url_ = this.baseUrl + '/Light/CreateSignalLimit';
        url_ = url_.replace(/[?&]$/, '');
        const content_ = JSON.stringify(input);

        let options_: any = {
            body: content_,
            observe: 'response',
            responseType: 'blob',
            headers: new HttpHeaders({
                'Content-Type': 'application/json',
            })
        };

        return this.http.request('post', url_, options_).pipe(_observableMergeMap((response_: any) => {
            return this.processCreateSignalLimit(response_);
        })).pipe(_observableCatch((response_: any) => {
            if (response_ instanceof HttpResponseBase) {
                try {
                    return this.processCreateSignalLimit(<any>response_);
                } catch (e) {
                    return <Observable<void>><any>_observableThrow(e);
                }
            } else {
                return <Observable<void>><any>_observableThrow(response_);
            }
        }));
    }
    protected processCreateSignalLimit(response: HttpResponseBase): Observable<any> {
        const status = response.status;
        const responseBlob =
            response instanceof HttpResponse ? response.body :
                (<any>response).error instanceof Blob ? (<any>response).error : undefined;

        let _headers: any = {}; if (response.headers) { for (let key of response.headers.keys()) { _headers[key] = response.headers.get(key); }}
        if (status === 200) {
            return blobToText(responseBlob).pipe(_observableMergeMap(_responseText => {
                // console.log(_responseText);
                // return _responseText;
                let result200: any = null;
                let resultData200 = _responseText === '' ? null : JSON.parse(_responseText, this.jsonParseReviver);
                // result200 = resultData200 ? ListResultDtoOfMarkerOrganizationUnitViewDto.fromJS(resultData200) : new ListResultDtoOfMarkerOrganizationUnitViewDto();
                return _observableOf(resultData200);
                // return _observableOf<void>(<any>null);
            }));
        } else if (status !== 200 && status !== 204) {
            return blobToText(responseBlob).pipe(_observableMergeMap(_responseText => {
                return throwException('An unexpected server error occurred.', status, _responseText, _headers);
            }));
        }
        return _observableOf<void>(<any>null);
    }
    /**
     * TODO 设置感应距离和感应时间 单灯
     * @param input (optional)
     * @return Success
     */
     CreateSignalLimitByLight(input: SignalLimitByLightDto | null | undefined): Observable<void> {
        let url_ = this.baseUrl + '/Light/CreateSignalLimitByLight';
        url_ = url_.replace(/[?&]$/, '');
        const content_ = JSON.stringify(input);

        let options_: any = {
            body: content_,
            observe: 'response',
            responseType: 'blob',
            headers: new HttpHeaders({
                'Content-Type': 'application/json',
            })
        };

        return this.http.request('post', url_, options_).pipe(_observableMergeMap((response_: any) => {
            return this.processCreateSignalLimitByLight(response_);
        })).pipe(_observableCatch((response_: any) => {
            if (response_ instanceof HttpResponseBase) {
                try {
                    return this.processCreateSignalLimitByLight(<any>response_);
                } catch (e) {
                    return <Observable<void>><any>_observableThrow(e);
                }
            } else {
                return <Observable<void>><any>_observableThrow(response_);
            }
        }));
    }
    protected processCreateSignalLimitByLight(response: HttpResponseBase): Observable<any> {
        const status = response.status;
        const responseBlob =
            response instanceof HttpResponse ? response.body :
                (<any>response).error instanceof Blob ? (<any>response).error : undefined;

        let _headers: any = {}; if (response.headers) { for (let key of response.headers.keys()) { _headers[key] = response.headers.get(key); }}
        if (status === 200) {
            return blobToText(responseBlob).pipe(_observableMergeMap(_responseText => {
                // console.log(_responseText);
                // return _responseText;
                let result200: any = null;
                let resultData200 = _responseText === '' ? null : JSON.parse(_responseText, this.jsonParseReviver);
                // result200 = resultData200 ? ListResultDtoOfMarkerOrganizationUnitViewDto.fromJS(resultData200) : new ListResultDtoOfMarkerOrganizationUnitViewDto();
                return _observableOf(resultData200);
                // return _observableOf<void>(<any>null);
            }));
        } else if (status !== 200 && status !== 204) {
            return blobToText(responseBlob).pipe(_observableMergeMap(_responseText => {
                return throwException('An unexpected server error occurred.', status, _responseText, _headers);
            }));
        }
        return _observableOf<void>(<any>null);
    }
    /**
     * TODO 切换控制类型
     * @param input (optional)
     * @return Success
     */
    editControlType(input: object | null | undefined): Observable<void> {
        let url_ = this.baseUrl + '/LightControl/SwitchModeControl';
        url_ = url_.replace(/[?&]$/, '');
        const content_ = JSON.stringify(input);

        let options_: any = {
            body: content_,
            observe: 'response',
            responseType: 'blob',
            headers: new HttpHeaders({
                'Content-Type': 'application/json',
            })
        };

        return this.http.request('post', url_, options_).pipe(_observableMergeMap((response_: any) => {
            return this.processEditControlType(response_);
        })).pipe(_observableCatch((response_: any) => {
            if (response_ instanceof HttpResponseBase) {
                try {
                    return this.processEditControlType(<any>response_);
                } catch (e) {
                    return <Observable<void>><any>_observableThrow(e);
                }
            } else {
                return <Observable<void>><any>_observableThrow(response_);
            }
        }));
    }
    protected processEditControlType(response: HttpResponseBase): Observable<any> {
        const status = response.status;
        const responseBlob =
            response instanceof HttpResponse ? response.body :
                (<any>response).error instanceof Blob ? (<any>response).error : undefined;

        let _headers: any = {}; if (response.headers) { for (let key of response.headers.keys()) { _headers[key] = response.headers.get(key); }}
        if (status === 200) {
            return blobToText(responseBlob).pipe(_observableMergeMap(_responseText => {
                // console.log(_responseText);
                // return _responseText;
                let result200: any = null;
                let resultData200 = _responseText === '' ? null : JSON.parse(_responseText, this.jsonParseReviver);
                // result200 = resultData200 ? ListResultDtoOfMarkerOrganizationUnitViewDto.fromJS(resultData200) : new ListResultDtoOfMarkerOrganizationUnitViewDto();
                return _observableOf(resultData200);
                // return _observableOf<void>(<any>null);
            }));
        } else if (status !== 200 && status !== 204) {
            return blobToText(responseBlob).pipe(_observableMergeMap(_responseText => {
                return throwException('An unexpected server error occurred.', status, _responseText, _headers);
            }));
        }
        return _observableOf<void>(<any>null);
    }
     /**
     * TODO 控制所有灯的开关
     * @param input (optional)
     * @return Success
     */
    editControlAllLight(input: object | null | undefined): Observable<void> {
        let url_ = this.baseUrl + '/LightControl/OpenOrCloseAllLight';
        url_ = url_.replace(/[?&]$/, '');
        const content_ = JSON.stringify(input);

        let options_: any = {
            body: content_,
            observe: 'response',
            responseType: 'blob',
            headers: new HttpHeaders({
                'Content-Type': 'application/json',
            })
        };

        return this.http.request('post', url_, options_).pipe(_observableMergeMap((response_: any) => {
            return this.processEditControlAllLight(response_);
        })).pipe(_observableCatch((response_: any) => {
            if (response_ instanceof HttpResponseBase) {
                try {
                    return this.processEditControlAllLight(<any>response_);
                } catch (e) {
                    return <Observable<void>><any>_observableThrow(e);
                }
            } else {
                return <Observable<void>><any>_observableThrow(response_);
            }
        }));
    }
    protected processEditControlAllLight(response: HttpResponseBase): Observable<any> {
        const status = response.status;
        const responseBlob =
            response instanceof HttpResponse ? response.body :
                (<any>response).error instanceof Blob ? (<any>response).error : undefined;

        let _headers: any = {}; if (response.headers) { for (let key of response.headers.keys()) { _headers[key] = response.headers.get(key); }}
        if (status === 200) {
            return blobToText(responseBlob).pipe(_observableMergeMap(_responseText => {
                // console.log(_responseText);
                // return _responseText;
                let result200: any = null;
                let resultData200 = _responseText === '' ? null : JSON.parse(_responseText, this.jsonParseReviver);
                // result200 = resultData200 ? ListResultDtoOfMarkerOrganizationUnitViewDto.fromJS(resultData200) : new ListResultDtoOfMarkerOrganizationUnitViewDto();
                return _observableOf(resultData200);
                // return _observableOf<void>(<any>null);
            }));
        } else if (status !== 200 && status !== 204) {
            return blobToText(responseBlob).pipe(_observableMergeMap(_responseText => {
                return throwException('An unexpected server error occurred.', status, _responseText, _headers);
            }));
        }
        return _observableOf<void>(<any>null);
    }
    /**
     * @description 获取灯列表-首页用
     */
    getAllLightToHome(): Observable<void> {
        let url_ = this.baseUrl + '/Light/GetAll';
        // if (sorting !== undefined) {
        //     url_ += 'Sorting=' + encodeURIComponent('' + sorting) + '&';
        // }
        // if (skipCount !== undefined) {
        //     url_ += 'SkipCount=' + encodeURIComponent('' + skipCount) + '&';
        // }
        // if (maxResultCount !== undefined) {
        //     url_ += 'MaxResultCount=' + encodeURIComponent('' + maxResultCount) + '&';
        // }
        url_ = url_.replace(/[?&]$/, '');
        let options_: any = {
            observe: 'response',
            responseType: 'blob',
            headers: new HttpHeaders({
                'Content-Type': 'application/json',
                'Accept': 'application/json'
            })
        };
        return this.http.request('get', url_, options_).pipe(_observableMergeMap((response_: any) => {
            return this.processGetAllLightToHome(response_);
        })).pipe(_observableCatch((response_: any) => {
            if (response_ instanceof HttpResponseBase) {
                try {
                    return this.processGetAllLightToHome(<any>response_);
                } catch (e) {
                    return <Observable<void>><any>_observableThrow(e);
                }
            } else {
                return <Observable<void>><any>_observableThrow(response_);
            }
        }));
    }
    protected processGetAllLightToHome(response: HttpResponseBase): Observable<any> {
        const status = response.status;
        const responseBlob =
            response instanceof HttpResponse ? response.body :
                (<any>response).error instanceof Blob ? (<any>response).error : undefined;

        let _headers: any = {}; if (response.headers) { for (let key of response.headers.keys()) { _headers[key] = response.headers.get(key); }}
        if (status === 200) {
            return blobToText(responseBlob).pipe(_observableMergeMap(_responseText => {
                let result200: any = null;
                let resultData200 = _responseText === '' ? null : JSON.parse(_responseText, this.jsonParseReviver);
                // result200 = resultData200 ? ListResultDtoOfMarkerOrganizationUnitViewDto.fromJS(resultData200) : new ListResultDtoOfMarkerOrganizationUnitViewDto();
                return _observableOf(resultData200);
            }));
        } else if (status !== 200 && status !== 204) {
            return blobToText(responseBlob).pipe(_observableMergeMap(_responseText => {
                return throwException('An unexpected server error occurred.', status, _responseText, _headers);
            }));
        }
        return _observableOf<any>(<any>null);
    }
    /**
     * @description 根据车间id获取灯-首页用
     */
    getAllByDepartmentId(id: number | undefined): Observable<void> {
        let url_ = this.baseUrl + '/Light/GetAllByDepartmentId?';
        if (id !== undefined) {
            url_ += 'departmentId=' + encodeURIComponent('' + id) + '&';
        }
        url_ = url_.replace(/[?&]$/, '');
        let options_: any = {
            observe: 'response',
            responseType: 'blob',
            headers: new HttpHeaders({
                'Content-Type': 'application/json',
                'Accept': 'application/json'
            })
        };
        return this.http.request('get', url_, options_).pipe(_observableMergeMap((response_: any) => {
            return this.processGetAllByDepartmentId(response_);
        })).pipe(_observableCatch((response_: any) => {
            if (response_ instanceof HttpResponseBase) {
                try {
                    return this.processGetAllByDepartmentId(<any>response_);
                } catch (e) {
                    return <Observable<void>><any>_observableThrow(e);
                }
            } else {
                return <Observable<void>><any>_observableThrow(response_);
            }
        }));
    }
    protected processGetAllByDepartmentId(response: HttpResponseBase): Observable<any> {
        const status = response.status;
        const responseBlob =
            response instanceof HttpResponse ? response.body :
                (<any>response).error instanceof Blob ? (<any>response).error : undefined;

        let _headers: any = {}; if (response.headers) { for (let key of response.headers.keys()) { _headers[key] = response.headers.get(key); }}
        if (status === 200) {
            return blobToText(responseBlob).pipe(_observableMergeMap(_responseText => {
                let result200: any = null;
                let resultData200 = _responseText === '' ? null : JSON.parse(_responseText, this.jsonParseReviver);
                // result200 = resultData200 ? ListResultDtoOfMarkerOrganizationUnitViewDto.fromJS(resultData200) : new ListResultDtoOfMarkerOrganizationUnitViewDto();
                return _observableOf(resultData200);
            }));
        } else if (status !== 200 && status !== 204) {
            return blobToText(responseBlob).pipe(_observableMergeMap(_responseText => {
                return throwException('An unexpected server error occurred.', status, _responseText, _headers);
            }));
        }
        return _observableOf<any>(<any>null);
    }
    /**
     * @description 根据车间id获取灯-首页用
     */
    getLightStatic(): Observable<void> {
        let url_ = this.baseUrl + '/Light/GetOnlineLightAndControlTable?';
        let options_: any = {
            observe: 'response',
            responseType: 'blob',
            headers: new HttpHeaders({
                'Content-Type': 'application/json',
                'Accept': 'application/json'
            })
        };
        return this.http.request('get', url_, options_).pipe(_observableMergeMap((response_: any) => {
            return this.processGetLightStatic(response_);
        })).pipe(_observableCatch((response_: any) => {
            if (response_ instanceof HttpResponseBase) {
                try {
                    return this.processGetLightStatic(<any>response_);
                } catch (e) {
                    return <Observable<void>><any>_observableThrow(e);
                }
            } else {
                return <Observable<void>><any>_observableThrow(response_);
            }
        }));
    }
    protected processGetLightStatic(response: HttpResponseBase): Observable<any> {
        const status = response.status;
        const responseBlob =
            response instanceof HttpResponse ? response.body :
                (<any>response).error instanceof Blob ? (<any>response).error : undefined;

        let _headers: any = {}; if (response.headers) { for (let key of response.headers.keys()) { _headers[key] = response.headers.get(key); }}
        if (status === 200) {
            return blobToText(responseBlob).pipe(_observableMergeMap(_responseText => {
                let result200: any = null;
                let resultData200 = _responseText === '' ? null : JSON.parse(_responseText, this.jsonParseReviver);
                // result200 = resultData200 ? ListResultDtoOfMarkerOrganizationUnitViewDto.fromJS(resultData200) : new ListResultDtoOfMarkerOrganizationUnitViewDto();
                return _observableOf(resultData200);
            }));
        } else if (status !== 200 && status !== 204) {
            return blobToText(responseBlob).pipe(_observableMergeMap(_responseText => {
                return throwException('An unexpected server error occurred.', status, _responseText, _headers);
            }));
        }
        return _observableOf<any>(<any>null);
    }

    /**
     * TODO 新增/编辑
     */
    createOrEdit(input: CreateOrEditLightDto | null | undefined): Observable<void> {
        let url_ = this.baseUrl + '/Light/CreateOrEdit?';
        url_ = url_.replace(/[?&]$/, '');

        const content_ = JSON.stringify(input);

        let options_: any = {
            body: content_,
            observe: 'response',
            responseType: 'blob',
            headers: new HttpHeaders({
                'Content-Type': 'application/json',
            })
        };

        return this.http.request('post', url_, options_).pipe(_observableMergeMap((response_: any) => {
            return this.processCreateOrEdit(response_);
        })).pipe(_observableCatch((response_: any) => {
            if (response_ instanceof HttpResponseBase) {
                try {
                    return this.processCreateOrEdit(<any>response_);
                } catch (e) {
                    return <Observable<void>><any>_observableThrow(e);
                }
            } else {
                return <Observable<void>><any>_observableThrow(response_);
            }
        }));
    }

    protected processCreateOrEdit(response: HttpResponseBase): Observable<void> {
        const status = response.status;
        const responseBlob =
            response instanceof HttpResponse ? response.body :
                (<any>response).error instanceof Blob ? (<any>response).error : undefined;

        let _headers: any = {}; if (response.headers) { for (let key of response.headers.keys()) { _headers[key] = response.headers.get(key); }}
        if (status === 200) {
            return blobToText(responseBlob).pipe(_observableMergeMap(_responseText => {
                return _observableOf<void>(<any>null);
            }));
        } else if (status !== 200 && status !== 204) {
            return blobToText(responseBlob).pipe(_observableMergeMap(_responseText => {
                return throwException('An unexpected server error occurred.', status, _responseText, _headers);
            }));
        }
        return _observableOf<void>(<any>null);
    }

    /**
     * @param id (optional)
     * @return Success
     */
    getLightById(id: number | null | undefined): Observable<GetLightByIdOutput> {
        let url_ = this.baseUrl + '/Light/GetLightForId?';
        if (id !== undefined) {
            url_ += 'Id=' + encodeURIComponent('' + id) + '&';
        }
        url_ = url_.replace(/[?&]$/, '');

        let options_: any = {
            observe: 'response',
            responseType: 'blob',
            headers: new HttpHeaders({
                'Accept': 'application/json'
            })
        };

        return this.http.request('get', url_, options_).pipe(_observableMergeMap((response_: any) => {
            return this.processGetLightById(response_);
        })).pipe(_observableCatch((response_: any) => {
            if (response_ instanceof HttpResponseBase) {
                try {
                    return this.processGetLightById(<any>response_);
                } catch (e) {
                    return <Observable<GetLightByIdOutput>><any>_observableThrow(e);
                }
            } else {
                return <Observable<GetLightByIdOutput>><any>_observableThrow(response_);
            }
        }));
    }

    protected processGetLightById(response: HttpResponseBase): Observable<GetLightByIdOutput> {
        const status = response.status;
        const responseBlob =
            response instanceof HttpResponse ? response.body :
                (<any>response).error instanceof Blob ? (<any>response).error : undefined;

        let _headers: any = {}; if (response.headers) { for (let key of response.headers.keys()) { _headers[key] = response.headers.get(key); }}
        if (status === 200) {
            return blobToText(responseBlob).pipe(_observableMergeMap(_responseText => {
                let result200: any = null;
                let resultData200 = _responseText === '' ? null : JSON.parse(_responseText, this.jsonParseReviver);
                result200 = resultData200 ? GetLightByIdOutput.fromJS(resultData200) : new GetLightByIdOutput();
                return _observableOf(result200);
            }));
        } else if (status !== 200 && status !== 204) {
            return blobToText(responseBlob).pipe(_observableMergeMap(_responseText => {
                return throwException('An unexpected server error occurred.', status, _responseText, _headers);
            }));
        }
        return _observableOf<GetLightByIdOutput>(<any>null);
    }
    /**
     * @description 删除
     */
     delete(id: number | undefined): Observable<void> {
        let url_ = this.baseUrl + '/Light/Delete?';
        if (id !== undefined) {
            url_ += 'Id=' + encodeURIComponent('' + id) + '&';
        }
        url_ = url_.replace(/[?&]$/, '');
        let options_: any = {
            observe: 'response',
            responseType: 'blob',
            headers: new HttpHeaders({
                'Content-Type': 'application/json',
                'Accept': 'application/json'
            })
        };
        return this.http.request('delete', url_, options_).pipe(_observableMergeMap((response_: any) => {
            return this.processCreateOrEdit(response_);
        })).pipe(_observableCatch((response_: any) => {
            if (response_ instanceof HttpResponseBase) {
                try {
                    return this.processCreateOrEdit(<any>response_);
                } catch (e) {
                    return <Observable<void>><any>_observableThrow(e);
                }
            } else {
                return <Observable<void>><any>_observableThrow(response_);
            }
        }));
    }

    /**
     * TODO 同步时间
     * @param input (optional)
     * @return Success
     */
    timeControl(controlTableAddress: string | undefined,linkNumber: number | undefined,lightMac: string | undefined): Observable<void> {
        let url_ = this.baseUrl + '/LightControl/TimeControlByXiaoBaoDang?';
        if (controlTableAddress !== undefined) {
            url_ += 'ControlTableAddress=' + encodeURIComponent('' + controlTableAddress) + '&';
        }
        if (linkNumber !== undefined) {
            url_ += 'LinkNumber=' + encodeURIComponent('' + linkNumber) + '&';
        }
        if (lightMac !== undefined) {
            url_ += 'LightMac=' + encodeURIComponent('' + lightMac) + '&';
        }
         url_ = url_.replace(/[?&]$/, '');
        // const content_ = JSON.stringify();

        let options_: any = {
            observe: 'response',
            responseType: 'blob',
            headers: new HttpHeaders({
                'Content-Type': 'application/json',
            })
        };

        return this.http.request('post', url_, options_).pipe(_observableMergeMap((response_: any) => {
            return this.processTimeControl(response_);
        })).pipe(_observableCatch((response_: any) => {
            if (response_ instanceof HttpResponseBase) {
                try {
                    return this.processTimeControl(<any>response_);
                } catch (e) {
                    return <Observable<void>><any>_observableThrow(e);
                }
            } else {
                return <Observable<void>><any>_observableThrow(response_);
            }
        }));
    }
    protected processTimeControl(response: HttpResponseBase): Observable<void> {
        const status = response.status;
        const responseBlob =
            response instanceof HttpResponse ? response.body :
                (<any>response).error instanceof Blob ? (<any>response).error : undefined;

        let _headers: any = {}; if (response.headers) { for (let key of response.headers.keys()) { _headers[key] = response.headers.get(key); }}
        if (status === 200) {
            return blobToText(responseBlob).pipe(_observableMergeMap(_responseText => {
                return _observableOf<void>(<any>null);
            }));
        } else if (status !== 200 && status !== 204) {
            return blobToText(responseBlob).pipe(_observableMergeMap(_responseText => {
                return throwException('An unexpected server error occurred.', status, _responseText, _headers);
            }));
        }
        return _observableOf<void>(<any>null);
    }
    /**
     * TODO 绑定时控
     * @param input (optional)
     * @return Success
     */
    setTimeControl(input: object | null | undefined): Observable<void> {
        let url_ = this.baseUrl + '/Light/CreateLightTimeControl';
        // url_ = url_.replace(/[?&]$/, '');
        const content_ = JSON.stringify(input);

        let options_: any = {
            body: content_,
            observe: 'response',
            responseType: 'blob',
            headers: new HttpHeaders({
                'Content-Type': 'application/json',
            })
        };

        return this.http.request('post', url_, options_).pipe(_observableMergeMap((response_: any) => {
            return this.processEditControlType(response_);
        })).pipe(_observableCatch((response_: any) => {
            if (response_ instanceof HttpResponseBase) {
                try {
                    return this.processEditControlType(<any>response_);
                } catch (e) {
                    return <Observable<void>><any>_observableThrow(e);
                }
            } else {
                return <Observable<void>><any>_observableThrow(response_);
            }
        }));
    }
    /**
     * TODO 绑定时控 给所有设置过该时控灯
     * @param input (optional)
     * @return Success
     */
 setTimeControlAllLight(input: object | null | undefined): Observable<void> {
    let url_ = this.baseUrl + '/Light/CreateLightTimeControlByTimeControlId';
    // url_ = url_.replace(/[?&]$/, '');
    const content_ = JSON.stringify(input);

    let options_: any = {
        body: content_,
        observe: 'response',
        responseType: 'blob',
        headers: new HttpHeaders({
            'Content-Type': 'application/json',
        })
    };

    return this.http.request('post', url_, options_).pipe(_observableMergeMap((response_: any) => {
        return this.processEditControlType(response_);
    })).pipe(_observableCatch((response_: any) => {
        if (response_ instanceof HttpResponseBase) {
            try {
                return this.processEditControlType(<any>response_);
            } catch (e) {
                return <Observable<void>><any>_observableThrow(e);
            }
        } else {
            return <Observable<void>><any>_observableThrow(response_);
        }
    }));
}
    /**
     * TODO 搜索灯具
     * @param name
     */
    getAllByLightName(name: string | undefined): Observable<void> {
        let url_ = this.baseUrl + '/Light/GetAllByLightName?';
        if (name !== undefined) {
            url_ += 'LightName=' + encodeURIComponent('' + name) + '&';
        }
        url_ = url_.replace(/[?&]$/, '');
        let options_: any = {
            observe: 'response',
            responseType: 'blob',
            headers: new HttpHeaders({
                'Content-Type': 'application/json',
                'Accept': 'application/json'
            })
        };
        return this.http.request('get', url_, options_).pipe(_observableMergeMap((response_: any) => {
            return this.processGetAllByDepartmentId(response_);
        })).pipe(_observableCatch((response_: any) => {
            if (response_ instanceof HttpResponseBase) {
                try {
                    return this.processGetAllByDepartmentId(<any>response_);
                } catch (e) {
                    return <Observable<void>><any>_observableThrow(e);
                }
            } else {
                return <Observable<void>><any>_observableThrow(response_);
            }
        }));
    }
}

export class ServicesControlService {
    private http: HttpClient;
    private baseUrl: string;
    protected jsonParseReviver: ((key: string, value: any) => any) | undefined = undefined;

    constructor(@Inject(HttpClient) http: HttpClient, @Optional()  @Inject(API_BASE_URL) baseUrl?: string) {
        this.http = http;
        this.baseUrl = AppConsts.lightServiceBaseUrl + '/api/services/app';
    }
    /**
     * @description 获取控台列表
     */
    getAll(allControlTableStatus: number | null | undefined,skipCount: number | null | undefined, maxResultCount: number | null | undefined): Observable<void> {
        let url_ = this.baseUrl + '/ControlTable/GetAll?';
        if (allControlTableStatus !== undefined) {
            url_ += 'AllControlTableStatus=' + encodeURIComponent('' + allControlTableStatus) + '&';
        }
        if (skipCount !== undefined) {
            url_ += 'SkipCount=' + encodeURIComponent('' + skipCount) + '&';
        }
        if (maxResultCount !== undefined) {
            url_ += 'MaxResultCount=' + encodeURIComponent('' + maxResultCount) + '&';
        }
        url_ = url_.replace(/[?&]$/, '');
        let options_: any = {
            observe: 'response',
            responseType: 'blob',
            headers: new HttpHeaders({
                'Content-Type': 'application/json',
                'Accept': 'application/json'
            })
        };
        return this.http.request('get', url_, options_).pipe(_observableMergeMap((response_: any) => {
            return this.processGetControlTable(response_);
        })).pipe(_observableCatch((response_: any) => {
            if (response_ instanceof HttpResponseBase) {
                try {
                    return this.processGetControlTable(<any>response_);
                } catch (e) {
                    return <Observable<void>><any>_observableThrow(e);
                }
            } else {
                return <Observable<void>><any>_observableThrow(response_);
            }
        }));
    }
    protected processGetControlTable(response: HttpResponseBase): Observable<any> {
        const status = response.status;
        const responseBlob =
            response instanceof HttpResponse ? response.body :
                (<any>response).error instanceof Blob ? (<any>response).error : undefined;

        let _headers: any = {}; if (response.headers) { for (let key of response.headers.keys()) { _headers[key] = response.headers.get(key); }}
        if (status === 200) {
            return blobToText(responseBlob).pipe(_observableMergeMap(_responseText => {
                let result200: any = null;
                let resultData200 = _responseText === '' ? null : JSON.parse(_responseText, this.jsonParseReviver);
                // result200 = resultData200 ? ListResultDtoOfMarkerOrganizationUnitViewDto.fromJS(resultData200) : new ListResultDtoOfMarkerOrganizationUnitViewDto();
                return _observableOf(resultData200);
            }));
        } else if (status !== 200 && status !== 204) {
            return blobToText(responseBlob).pipe(_observableMergeMap(_responseText => {
                return throwException('An unexpected server error occurred.', status, _responseText, _headers);
            }));
        }
        return _observableOf<any>(<any>null);
    }

    /**
     * @description 获取所有控台列表
     */
    getAllNoType(): Observable<void> {
        let url_ = this.baseUrl + '/ControlTable/GetAllList';
        let options_: any = {
            observe: 'response',
            responseType: 'blob',
            headers: new HttpHeaders({
                'Content-Type': 'application/json',
                'Accept': 'application/json'
            })
        };
        return this.http.request('get', url_, options_).pipe(_observableMergeMap((response_: any) => {
            return this.processGetControlTable(response_);
        })).pipe(_observableCatch((response_: any) => {
            if (response_ instanceof HttpResponseBase) {
                try {
                    return this.processGetControlTable(<any>response_);
                } catch (e) {
                    return <Observable<void>><any>_observableThrow(e);
                }
            } else {
                return <Observable<void>><any>_observableThrow(response_);
            }
        }));
    }

    /**
     * TODO 新增/编辑
     */
    createOrEdit(input: CreateOrEditControlDto | null | undefined): Observable<void> {
        let url_ = this.baseUrl + '/ControlTable/CreateOrEdit?';
        url_ = url_.replace(/[?&]$/, '');

        const content_ = JSON.stringify(input);

        let options_: any = {
            body: content_,
            observe: 'response',
            responseType: 'blob',
            headers: new HttpHeaders({
                'Content-Type': 'application/json',
            })
        };

        return this.http.request('post', url_, options_).pipe(_observableMergeMap((response_: any) => {
            return this.processCreateOrEdit(response_);
        })).pipe(_observableCatch((response_: any) => {
            if (response_ instanceof HttpResponseBase) {
                try {
                    return this.processCreateOrEdit(<any>response_);
                } catch (e) {
                    return <Observable<void>><any>_observableThrow(e);
                }
            } else {
                return <Observable<void>><any>_observableThrow(response_);
            }
        }));
    }

    protected processCreateOrEdit(response: HttpResponseBase): Observable<void> {
        const status = response.status;
        const responseBlob =
            response instanceof HttpResponse ? response.body :
                (<any>response).error instanceof Blob ? (<any>response).error : undefined;

        let _headers: any = {}; if (response.headers) { for (let key of response.headers.keys()) { _headers[key] = response.headers.get(key); }}
        if (status === 200) {
            return blobToText(responseBlob).pipe(_observableMergeMap(_responseText => {
                return _observableOf<void>(<any>null);
            }));
        } else if (status !== 200 && status !== 204) {
            return blobToText(responseBlob).pipe(_observableMergeMap(_responseText => {
                return throwException('An unexpected server error occurred.', status, _responseText, _headers);
            }));
        }
        return _observableOf<void>(<any>null);
    }
    /**
     * @param id (optional)
     * @return Success
     */
    getControlById(id: number | null | undefined): Observable<CreateOrEditControlDto> {
        let url_ = this.baseUrl + '/ControlTable/GetControlTableForView?';
        if (id !== undefined) {
            url_ += 'Id=' + encodeURIComponent('' + id) + '&';
        }
        url_ = url_.replace(/[?&]$/, '');

        let options_: any = {
            observe: 'response',
            responseType: 'blob',
            headers: new HttpHeaders({
                'Accept': 'application/json'
            })
        };

        return this.http.request('get', url_, options_).pipe(_observableMergeMap((response_: any) => {
            return this.processGetControlById(response_);
        })).pipe(_observableCatch((response_: any) => {
            if (response_ instanceof HttpResponseBase) {
                try {
                    return this.processGetControlById(<any>response_);
                } catch (e) {
                    return <Observable<CreateOrEditControlDto>><any>_observableThrow(e);
                }
            } else {
                return <Observable<CreateOrEditControlDto>><any>_observableThrow(response_);
            }
        }));
    }

    protected processGetControlById(response: HttpResponseBase): Observable<CreateOrEditControlDto> {
        const status = response.status;
        const responseBlob =
            response instanceof HttpResponse ? response.body :
                (<any>response).error instanceof Blob ? (<any>response).error : undefined;

        let _headers: any = {}; if (response.headers) { for (let key of response.headers.keys()) { _headers[key] = response.headers.get(key); }}
        if (status === 200) {
            return blobToText(responseBlob).pipe(_observableMergeMap(_responseText => {
                let result200: any = null;
                let resultData200 = _responseText === '' ? null : JSON.parse(_responseText, this.jsonParseReviver);
                result200 = resultData200 ? CreateOrEditControlDto.fromJS(resultData200) : new CreateOrEditControlDto();
                return _observableOf(result200);
            }));
        } else if (status !== 200 && status !== 204) {
            return blobToText(responseBlob).pipe(_observableMergeMap(_responseText => {
                return throwException('An unexpected server error occurred.', status, _responseText, _headers);
            }));
        }
        return _observableOf<CreateOrEditControlDto>(<any>null);
    }
}

export class CreateOrEditControlDto implements ICreateOrEditControlDto {
    id!: number | undefined;
    controlTableName!: string | undefined;
    controlTableAddress!: string | undefined;
    iP1!: string | undefined;
    port1!: string | undefined;
    iP2!: string | undefined;
    port2!: string | undefined;
    principal!: string | undefined;
    ip!: string | number;
    firmwareVersion!: string | undefined;
    networkNumber!: string | undefined;
    lMapId!: number | undefined;
    departMentId!: number | undefined;
    controlTablePosition!: string | undefined;
    channelNumber: string | undefined;
    transferMode: string | undefined;
    linkNumber: string | undefined;
    isOpenLinkNum: boolean | undefined;
    networkNumber2: string | undefined;
    channelNumber2: string | undefined;
    transferMode2: string | undefined;
    linkNumber2: string | undefined;
    isOpenLinkNum2: boolean | undefined;
    networkNumber3: string | undefined;
    channelNumber3: string | undefined;
    transferMode3: string | undefined;
    linkNumber3: string | undefined;
    isOpenLinkNum3: boolean | undefined;

    constructor(data?: ICreateOrEditControlDto) {
        if (data) {
            for (let property in data) {
                if (data.hasOwnProperty(property)) {
                    (<any>this)[property] = (<any>data)[property];
                }
            }
        }
    }

    init(data?: any) {
        if (data) {
            this.controlTableName = data['controlTableName'];
            this.id = data['id'];
            this.controlTableAddress = data['controlTableAddress'];
            this.iP1 = data['iP1'];
            this.port1 = data['port1'];
            this.iP2 = data['iP2'];
            this.port2 = data['port2'];
            this.principal = data['principal'];
            this.ip = data['ip'];
            this.firmwareVersion = data['firmwareVersion'];
            this.networkNumber = data['networkNumber'];
            this.lMapId = data['lMapId'];
            this.departMentId = data['departMentId'];
            this.controlTablePosition = data['controlTablePosition'];
            this.channelNumber  = data['channelNumber'];
            this.transferMode = data['transferMode'];
            this.linkNumber = data['linkNumber'];
            this.isOpenLinkNum = data['isOpenLinkNum'];
            this.networkNumber2 = data['networkNumber2'];
            this.channelNumber2 = data['channelNumber2'];
            this.transferMode2 = data['transferMode2'];
            this.linkNumber2 = data['linkNumber2'];
            this.isOpenLinkNum2 = data['isOpenLinkNum2'];
            this.networkNumber3 = data['networkNumber3'];
            this.channelNumber3 = data['channelNumber3'];
            this.transferMode3 = data['transferMode3'];
            this.linkNumber3 = data['linkNumber3'];
            this.isOpenLinkNum3 = data['isOpenLinkNum3'];
        }
    }

    static fromJS(data: any): CreateOrEditControlDto {
        data = typeof data === 'object' ? data : {};
        let result = new CreateOrEditControlDto();
        result.init(data);
        return result;
    }

    toJSON(data?: any) {
        data = typeof data === 'object' ? data : {};
        data['controlTableName'] = this.controlTableName;
        data['id'] = this.id;
        data['controlTableAddress'] = this.controlTableAddress;
        data['iP1'] = this.iP1;
        data['port1'] = this.port1;
        data['iP2'] = this.iP2;
        data['port2'] = this.port2;
        data['principal'] = this.principal;
        data['ip'] = this.ip;
        data['firmwareVersion'] = this.firmwareVersion;
        data['networkNumber'] = this.networkNumber;
        data['lMapId'] = this.lMapId;
        data['departMentId'] = this.departMentId;
        data['controlTablePosition'] = this.controlTablePosition;
        data['channelNumber'] = this.channelNumber;
        data['transferMode'] = this.transferMode;
        data['linkNumber'] =  this.linkNumber;
        data['isOpenLinkNum'] =  this.isOpenLinkNum;
        data['networkNumber2'] = this.networkNumber2;
        data['channelNumber2'] = this.channelNumber2;
        data['transferMode2'] = this.transferMode2;
        data['linkNumber2'] = this.linkNumber2;
        data['isOpenLinkNum2'] = this.isOpenLinkNum2;
        data['networkNumber3'] = this.networkNumber3;
        data['channelNumber3'] = this.channelNumber3;
        data['transferMode3'] = this.transferMode3;
        data['linkNumber3'] = this.linkNumber3;
        data['isOpenLinkNum3'] = this.isOpenLinkNum3;
        return data;
    }
}

export interface ICreateOrEditControlDto {
    id: number | undefined;
    controlTableName: string | undefined;
    controlTableAddress: string | undefined;
    iP1: string | undefined;
    port1: string | undefined;
    iP2: string | undefined;
    port2: string | undefined;
    principal: string | undefined;
    ip: string | number;
    firmwareVersion: string | undefined;
    networkNumber: string | undefined;
    lMapId: number | undefined;
    departMentId: number | undefined;
    controlTablePosition: string | undefined;
    channelNumber: string | undefined;
    transferMode: string | undefined;
    linkNumber: string | undefined;
    isOpenLinkNum: boolean | undefined;
    networkNumber2: string | undefined;
    channelNumber2: string | undefined;
    transferMode2: string | undefined;
    linkNumber2: string | undefined;
    isOpenLinkNum2: boolean | undefined;
    networkNumber3: string | undefined;
    channelNumber3: string | undefined;
    transferMode3: string | undefined;
    linkNumber3: string | undefined;
    isOpenLinkNum3: boolean | undefined;
}

export class CreateOrEditLightDto implements ICreateOrEditLightDto {
    id!: number | undefined;
    tenantId!: number | undefined;
    lightAddress!: string | undefined;
    controlTableId!: number | undefined;
    lightName!: string | undefined;
    lightPosition!: string | undefined;
    lMapId!: number | undefined;
    netWorkNumber!: number | undefined;
    linkNumber!: number | undefined;
    channelNumber!: number | undefined;
    transferMode!: number | undefined;
    lightHeight!: number | undefined;

    constructor(data?: ICreateOrEditLightDto) {
        if (data) {
            for (let property in data) {
                if (data.hasOwnProperty(property)) {
                    (<any>this)[property] = (<any>data)[property];
                }
            }
        }
    }

    init(data?: any) {
        if (data) {
            this.tenantId = data['tenantId'];
            this.id = data['id'];
            this.lightAddress = data['lightAddress'];
            this.controlTableId = data['controlTableId'];
            this.lightName = data['lightName'];
            this.lightPosition = data['lightPosition'];
            this.lMapId = data['lMapId'];
            this.netWorkNumber = data['netWorkNumber'];
            this.linkNumber = data['linkNumber'];
            this.channelNumber = data['channelNumber'];
            this.transferMode = data['transferMode'];
            this.lightHeight=data['lightHeight'];
        }
    }

    static fromJS(data: any): CreateOrEditLightDto {
        data = typeof data === 'object' ? data : {};
        let result = new CreateOrEditLightDto();
        result.init(data);
        return result;
    }

    toJSON(data?: any) {
        data = typeof data === 'object' ? data : {};
        data['lightAddress'] = this.lightAddress;
        data['id'] = this.id;
        data['controlTableId'] = this.controlTableId;
        data['lightName'] = this.lightName;
        data['lightPosition'] = this.lightPosition;
        data['lMapId'] = this.lMapId;
        data['tenantId'] = this.tenantId;
        data['netWorkNumber'] = this.netWorkNumber;
        data['linkNumber'] = this.linkNumber;
        data['channelNumber'] = this.channelNumber;
        data['transferMode'] = this.transferMode;
        data['lightHeight']=this.lightHeight;
        return data;
    }
}
export interface ISignalLimitDto {
    Distance: number | undefined;
    MinuteInfo: number | undefined;
}

export class SignalLimitDto implements ISignalLimitDto {
    Distance: number | undefined;
    MinuteInfo: number | undefined;

    constructor(data?: ISignalLimitDto) {
        if (data) {
            for (let property in data) {
                if (data.hasOwnProperty(property)) {
                    (<any>this)[property] = (<any>data)[property];
                }
            }
        }
    }

    init(data?: any) {
        if (data) {
            this.Distance = data['Distance'];
            this.MinuteInfo = data['MinuteInfo'];            
        }
    }

    static fromJS(data: any): SignalLimitDto {
        data = typeof data === 'object' ? data : {};
        let result = new SignalLimitDto();
        result.init(data);
        return result;
    }

    toJSON(data?: any) {
        data = typeof data === 'object' ? data : {};
        data['Distance'] = this.Distance;
        data['MinuteInfo'] = this.MinuteInfo;       
        return data;
    }
}
export interface ISignalLimitByLightDto {
    LightMac: string | undefined;
    Distance: number | undefined;
    MinuteInfo: number | undefined;
}

export class SignalLimitByLightDto implements ISignalLimitByLightDto {
    LightMac: string | undefined;
    Distance: number | undefined;
    MinuteInfo: number | undefined;

    constructor(data?: ISignalLimitByLightDto) {
        if (data) {
            for (let property in data) {
                if (data.hasOwnProperty(property)) {
                    (<any>this)[property] = (<any>data)[property];
                }
            }
        }
    }

    init(data?: any) {
        if (data) {
            this.Distance = data['Distance'];
            this.MinuteInfo = data['MinuteInfo'];   
            this.LightMac=data['LightMac'];         
        }
    }

    static fromJS(data: any): SignalLimitDto {
        data = typeof data === 'object' ? data : {};
        let result = new SignalLimitDto();
        result.init(data);
        return result;
    }

    toJSON(data?: any) {
        data = typeof data === 'object' ? data : {};
        data['Distance'] = this.Distance;
        data['MinuteInfo'] = this.MinuteInfo;  
        data['LightMac'] = this.LightMac;       
        return data;
    }
}
export interface ICreateOrEditLightDto {
    id: number | undefined;
    tenantId: number | undefined;
    lightAddress: string | undefined;
    controlTableId: number | undefined;
    lightName: string | undefined;
    lightPosition: string | undefined;
    lMapId: number | undefined;
    netWorkNumber: number | undefined;
    linkNumber: number | undefined;
    channelNumber: number | undefined;
    transferMode: number | undefined;
    lightHeight: number | undefined;
}

export interface IGetLightByIdOutput {
    data: CreateOrEditLightDto | undefined;
}

export class GetLightByIdOutput implements IGetLightByIdOutput {
    data: CreateOrEditLightDto | undefined;

    constructor(data?: IGetLightByIdOutput) {
        if (data) {
            for (let property in data) {
                if (data.hasOwnProperty(property)) {
                    (<any>this)[property] = (<any>data)[property];
                }
            }
        }
    }

    init(data?: any) {
        if (data) {
            this.data = data ? CreateOrEditLightDto.fromJS(data) : <any>undefined;
        }
    }

    static fromJS(data: any): GetLightByIdOutput {
        data = typeof data === 'object' ? data : {};
        let result = new GetLightByIdOutput();
        result.init(data);
        return result;
    }

    toJSON(data?: any) {
        data = typeof data === 'object' ? data : {};
        data['data'] = this.data ? this.data.toJSON() : <any>undefined;
        return data;
    }
}

export class ServicesTimeControlService {
    private http: HttpClient;
    private baseUrl: string;
    protected jsonParseReviver: ((key: string, value: any) => any) | undefined = undefined;

    constructor(@Inject(HttpClient) http: HttpClient, @Optional()  @Inject(API_BASE_URL) baseUrl?: string) {
        this.http = http;
        this.baseUrl = AppConsts.lightServiceBaseUrl + '/api/services/app';
    }

    /**
     * @description 获取时控列表
     */
    getAll(skipCount: number | null | undefined, maxResultCount: number | null | undefined): Observable<void> {
        let url_ = this.baseUrl + '/TimeControl/GetAll?';
        if (skipCount !== undefined) {
            url_ += 'SkipCount=' + encodeURIComponent('' + skipCount) + '&';
        }
        if (maxResultCount !== undefined) {
            url_ += 'MaxResultCount=' + encodeURIComponent('' + maxResultCount) + '&';
        }
        url_ = url_.replace(/[?&]$/, '');
        let options_: any = {
            observe: 'response',
            responseType: 'blob',
            headers: new HttpHeaders({
                'Content-Type': 'application/json',
                'Accept': 'application/json'
            })
        };
        return this.http.request('get', url_, options_).pipe(_observableMergeMap((response_: any) => {
            return this.processGetAllTable(response_);
        })).pipe(_observableCatch((response_: any) => {
            if (response_ instanceof HttpResponseBase) {
                try {
                    return this.processGetAllTable(<any>response_);
                } catch (e) {
                    return <Observable<void>><any>_observableThrow(e);
                }
            } else {
                return <Observable<void>><any>_observableThrow(response_);
            }
        }));
    }
    protected processGetAllTable(response: HttpResponseBase): Observable<any> {
        const status = response.status;
        const responseBlob =
            response instanceof HttpResponse ? response.body :
                (<any>response).error instanceof Blob ? (<any>response).error : undefined;

        let _headers: any = {}; if (response.headers) { for (let key of response.headers.keys()) { _headers[key] = response.headers.get(key); }}
        if (status === 200) {
            return blobToText(responseBlob).pipe(_observableMergeMap(_responseText => {
                let result200: any = null;
                let resultData200 = _responseText === '' ? null : JSON.parse(_responseText, this.jsonParseReviver);
                // result200 = resultData200 ? ListResultDtoOfMarkerOrganizationUnitViewDto.fromJS(resultData200) : new ListResultDtoOfMarkerOrganizationUnitViewDto();
                return _observableOf(resultData200);
            }));
        } else if (status !== 200 && status !== 204) {
            return blobToText(responseBlob).pipe(_observableMergeMap(_responseText => {
                return throwException('An unexpected server error occurred.', status, _responseText, _headers);
            }));
        }
        return _observableOf<any>(<any>null);
    }
    getAllByNoPage(): Observable<void> {
        let url_ = this.baseUrl + '/TimeControl/GetAllByNoPage';
        let options_: any = {
            observe: 'response',
            responseType: 'blob',
            headers: new HttpHeaders({
                'Content-Type': 'application/json',
                'Accept': 'application/json'
            })
        };
        return this.http.request('get', url_, options_).pipe(_observableMergeMap((response_: any) => {
            return this.processGetAllTable(response_);
        })).pipe(_observableCatch((response_: any) => {
            if (response_ instanceof HttpResponseBase) {
                try {
                    return this.processGetAllTable(<any>response_);
                } catch (e) {
                    return <Observable<void>><any>_observableThrow(e);
                }
            } else {
                return <Observable<void>><any>_observableThrow(response_);
            }
        }));
    }

    /**
     * TODO 新增/编辑
     */
    createOrEdit(input: CreateOrEditTimeDto | null | undefined): Observable<void> {
        let url_ = this.baseUrl + '/TimeControl/CreateOrEdit';

        let options_: any = {
            body: JSON.stringify(input),
            observe: 'response',
            responseType: 'blob',
            headers: new HttpHeaders({
                'Content-Type': 'application/json',
            })
        };

        return this.http.request('post', url_, options_).pipe(_observableMergeMap((response_: any) => {
            return this.processCreateOrEdit(response_);
        })).pipe(_observableCatch((response_: any) => {
            if (response_ instanceof HttpResponseBase) {
                try {
                    return this.processCreateOrEdit(<any>response_);
                } catch (e) {
                    return <Observable<void>><any>_observableThrow(e);
                }
            } else {
                return <Observable<void>><any>_observableThrow(response_);
            }
        }));
    }

    protected processCreateOrEdit(response: HttpResponseBase): Observable<void> {
        const status = response.status;
        const responseBlob =
            response instanceof HttpResponse ? response.body :
                (<any>response).error instanceof Blob ? (<any>response).error : undefined;

        let _headers: any = {}; if (response.headers) { for (let key of response.headers.keys()) { _headers[key] = response.headers.get(key); }}
        if (status === 200) {
            return blobToText(responseBlob).pipe(_observableMergeMap(_responseText => {
                return _observableOf<void>(<any>null);
            }));
        } else if (status !== 200 && status !== 204) {
            return blobToText(responseBlob).pipe(_observableMergeMap(_responseText => {
                return throwException('An unexpected server error occurred.', status, _responseText, _headers);
            }));
        }
        return _observableOf<void>(<any>null);
    }

    /**
     * @description 详情
     */
    getDetail(id: number | undefined): Observable<void> {
        let url_ = this.baseUrl + '/TimeControl/GetTimeControlForView?';
        if (id !== undefined) {
            url_ += 'id=' + encodeURIComponent('' + id) + '&';
        }
        url_ = url_.replace(/[?&]$/, '');
        let options_: any = {
            observe: 'response',
            responseType: 'blob',
            headers: new HttpHeaders({
                'Content-Type': 'application/json',
                'Accept': 'application/json'
            })
        };
        return this.http.request('get', url_, options_).pipe(_observableMergeMap((response_: any) => {
            return this.processGetDetail(response_);
        })).pipe(_observableCatch((response_: any) => {
            if (response_ instanceof HttpResponseBase) {
                try {
                    return this.processGetDetail(<any>response_);
                } catch (e) {
                    return <Observable<void>><any>_observableThrow(e);
                }
            } else {
                return <Observable<void>><any>_observableThrow(response_);
            }
        }));
    }
    protected processGetDetail(response: HttpResponseBase): Observable<any> {
        const status = response.status;
        const responseBlob =
            response instanceof HttpResponse ? response.body :
                (<any>response).error instanceof Blob ? (<any>response).error : undefined;

        let _headers: any = {}; if (response.headers) { for (let key of response.headers.keys()) { _headers[key] = response.headers.get(key); }}
        if (status === 200) {
            return blobToText(responseBlob).pipe(_observableMergeMap(_responseText => {
                let result200: any = null;
                let resultData200 = _responseText === '' ? null : JSON.parse(_responseText, this.jsonParseReviver);
                // result200 = resultData200 ? ListResultDtoOfMarkerOrganizationUnitViewDto.fromJS(resultData200) : new ListResultDtoOfMarkerOrganizationUnitViewDto();
                return _observableOf(resultData200);
            }));
        } else if (status !== 200 && status !== 204) {
            return blobToText(responseBlob).pipe(_observableMergeMap(_responseText => {
                return throwException('An unexpected server error occurred.', status, _responseText, _headers);
            }));
        }
        return _observableOf<any>(<any>null);
    }
    /**
     * @description 删除
     */
    delete(id: number | undefined): Observable<void> {
        let url_ = this.baseUrl + '/TimeControl/Delete?';
        if (id !== undefined) {
            url_ += 'Id=' + encodeURIComponent('' + id) + '&';
        }
        url_ = url_.replace(/[?&]$/, '');
        let options_: any = {
            observe: 'response',
            responseType: 'blob',
            headers: new HttpHeaders({
                'Content-Type': 'application/json',
                'Accept': 'application/json'
            })
        };
        return this.http.request('delete', url_, options_).pipe(_observableMergeMap((response_: any) => {
            return this.processCreateOrEdit(response_);
        })).pipe(_observableCatch((response_: any) => {
            if (response_ instanceof HttpResponseBase) {
                try {
                    return this.processCreateOrEdit(<any>response_);
                } catch (e) {
                    return <Observable<void>><any>_observableThrow(e);
                }
            } else {
                return <Observable<void>><any>_observableThrow(response_);
            }
        }));
    }
}
export class ServicesSeasonSettingService {
    private http: HttpClient;
    private baseUrl: string;
    protected jsonParseReviver: ((key: string, value: any) => any) | undefined = undefined;

    constructor(@Inject(HttpClient) http: HttpClient, @Optional()  @Inject(API_BASE_URL) baseUrl?: string) {
        this.http = http;
        this.baseUrl = AppConsts.lightServiceBaseUrl + '/api/services/app';
    }

    /**
     * @description 获取季节设定列表
     */
    getAll(skipCount: number | null | undefined, maxResultCount: number | null | undefined): Observable<void> {
        let url_ = this.baseUrl + '/SeasonSetting/GetAll?';
        if (skipCount !== undefined) {
            url_ += 'SkipCount=' + encodeURIComponent('' + skipCount) + '&';
        }
        if (maxResultCount !== undefined) {
            url_ += 'MaxResultCount=' + encodeURIComponent('' + maxResultCount) + '&';
        }
        url_ = url_.replace(/[?&]$/, '');
        let options_: any = {
            observe: 'response',
            responseType: 'blob',
            headers: new HttpHeaders({
                'Content-Type': 'application/json',
                'Accept': 'application/json'
            })
        };
        return this.http.request('get', url_, options_).pipe(_observableMergeMap((response_: any) => {
            return this.processGetAllTable(response_);
        })).pipe(_observableCatch((response_: any) => {
            if (response_ instanceof HttpResponseBase) {
                try {
                    return this.processGetAllTable(<any>response_);
                } catch (e) {
                    return <Observable<void>><any>_observableThrow(e);
                }
            } else {
                return <Observable<void>><any>_observableThrow(response_);
            }
        }));
    }
    protected processGetAllTable(response: HttpResponseBase): Observable<any> {
        const status = response.status;
        const responseBlob =
            response instanceof HttpResponse ? response.body :
                (<any>response).error instanceof Blob ? (<any>response).error : undefined;

        let _headers: any = {}; if (response.headers) { for (let key of response.headers.keys()) { _headers[key] = response.headers.get(key); }}
        if (status === 200) {
            return blobToText(responseBlob).pipe(_observableMergeMap(_responseText => {
                let result200: any = null;
                let resultData200 = _responseText === '' ? null : JSON.parse(_responseText, this.jsonParseReviver);
                // result200 = resultData200 ? ListResultDtoOfMarkerOrganizationUnitViewDto.fromJS(resultData200) : new ListResultDtoOfMarkerOrganizationUnitViewDto();
                return _observableOf(resultData200);
            }));
        } else if (status !== 200 && status !== 204) {
            return blobToText(responseBlob).pipe(_observableMergeMap(_responseText => {
                return throwException('An unexpected server error occurred.', status, _responseText, _headers);
            }));
        }
        return _observableOf<any>(<any>null);
    }
    getAllByNoPage(): Observable<void> {
        let url_ = this.baseUrl + '/SeasonSetting/GetAllByNoPage';
        let options_: any = {
            observe: 'response',
            responseType: 'blob',
            headers: new HttpHeaders({
                'Content-Type': 'application/json',
                'Accept': 'application/json'
            })
        };
        return this.http.request('get', url_, options_).pipe(_observableMergeMap((response_: any) => {
            return this.processGetAllTable(response_);
        })).pipe(_observableCatch((response_: any) => {
            if (response_ instanceof HttpResponseBase) {
                try {
                    return this.processGetAllTable(<any>response_);
                } catch (e) {
                    return <Observable<void>><any>_observableThrow(e);
                }
            } else {
                return <Observable<void>><any>_observableThrow(response_);
            }
        }));
    }

    /**
     * TODO 新增/编辑
     */
    createOrEdit(input: CreateOrEditTimeDto | null | undefined): Observable<void> {
        let url_ = this.baseUrl + '/SeasonSetting/CreateOrEdit';

        let options_: any = {
            body: JSON.stringify(input),
            observe: 'response',
            responseType: 'blob',
            headers: new HttpHeaders({
                'Content-Type': 'application/json',
            })
        };

        return this.http.request('post', url_, options_).pipe(_observableMergeMap((response_: any) => {
            return this.processCreateOrEdit(response_);
        })).pipe(_observableCatch((response_: any) => {
            if (response_ instanceof HttpResponseBase) {
                try {
                    return this.processCreateOrEdit(<any>response_);
                } catch (e) {
                    return <Observable<void>><any>_observableThrow(e);
                }
            } else {
                return <Observable<void>><any>_observableThrow(response_);
            }
        }));
    }

    protected processCreateOrEdit(response: HttpResponseBase): Observable<void> {
        const status = response.status;
        const responseBlob =
            response instanceof HttpResponse ? response.body :
                (<any>response).error instanceof Blob ? (<any>response).error : undefined;

        let _headers: any = {}; if (response.headers) { for (let key of response.headers.keys()) { _headers[key] = response.headers.get(key); }}
        if (status === 200) {
            return blobToText(responseBlob).pipe(_observableMergeMap(_responseText => {
                return _observableOf<void>(<any>null);
            }));
        } else if (status !== 200 && status !== 204) {
            return blobToText(responseBlob).pipe(_observableMergeMap(_responseText => {
                return throwException('An unexpected server error occurred.', status, _responseText, _headers);
            }));
        }
        return _observableOf<void>(<any>null);
    }

    /**
     * @description 详情
     */
    getDetail(id: number | undefined): Observable<void> {
        let url_ = this.baseUrl + '/SeasonSetting/GetTimeControlForView?';
        if (id !== undefined) {
            url_ += 'id=' + encodeURIComponent('' + id) + '&';
        }
        url_ = url_.replace(/[?&]$/, '');
        let options_: any = {
            observe: 'response',
            responseType: 'blob',
            headers: new HttpHeaders({
                'Content-Type': 'application/json',
                'Accept': 'application/json'
            })
        };
        return this.http.request('get', url_, options_).pipe(_observableMergeMap((response_: any) => {
            return this.processGetDetail(response_);
        })).pipe(_observableCatch((response_: any) => {
            if (response_ instanceof HttpResponseBase) {
                try {
                    return this.processGetDetail(<any>response_);
                } catch (e) {
                    return <Observable<void>><any>_observableThrow(e);
                }
            } else {
                return <Observable<void>><any>_observableThrow(response_);
            }
        }));
    }
    protected processGetDetail(response: HttpResponseBase): Observable<any> {
        const status = response.status;
        const responseBlob =
            response instanceof HttpResponse ? response.body :
                (<any>response).error instanceof Blob ? (<any>response).error : undefined;

        let _headers: any = {}; if (response.headers) { for (let key of response.headers.keys()) { _headers[key] = response.headers.get(key); }}
        if (status === 200) {
            return blobToText(responseBlob).pipe(_observableMergeMap(_responseText => {
                let result200: any = null;
                let resultData200 = _responseText === '' ? null : JSON.parse(_responseText, this.jsonParseReviver);
                // result200 = resultData200 ? ListResultDtoOfMarkerOrganizationUnitViewDto.fromJS(resultData200) : new ListResultDtoOfMarkerOrganizationUnitViewDto();
                return _observableOf(resultData200);
            }));
        } else if (status !== 200 && status !== 204) {
            return blobToText(responseBlob).pipe(_observableMergeMap(_responseText => {
                return throwException('An unexpected server error occurred.', status, _responseText, _headers);
            }));
        }
        return _observableOf<any>(<any>null);
    }
    /**
     * @description 删除
     */
    delete(id: number | undefined): Observable<void> {
        let url_ = this.baseUrl + '/SeasonSetting/Delete?';
        if (id !== undefined) {
            url_ += 'Id=' + encodeURIComponent('' + id) + '&';
        }
        url_ = url_.replace(/[?&]$/, '');
        let options_: any = {
            observe: 'response',
            responseType: 'blob',
            headers: new HttpHeaders({
                'Content-Type': 'application/json',
                'Accept': 'application/json'
            })
        };
        return this.http.request('delete', url_, options_).pipe(_observableMergeMap((response_: any) => {
            return this.processCreateOrEdit(response_);
        })).pipe(_observableCatch((response_: any) => {
            if (response_ instanceof HttpResponseBase) {
                try {
                    return this.processCreateOrEdit(<any>response_);
                } catch (e) {
                    return <Observable<void>><any>_observableThrow(e);
                }
            } else {
                return <Observable<void>><any>_observableThrow(response_);
            }
        }));
    }
}
export interface ICreateOrEditTimeDto {
    id: number | undefined;
    timeControlName: string | undefined;
    addTime: string | undefined;
    timeControlFlagOne: boolean | undefined;
    timeControlFlagTwo: boolean | undefined;
    timeControlFlagThree: boolean | undefined;
    timeControlFlagFour: boolean | undefined;
    timeControlOneStartTime: string | undefined;
    timeControlOneEndTime: string | number;
    timeControlOneBrighting: number | undefined;
    timeControlOneType: number | undefined;
    timeControlTwoStartTime: string | undefined;
    timeControlTwoEndTime: string | undefined;
    timeControlTwoBrighting: number | undefined;
    timeControlTwoType: number | undefined;
    timeControlThreeStartTime: string | undefined;
    timeControlThreeEndTime: string | undefined;
    timeControlThreeBrighting: number | undefined;
    timeControlThreeType: number | undefined;
    timeControlFourStartTime: string | undefined;
    timeControlFourEndTime: string | undefined;
    timeControlFourBrighting: number | undefined;
    timeControlFourType: number | undefined;
    timeControlStaticOneStatus: number | undefined;
    timeControlStaticTwoStatus: number | undefined;
    timeControlStaticThreeStatus: number | undefined;
    timeControlStaticFourStatus: number | undefined;
    isOpenSeasonSetting: boolean | undefined;
    currentSeason: string | undefined;
}
export interface ICreateOrEditSeasonSettingDto {
    id: number | undefined;
    springStartDate: string | undefined;   
    springEndDate: string | undefined;   
    springStartDayTime: string | undefined;   
    springEndDayTime: string | undefined;   
    summerStartDate: string | undefined;   
    summerEndDate: string | undefined;   
    summerStartDayTime: string | undefined;   
    summerEndDayTime: string | undefined;   
    autumnStartDate: string | undefined;   
    autumnEndDate: string | undefined;   
    autumnStartDayTime: string | undefined;   
    autumnEndDayTime: string | undefined;   
    winterStartDate: string | undefined;   
    winterEndDate: string | undefined;   
    winterStartDayTime: string | undefined;   
    winterEndDayTime: string | undefined;   

}
export class CreateOrEditTimeDto implements ICreateOrEditTimeDto {
    id!: number | undefined;
    timeControlName!: string | undefined;
    addTime!: string | undefined;
    timeControlFlagOne!: boolean | undefined;
    timeControlFlagTwo!: boolean | undefined;
    timeControlFlagThree!: boolean | undefined;
    timeControlFlagFour!: boolean | undefined;
    timeControlOneStartTime!: string | undefined;
    timeControlOneEndTime!: string | number;
    timeControlOneBrighting!: number | undefined;
    timeControlOneType!: number | undefined;
    timeControlTwoStartTime!: string | undefined;
    timeControlTwoEndTime!: string | undefined;
    timeControlTwoBrighting!: number | undefined;
    timeControlTwoType!: number | undefined;
    timeControlThreeStartTime!: string | undefined;
    timeControlThreeEndTime!: string | undefined;
    timeControlThreeBrighting!: number | undefined;
    timeControlThreeType!: number | undefined;
    timeControlFourStartTime!: string | undefined;
    timeControlFourEndTime!: string | undefined;
    timeControlFourBrighting!: number | undefined;
    timeControlFourType!: number | undefined;
    timeControlStaticOneStatus!: number | undefined;
    timeControlStaticTwoStatus!: number | undefined;
    timeControlStaticThreeStatus!: number | undefined;
    timeControlStaticFourStatus!: number | undefined;
    isOpenSeasonSetting!: boolean | undefined;
    currentSeason: string | undefined;

    constructor(data?: ICreateOrEditControlDto) {
        if (data) {
            for (let property in data) {
                if (data.hasOwnProperty(property)) {
                    (<any>this)[property] = (<any>data)[property];
                }
            }
        }
    }

    init(data?: any) {
        if (data) {
            this.timeControlName = data['timeControlName'];
            this.id = data['id'];
            this.addTime = data['addTime'];
            this.timeControlFlagOne = data['timeControlFlagOne'];
            this.timeControlFlagTwo = data['timeControlFlagTwo'];
            this.timeControlFlagThree = data['timeControlFlagThree'];
            this.timeControlFlagFour = data['timeControlFlagFour'];
            this.timeControlOneStartTime = data['timeControlOneStartTime'];
            this.timeControlOneEndTime = data['timeControlOneEndTime'];
            this.timeControlOneBrighting = data['timeControlOneBrighting'];
            this.timeControlOneType = data['timeControlOneType'];
            this.timeControlTwoStartTime = data['timeControlTwoStartTime'];
            this.timeControlTwoEndTime = data['timeControlTwoEndTime'];
            this.timeControlTwoBrighting = data['timeControlTwoBrighting'];
            this.timeControlTwoType = data['timeControlTwoType'];
            this.timeControlThreeStartTime = data['timeControlThreeStartTime'];
            this.timeControlThreeEndTime = data['timeControlThreeEndTime'];
            this.timeControlThreeBrighting = data['timeControlThreeBrighting'];
            this.timeControlThreeType = data['timeControlThreeType'];
            this.timeControlFourStartTime = data['timeControlFourStartTime'];
            this.timeControlFourEndTime = data['timeControlFourEndTime'];
            this.timeControlFourBrighting = data['timeControlFourBrighting'];
            this.timeControlFourType = data['timeControlFourType'];
            this.timeControlStaticOneStatus = data['timeControlStaticOneStatus'];
            this.timeControlStaticTwoStatus = data['timeControlStaticTwoStatus'];
            this.timeControlStaticThreeStatus = data['timeControlStaticThreeStatus'];
            this.timeControlStaticFourStatus = data['timeControlStaticFourStatus'];
            this.isOpenSeasonSetting=data['isOpenSeasonSetting'];
            this.currentSeason=data['currentSeason'];
        }
    }

    static fromJS(data: any): CreateOrEditControlDto {
        data = typeof data === 'object' ? data : {};
        let result = new CreateOrEditControlDto();
        result.init(data);
        return result;
    }

    toJSON(data?: any) {
        data = typeof data === 'object' ? data : {};
        data['timeControlName'] = this.timeControlName;
        data['id'] = this.id;
        data['addTime'] = this.addTime;
        data['timeControlFlagOne'] = this.timeControlFlagOne;
        data['timeControlFlagTwo'] = this.timeControlFlagTwo;
        data['timeControlFlagThree'] = this.timeControlFlagThree;
        data['timeControlFlagFour'] = this.timeControlFlagFour;
        data['timeControlOneStartTime'] = this.timeControlOneStartTime;
        data['timeControlOneEndTime'] = this.timeControlOneEndTime;
        data['timeControlOneBrighting'] = this.timeControlOneBrighting;
        data['timeControlOneType'] = this.timeControlOneType;
        data['timeControlTwoStartTime'] = this.timeControlTwoStartTime;
        data['timeControlTwoEndTime'] = this.timeControlTwoEndTime;
        data['timeControlTwoBrighting'] = this.timeControlTwoBrighting;
        data['timeControlTwoType'] = this.timeControlTwoType;
        data['timeControlThreeStartTime'] = this.timeControlThreeStartTime;
        data['timeControlThreeEndTime'] = this.timeControlThreeEndTime;
        data['timeControlThreeBrighting'] = this.timeControlThreeBrighting;
        data['timeControlThreeType'] = this.timeControlThreeType;
        data['timeControlFourStartTime'] = this.timeControlFourStartTime;
        data['timeControlFourEndTime'] = this.timeControlFourEndTime;
        data['timeControlFourBrighting'] = this.timeControlFourBrighting;
        data['timeControlFourType'] = this.timeControlFourType;
        data['timeControlStaticOneStatus'] = this.timeControlStaticOneStatus;
        data['timeControlStaticTwoStatus'] = this.timeControlStaticTwoStatus;
        data['timeControlStaticThreeStatus'] = this.timeControlStaticThreeStatus;
        data['timeControlStaticFourStatus'] = this.timeControlStaticFourStatus;
        data['isOpenSeasonSetting']=this.isOpenSeasonSetting;
        data['currentSeason']=this.currentSeason;
        return data;
    }
}
export class CreateOrEditSeasonSettingDto implements ICreateOrEditSeasonSettingDto {
    id!: number | undefined;   
    springStartDate!: string | undefined;   
    springEndDate!: string | undefined;   
    springStartDayTime!: string | undefined;   
    springEndDayTime!: string | undefined;   
    summerStartDate!: string | undefined;   
    summerEndDate!: string | undefined;   
    summerStartDayTime!: string | undefined;   
    summerEndDayTime!: string | undefined;   
    autumnStartDate!: string | undefined;   
    autumnEndDate!: string | undefined;   
    autumnStartDayTime!: string | undefined;   
    autumnEndDayTime!: string | undefined;   
    winterStartDate!: string | undefined;   
    winterEndDate!: string | undefined;   
    winterStartDayTime!: string | undefined;   
    winterEndDayTime!: string | undefined;   

    constructor(data?: ICreateOrEditControlDto) {
        if (data) {
            for (let property in data) {
                if (data.hasOwnProperty(property)) {
                    (<any>this)[property] = (<any>data)[property];
                }
            }
        }
    }

    init(data?: any) {
        if (data) {          
            this.id = data['id'];           
            this.springStartDate = data['springStartDate'];
            this.springEndDate = data['springEndDate'];
            this.springStartDayTime = data['springStartDayTime'];
            this.springEndDayTime = data['springEndDayTime'];
            this.summerStartDate = data['summerStartDate'];
            this.summerEndDate = data['summerEndDate'];
            this.summerStartDayTime = data['summerStartDayTime'];
            this.summerEndDayTime = data['summerEndDayTime'];
            this.autumnStartDate = data['autumnStartDate'];
            this.autumnEndDate = data['autumnEndDate'];
            this.autumnStartDayTime = data['autumnStartDayTime'];
            this.autumnEndDayTime = data['autumnEndDayTime'];
            this.winterStartDate = data['winterStartDate'];
            this.winterEndDate = data['winterEndDate'];
            this.winterStartDayTime = data['winterStartDayTime'];
            this.winterEndDayTime = data['winterEndDayTime'];           
        }
    }

    static fromJS(data: any): CreateOrEditControlDto {
        data = typeof data === 'object' ? data : {};
        let result = new CreateOrEditControlDto();
        result.init(data);
        return result;
    }

    toJSON(data?: any) {
        data = typeof data === 'object' ? data : {};       
        data['id'] = this.id;       
        data['springStartDate'] = this.springStartDate;
        data['springEndDate'] = this.springEndDate;
        data['springStartDayTime'] = this.springStartDayTime;
        data['springEndDayTime'] = this.springEndDayTime;
        data['summerStartDate'] = this.summerStartDate;
        data['summerEndDate'] = this.summerEndDate;
        data['summerStartDayTime'] = this.summerStartDayTime;
        data['summerEndDayTime'] = this.summerEndDayTime;
        data['autumnStartDate'] = this.autumnStartDate;
        data['autumnEndDate'] = this.autumnEndDate;
        data['autumnStartDayTime'] = this.autumnStartDayTime;
        data['autumnEndDayTime'] = this.autumnEndDayTime;
        data['winterStartDate'] = this.winterStartDate;
        data['winterEndDate'] = this.winterEndDate;
        data['winterStartDayTime'] = this.winterStartDayTime;
        data['winterEndDayTime'] = this.winterEndDayTime;       
        return data;
    }
}
export class ServicesAlarmControlService {
    private http: HttpClient;
    private baseUrl: string;
    protected jsonParseReviver: ((key: string, value: any) => any) | undefined = undefined;

    constructor(@Inject(HttpClient) http: HttpClient, @Optional()  @Inject(API_BASE_URL) baseUrl?: string) {
        this.http = http;
        this.baseUrl = AppConsts.lightServiceBaseUrl + '/api/services/app';
    }

    /**
     * @description 获取报警列表
     */
    getAlarmStatic(): Observable<void> {
        let url_ = this.baseUrl + '/LightAlarmHistory/GetAllAlarmCount';
        let options_: any = {
            observe: 'response',
            responseType: 'blob',
            headers: new HttpHeaders({
                'Content-Type': 'application/json',
                'Accept': 'application/json'
            })
        };
        return this.http.request('get', url_, options_).pipe(_observableMergeMap((response_: any) => {
            return this.processGetAllTable(response_);
        })).pipe(_observableCatch((response_: any) => {
            if (response_ instanceof HttpResponseBase) {
                try {
                    return this.processGetAllTable(<any>response_);
                } catch (e) {
                    return <Observable<void>><any>_observableThrow(e);
                }
            } else {
                return <Observable<void>><any>_observableThrow(response_);
            }
        }));
    }
    getAlarmStaticInfo(addTime: string | null | undefined): Observable<void> {
        let url_ = this.baseUrl + '/LightAlarmHistory/GetAllAlarmInfoCount?';
        if (addTime !== undefined) {
            url_ += 'AddTime=' + encodeURIComponent('' + addTime) + '&';
        }
        let options_: any = {
            observe: 'response',
            responseType: 'blob',
            headers: new HttpHeaders({
                'Content-Type': 'application/json',
                'Accept': 'application/json'
            })
        };
        return this.http.request('get', url_, options_).pipe(_observableMergeMap((response_: any) => {
            return this.processGetAllTable(response_);
        })).pipe(_observableCatch((response_: any) => {
            if (response_ instanceof HttpResponseBase) {
                try {
                    return this.processGetAllTable(<any>response_);
                } catch (e) {
                    return <Observable<void>><any>_observableThrow(e);
                }
            } else {
                return <Observable<void>><any>_observableThrow(response_);
            }
        }));
    }
    getMarkersAlarmCount(): Observable<void> {
        let url_ = AppConsts.remoteServiceBaseUrl + '/api/services/app' + '/AlarmHistories/GetAllAlarmCount';
        let options_: any = {
            observe: 'response',
            responseType: 'blob',
            headers: new HttpHeaders({
                'Content-Type': 'application/json',
                'Accept': 'application/json'
            })
        };
        return this.http.request('get', url_, options_).pipe(_observableMergeMap((response_: any) => {
            return this.processGetAllTable(response_);
        })).pipe(_observableCatch((response_: any) => {
            if (response_ instanceof HttpResponseBase) {
                try {
                    return this.processGetAllTable(<any>response_);
                } catch (e) {
                    return <Observable<void>><any>_observableThrow(e);
                }
            } else {
                return <Observable<void>><any>_observableThrow(response_);
            }
        }));
    }
    /**
     * @description 获取报警列表
     */
    getAll(): Observable<void> {
        let url_ = this.baseUrl + '/LightAlarmSetting/GetAll';
        let options_: any = {
            observe: 'response',
            responseType: 'blob',
            headers: new HttpHeaders({
                'Content-Type': 'application/json',
                'Accept': 'application/json'
            })
        };
        return this.http.request('get', url_, options_).pipe(_observableMergeMap((response_: any) => {
            return this.processGetAllTable(response_);
        })).pipe(_observableCatch((response_: any) => {
            if (response_ instanceof HttpResponseBase) {
                try {
                    return this.processGetAllTable(<any>response_);
                } catch (e) {
                    return <Observable<void>><any>_observableThrow(e);
                }
            } else {
                return <Observable<void>><any>_observableThrow(response_);
            }
        }));
    }
    protected processGetAllTable(response: HttpResponseBase): Observable<any> {
        const status = response.status;
        const responseBlob =
            response instanceof HttpResponse ? response.body :
                (<any>response).error instanceof Blob ? (<any>response).error : undefined;

        let _headers: any = {}; if (response.headers) { for (let key of response.headers.keys()) { _headers[key] = response.headers.get(key); }}
        if (status === 200) {
            return blobToText(responseBlob).pipe(_observableMergeMap(_responseText => {
                let result200: any = null;
                if (!_responseText) { return; }
                let resultData200 = _responseText === '' ? null : JSON.parse(_responseText, this.jsonParseReviver);
                // result200 = resultData200 ? ListResultDtoOfMarkerOrganizationUnitViewDto.fromJS(resultData200) : new ListResultDtoOfMarkerOrganizationUnitViewDto();
                return _observableOf(resultData200);
            }));
        } else if (status !== 200 && status !== 204) {
            return blobToText(responseBlob).pipe(_observableMergeMap(_responseText => {
                return throwException('An unexpected server error occurred.', status, _responseText, _headers);
            }));
        }
        return _observableOf<any>(<any>null);
    }
    getHistoryAll(minGenerateTimeFilter: moment.Moment | null | undefined, maxGenerateTimeFilter: moment.Moment | null | undefined, lightAlarmType: number | null | undefined, sorting: string | null | undefined, skipCount: number | null | undefined, maxResultCount: number | null | undefined): Observable<void> {
        let url_ = this.baseUrl + '/LightAlarmHistory/GetAll?';
        if (maxGenerateTimeFilter !== undefined) {
            url_ += 'MaxGenerateTimeFilter=' + encodeURIComponent(maxGenerateTimeFilter ? '' + maxGenerateTimeFilter.toJSON() : '') + '&';
        }
        if (minGenerateTimeFilter !== undefined) {
            url_ += 'MinGenerateTimeFilter=' + encodeURIComponent(minGenerateTimeFilter ? '' + minGenerateTimeFilter.toJSON() : '') + '&';
        }
        if (lightAlarmType !== undefined) {
            url_ += 'LightAlarmType=' + encodeURIComponent('' + lightAlarmType) + '&';
        }
        if (sorting !== undefined) {
            url_ += 'Sorting=' + encodeURIComponent('' + sorting) + '&';
        }
        if (skipCount !== undefined) {
            url_ += 'SkipCount=' + encodeURIComponent('' + skipCount) + '&';
        }
        if (maxResultCount !== undefined) {
            url_ += 'MaxResultCount=' + encodeURIComponent('' + maxResultCount) + '&';
        }
        url_ = url_.replace(/[?&]$/, '');
        let options_: any = {
            observe: 'response',
            responseType: 'blob',
            headers: new HttpHeaders({
                'Accept': 'application/json'
            })
        };
        return this.http.request('get', url_, options_).pipe(_observableMergeMap((response_: any) => {
            return this.processGetAllTable(response_);
        })).pipe(_observableCatch((response_: any) => {
            if (response_ instanceof HttpResponseBase) {
                try {
                    return this.processGetAllTable(<any>response_);
                } catch (e) {
                    return <Observable<void>><any>_observableThrow(e);
                }
            } else {
                return <Observable<void>><any>_observableThrow(response_);
            }
        }));
    }
    /**
     * TODO 新增/编辑
     */
    createOrEdit(input: any[] | null | undefined): Observable<void> {
        let url_ = this.baseUrl + '/LightAlarmSetting/CreateOrEdit';
        // url_ = url_.replace(/[?&]$/, '');

        const content_ = JSON.stringify(input);

        let options_: any = {
            body: content_,
            observe: 'response',
            responseType: 'blob',
            headers: new HttpHeaders({
                'Content-Type': 'application/json',
            })
        };

        return this.http.request('post', url_, options_).pipe(_observableMergeMap((response_: any) => {
            return this.processCreateOrEdit(response_);
        })).pipe(_observableCatch((response_: any) => {
            if (response_ instanceof HttpResponseBase) {
                try {
                    return this.processCreateOrEdit(<any>response_);
                } catch (e) {
                    return <Observable<void>><any>_observableThrow(e);
                }
            } else {
                return <Observable<void>><any>_observableThrow(response_);
            }
        }));
    }

    protected processCreateOrEdit(response: HttpResponseBase): Observable<void> {
        const status = response.status;
        const responseBlob =
            response instanceof HttpResponse ? response.body :
                (<any>response).error instanceof Blob ? (<any>response).error : undefined;

        let _headers: any = {}; if (response.headers) { for (let key of response.headers.keys()) { _headers[key] = response.headers.get(key); }}
        if (status === 200) {
            return blobToText(responseBlob).pipe(_observableMergeMap(_responseText => {
                return _observableOf<void>(<any>null);
            }));
        } else if (status !== 200 && status !== 204) {
            return blobToText(responseBlob).pipe(_observableMergeMap(_responseText => {
                return throwException('An unexpected server error occurred.', status, _responseText, _headers);
            }));
        }
        return _observableOf<void>(<any>null);
    }
}

export class ServicesEnergyService {
    private http: HttpClient;
    private baseUrl: string;
    protected jsonParseReviver: ((key: string, value: any) => any) | undefined = undefined;

    constructor(@Inject(HttpClient) http: HttpClient, @Optional()  @Inject(API_BASE_URL) baseUrl?: string) {
        this.http = http;
        this.baseUrl = AppConsts.lightServiceBaseUrl + '/api/services/app';
    }

    /**
     * @description 获取报警列表
     */
    getStatic(): Observable<void> {
        let url_ = this.baseUrl + '/EnergyConsumption/GetEnergyConsumptionChart';
        let options_: any = {
            observe: 'response',
            responseType: 'blob',
            headers: new HttpHeaders({
                'Content-Type': 'application/json',
                'Accept': 'application/json'
            })
        };
        return this.http.request('get', url_, options_).pipe(_observableMergeMap((response_: any) => {
            return this.processGetAllTable(response_);
        })).pipe(_observableCatch((response_: any) => {
            if (response_ instanceof HttpResponseBase) {
                try {
                    return this.processGetAllTable(<any>response_);
                } catch (e) {
                    return <Observable<void>><any>_observableThrow(e);
                }
            } else {
                return <Observable<void>><any>_observableThrow(response_);
            }
        }));
    }
    protected processGetAllTable(response: HttpResponseBase): Observable<any> {
        const status = response.status;
        const responseBlob =
            response instanceof HttpResponse ? response.body :
                (<any>response).error instanceof Blob ? (<any>response).error : undefined;

        let _headers: any = {}; if (response.headers) { for (let key of response.headers.keys()) { _headers[key] = response.headers.get(key); }}
        if (status === 200) {
            return blobToText(responseBlob).pipe(_observableMergeMap(_responseText => {
                let result200: any = null;
                let resultData200 = _responseText === '' ? null : JSON.parse(_responseText, this.jsonParseReviver);
                // result200 = resultData200 ? ListResultDtoOfMarkerOrganizationUnitViewDto.fromJS(resultData200) : new ListResultDtoOfMarkerOrganizationUnitViewDto();
                return _observableOf(resultData200);
            }));
        } else if (status !== 200 && status !== 204) {
            return blobToText(responseBlob).pipe(_observableMergeMap(_responseText => {
                return throwException('An unexpected server error occurred.', status, _responseText, _headers);
            }));
        }
        return _observableOf<any>(<any>null);
    }

    /**
     * TODO 获取统计信息
     */
    getEnyStatic(minGenerateTimeFilter: moment.Moment | null | undefined, maxGenerateTimeFilter: moment.Moment | null | undefined, lightMac: string | null | undefined,lMapId: number | null | undefined, sorting: string | null | undefined, skipCount: number | null | undefined, maxResultCount: number | null | undefined): Observable<void> {
        let url_ = this.baseUrl + '/EnergyConsumption/GetAll?';
        if (minGenerateTimeFilter !== undefined) {
            url_ += 'MinGenerateTimeFilter=' + encodeURIComponent(minGenerateTimeFilter ? '' + minGenerateTimeFilter.toJSON() : '') + '&';
        }
        if (maxGenerateTimeFilter !== undefined) {
            url_ += 'MaxGenerateTimeFilter=' + encodeURIComponent(maxGenerateTimeFilter ? '' + maxGenerateTimeFilter.toJSON() : '') + '&';
        }
        if (lightMac !== undefined) {
            url_ += 'LightMac=' + encodeURIComponent('' + lightMac) + '&';
        }
        if (lMapId !== undefined) {
            url_ += 'LMapId=' + encodeURIComponent('' + lMapId) + '&';
        }
        if (sorting !== undefined) {
            url_ += 'Sorting=' + encodeURIComponent('' + sorting) + '&';
        }
        if (skipCount !== undefined) {
            url_ += 'SkipCount=' + encodeURIComponent('' + skipCount) + '&';
        }
        if (maxResultCount !== undefined) {
            url_ += 'MaxResultCount=' + encodeURIComponent('' + maxResultCount) + '&';
        }
        url_ = url_.replace(/[?&]$/, '');
        let options_: any = {
            observe: 'response',
            responseType: 'blob',
            headers: new HttpHeaders({
                'Content-Type': 'application/json',
                'Accept': 'application/json'
            })
        };
        return this.http.request('get', url_, options_).pipe(_observableMergeMap((response_: any) => {
            return this.processGetAllTable(response_);
        })).pipe(_observableCatch((response_: any) => {
            if (response_ instanceof HttpResponseBase) {
                try {
                    return this.processGetAllTable(<any>response_);
                } catch (e) {
                    return <Observable<void>><any>_observableThrow(e);
                }
            } else {
                return <Observable<void>><any>_observableThrow(response_);
            }
        }));
    }
    /**
     * TODO 根据日期、灯具mac、地图编号获取亮灯时长、耗电量
     */
     getAllLightEnergy(minGenerateTimeFilter: moment.Moment | null | undefined, maxGenerateTimeFilter: moment.Moment | null | undefined, lightMac: string | null | undefined,lMapId: number | null | undefined, sorting: string | null | undefined, skipCount: number | null | undefined, maxResultCount: number | null | undefined): Observable<void> {
        let url_ = this.baseUrl + '/EnergyConsumption/GetAllLightEnergy?';
        if (minGenerateTimeFilter !== undefined) {
            url_ += 'MinGenerateTimeFilter=' + encodeURIComponent(minGenerateTimeFilter ? '' + minGenerateTimeFilter.toJSON() : '') + '&';
        }
        if (maxGenerateTimeFilter !== undefined) {
            url_ += 'MaxGenerateTimeFilter=' + encodeURIComponent(maxGenerateTimeFilter ? '' + maxGenerateTimeFilter.toJSON() : '') + '&';
        }
        if (lightMac !== undefined) {
            url_ += 'LightMac=' + encodeURIComponent('' + lightMac) + '&';
        }
        if (lMapId !== undefined) {
            url_ += 'LMapId=' + encodeURIComponent('' + lMapId) + '&';
        }
        if (sorting !== undefined) {
            url_ += 'Sorting=' + encodeURIComponent('' + sorting) + '&';
        }
        if (skipCount !== undefined) {
            url_ += 'SkipCount=' + encodeURIComponent('' + skipCount) + '&';
        }
        if (maxResultCount !== undefined) {
            url_ += 'MaxResultCount=' + encodeURIComponent('' + maxResultCount) + '&';
        }
        url_ = url_.replace(/[?&]$/, '');
        let options_: any = {
            observe: 'response',
            responseType: 'blob',
            headers: new HttpHeaders({
                'Content-Type': 'application/json',
                'Accept': 'application/json'
            })
        };
        return this.http.request('get', url_, options_).pipe(_observableMergeMap((response_: any) => {
            return this.processGetAllTable(response_);
        })).pipe(_observableCatch((response_: any) => {
            if (response_ instanceof HttpResponseBase) {
                try {
                    return this.processGetAllTable(<any>response_);
                } catch (e) {
                    return <Observable<void>><any>_observableThrow(e);
                }
            } else {
                return <Observable<void>><any>_observableThrow(response_);
            }
        }));
    }
    /**
     * TODO 根据日期、灯具mac、地图编号获取总报警数量的报警统计
     */
     getAllLightSumAlarm(minGenerateTimeFilter: moment.Moment | null | undefined, maxGenerateTimeFilter: moment.Moment | null | undefined, lightMac: string | null | undefined,lMapId: number | null | undefined, sorting: string | null | undefined, skipCount: number | null | undefined, maxResultCount: number | null | undefined): Observable<void> {
        let url_ = this.baseUrl + '/EnergyConsumption/GetAllLightSumAlarm?';
        if (minGenerateTimeFilter !== undefined) {
            url_ += 'MinGenerateTimeFilter=' + encodeURIComponent(minGenerateTimeFilter ? '' + minGenerateTimeFilter.toJSON() : '') + '&';
        }
        if (maxGenerateTimeFilter !== undefined) {
            url_ += 'MaxGenerateTimeFilter=' + encodeURIComponent(maxGenerateTimeFilter ? '' + maxGenerateTimeFilter.toJSON() : '') + '&';
        }
        if (lightMac !== undefined) {
            url_ += 'LightMac=' + encodeURIComponent('' + lightMac) + '&';
        }
        if (lMapId !== undefined) {
            url_ += 'LMapId=' + encodeURIComponent('' + lMapId) + '&';
        }
        if (sorting !== undefined) {
            url_ += 'Sorting=' + encodeURIComponent('' + sorting) + '&';
        }
        if (skipCount !== undefined) {
            url_ += 'SkipCount=' + encodeURIComponent('' + skipCount) + '&';
        }
        if (maxResultCount !== undefined) {
            url_ += 'MaxResultCount=' + encodeURIComponent('' + maxResultCount) + '&';
        }
        url_ = url_.replace(/[?&]$/, '');
        let options_: any = {
            observe: 'response',
            responseType: 'blob',
            headers: new HttpHeaders({
                'Content-Type': 'application/json',
                'Accept': 'application/json'
            })
        };
        return this.http.request('get', url_, options_).pipe(_observableMergeMap((response_: any) => {
            return this.processGetAllTable(response_);
        })).pipe(_observableCatch((response_: any) => {
            if (response_ instanceof HttpResponseBase) {
                try {
                    return this.processGetAllTable(<any>response_);
                } catch (e) {
                    return <Observable<void>><any>_observableThrow(e);
                }
            } else {
                return <Observable<void>><any>_observableThrow(response_);
            }
        }));
    }
     /**
     * TODO 根据日期、灯具mac、地图编号获取报警统计
     */
      getAllLightAlarm(minGenerateTimeFilter: moment.Moment | null | undefined, maxGenerateTimeFilter: moment.Moment | null | undefined, lightMac: string | null | undefined,lMapId: number | null | undefined, sorting: string | null | undefined, skipCount: number | null | undefined, maxResultCount: number | null | undefined): Observable<void> {
        let url_ = this.baseUrl + '/EnergyConsumption/GetAllLightAlarm?';
        if (minGenerateTimeFilter !== undefined) {
            url_ += 'MinGenerateTimeFilter=' + encodeURIComponent(minGenerateTimeFilter ? '' + minGenerateTimeFilter.toJSON() : '') + '&';
        }
        if (maxGenerateTimeFilter !== undefined) {
            url_ += 'MaxGenerateTimeFilter=' + encodeURIComponent(maxGenerateTimeFilter ? '' + maxGenerateTimeFilter.toJSON() : '') + '&';
        }
        if (lightMac !== undefined) {
            url_ += 'LightMac=' + encodeURIComponent('' + lightMac) + '&';
        }
        if (lMapId !== undefined) {
            url_ += 'LMapId=' + encodeURIComponent('' + lMapId) + '&';
        }
        if (sorting !== undefined) {
            url_ += 'Sorting=' + encodeURIComponent('' + sorting) + '&';
        }
        if (skipCount !== undefined) {
            url_ += 'SkipCount=' + encodeURIComponent('' + skipCount) + '&';
        }
        if (maxResultCount !== undefined) {
            url_ += 'MaxResultCount=' + encodeURIComponent('' + maxResultCount) + '&';
        }
        url_ = url_.replace(/[?&]$/, '');
        let options_: any = {
            observe: 'response',
            responseType: 'blob',
            headers: new HttpHeaders({
                'Content-Type': 'application/json',
                'Accept': 'application/json'
            })
        };
        return this.http.request('get', url_, options_).pipe(_observableMergeMap((response_: any) => {
            return this.processGetAllTable(response_);
        })).pipe(_observableCatch((response_: any) => {
            if (response_ instanceof HttpResponseBase) {
                try {
                    return this.processGetAllTable(<any>response_);
                } catch (e) {
                    return <Observable<void>><any>_observableThrow(e);
                }
            } else {
                return <Observable<void>><any>_observableThrow(response_);
            }
        }));
    }
    /**
     * TODO 日月年报表
     */
     getAllLightAlarmInfo(type: number | null | undefined): Observable<void> {
        let url_ = this.baseUrl;
         if(type==1){
            url_+= '/EnergyConsumption/GetAllLightAlarmDay';
         }else if(type==2){
            url_+= '/EnergyConsumption/GetAllLightAlarmMonth';
         }else if(type==3){
            url_+= '/EnergyConsumption/GetAllLightAlarmYear';
         }
        url_ = url_.replace(/[?&]$/, '');
        let options_: any = {
            observe: 'response',
            responseType: 'blob',
            headers: new HttpHeaders({
                'Content-Type': 'application/json',
                'Accept': 'application/json'
            })
        };
        return this.http.request('get', url_, options_).pipe(_observableMergeMap((response_: any) => {
            return this.processGetAllTable(response_);
        })).pipe(_observableCatch((response_: any) => {
            if (response_ instanceof HttpResponseBase) {
                try {
                    return this.processGetAllTable(<any>response_);
                } catch (e) {
                    return <Observable<void>><any>_observableThrow(e);
                }
            } else {
                return <Observable<void>><any>_observableThrow(response_);
            }
        }));
    }
    /**
     * TODO 日月年报表
     */
     getAllLightSumAlarmInfo(type: number | null | undefined): Observable<void> {
        let url_ = this.baseUrl;
         if(type==1){
            url_+= '/EnergyConsumption/GetAllLightSumAlarmDay';
         }else if(type==2){
            url_+= '/EnergyConsumption/GetAllLightSumAlarmMonth';
         }else if(type==3){
            url_+= '/EnergyConsumption/GetAllLightSumAlarmYear';
         }
        url_ = url_.replace(/[?&]$/, '');
        let options_: any = {
            observe: 'response',
            responseType: 'blob',
            headers: new HttpHeaders({
                'Content-Type': 'application/json',
                'Accept': 'application/json'
            })
        };
        return this.http.request('get', url_, options_).pipe(_observableMergeMap((response_: any) => {
            return this.processGetAllTable(response_);
        })).pipe(_observableCatch((response_: any) => {
            if (response_ instanceof HttpResponseBase) {
                try {
                    return this.processGetAllTable(<any>response_);
                } catch (e) {
                    return <Observable<void>><any>_observableThrow(e);
                }
            } else {
                return <Observable<void>><any>_observableThrow(response_);
            }
        }));
    }
    /**
     * TODO 日月年报表
     */
     getAllLightEnergyInfo(type: number | null | undefined): Observable<void> {
        let url_ = this.baseUrl;
         if(type==1){
            url_+= '/EnergyConsumption/GetAllLightEnergyDay';
         }else if(type==2){
            url_+= '/EnergyConsumption/GetAllLightEnergyMonth';
         }else if(type==3){
            url_+= '/EnergyConsumption/GetAllLightEnergyYear';
         }
        url_ = url_.replace(/[?&]$/, '');
        let options_: any = {
            observe: 'response',
            responseType: 'blob',
            headers: new HttpHeaders({
                'Content-Type': 'application/json',
                'Accept': 'application/json'
            })
        };
        return this.http.request('get', url_, options_).pipe(_observableMergeMap((response_: any) => {
            return this.processGetAllTable(response_);
        })).pipe(_observableCatch((response_: any) => {
            if (response_ instanceof HttpResponseBase) {
                try {
                    return this.processGetAllTable(<any>response_);
                } catch (e) {
                    return <Observable<void>><any>_observableThrow(e);
                }
            } else {
                return <Observable<void>><any>_observableThrow(response_);
            }
        }));
    }
}

export class ServicesMarkersService {
    private http: HttpClient;
    private baseUrl: string;
    protected jsonParseReviver: ((key: string, value: any) => any) | undefined = undefined;

    constructor(@Inject(HttpClient) http: HttpClient, @Optional()  @Inject(API_BASE_URL) baseUrl?: string) {
        this.http = http;
        this.baseUrl = AppConsts.remoteServiceBaseUrl + '/api/services/app';
    }

    /**
     * @description 获取报警列表
     */
    getMarksCount(): Observable<void> {
        let url_ = this.baseUrl + '/LocationMarkers/GetMarksCount';
        let options_: any = {
            observe: 'response',
            responseType: 'blob',
            headers: new HttpHeaders({
                'Content-Type': 'application/json',
                'Accept': 'application/json'
            })
        };
        return this.http.request('get', url_, options_).pipe(_observableMergeMap((response_: any) => {
            return this.processGetAllTable(response_);
        })).pipe(_observableCatch((response_: any) => {
            if (response_ instanceof HttpResponseBase) {
                try {
                    return this.processGetAllTable(<any>response_);
                } catch (e) {
                    return <Observable<void>><any>_observableThrow(e);
                }
            } else {
                return <Observable<void>><any>_observableThrow(response_);
            }
        }));
    }
    protected processGetAllTable(response: HttpResponseBase): Observable<any> {
        const status = response.status;
        const responseBlob =
            response instanceof HttpResponse ? response.body :
                (<any>response).error instanceof Blob ? (<any>response).error : undefined;

        let _headers: any = {}; if (response.headers) { for (let key of response.headers.keys()) { _headers[key] = response.headers.get(key); }}
        if (status === 200) {
            return blobToText(responseBlob).pipe(_observableMergeMap(_responseText => {
                let result200: any = null;
                let resultData200 = _responseText === '' ? null : JSON.parse(_responseText, this.jsonParseReviver);
                // result200 = resultData200 ? ListResultDtoOfMarkerOrganizationUnitViewDto.fromJS(resultData200) : new ListResultDtoOfMarkerOrganizationUnitViewDto();
                return _observableOf(resultData200);
            }));
        } else if (status !== 200 && status !== 204) {
            return blobToText(responseBlob).pipe(_observableMergeMap(_responseText => {
                return throwException('An unexpected server error occurred.', status, _responseText, _headers);
            }));
        }
        return _observableOf<any>(<any>null);
    }
    getMarksPieStatic(): Observable<void> {
        let url_ = this.baseUrl + '/LocationMarkers/GetDepartment';
        let options_: any = {
            observe: 'response',
            responseType: 'blob',
            headers: new HttpHeaders({
                'Content-Type': 'application/json',
                'Accept': 'application/json'
            })
        };
        return this.http.request('get', url_, options_).pipe(_observableMergeMap((response_: any) => {
            return this.processGetAllTable(response_);
        })).pipe(_observableCatch((response_: any) => {
            if (response_ instanceof HttpResponseBase) {
                try {
                    return this.processGetAllTable(<any>response_);
                } catch (e) {
                    return <Observable<void>><any>_observableThrow(e);
                }
            } else {
                return <Observable<void>><any>_observableThrow(response_);
            }
        }));
    }
    getMarksByDepartment(id: number | number | undefined): Observable<void> {
        let url_ = this.baseUrl + '/OrganizationUnit/GetOrganizationUnitsWithMarkersByDepartmentId?';
        if (id !== undefined) {
            url_ += 'DepartmentId=' + encodeURIComponent('' + id) + '&';
        }
        url_ = url_.replace(/[?&]$/, '');
        let options_: any = {
            observe: 'response',
            responseType: 'blob',
            headers: new HttpHeaders({
                'Content-Type': 'application/json',
                'Accept': 'application/json'
            })
        };
        return this.http.request('get', url_, options_).pipe(_observableMergeMap((response_: any) => {
            return this.processGetAllTable(response_);
        })).pipe(_observableCatch((response_: any) => {
            if (response_ instanceof HttpResponseBase) {
                try {
                    return this.processGetAllTable(<any>response_);
                } catch (e) {
                    return <Observable<void>><any>_observableThrow(e);
                }
            } else {
                return <Observable<void>><any>_observableThrow(response_);
            }
        }));
    }
}

export class SwaggerException extends Error {
    message: string;
    status: number;
    response: string;
    headers: { [key: string]: any; };
    result: any;

    constructor(message: string, status: number, response: string, headers: { [key: string]: any; }, result: any) {
        super();

        this.message = message;
        this.status = status;
        this.response = response;
        this.headers = headers;
        this.result = result;
    }

    protected isSwaggerException = true;

    static isSwaggerException(obj: any): obj is SwaggerException {
        return obj.isSwaggerException === true;
    }
}

function throwException(message: string, status: number, response: string, headers: { [key: string]: any; }, result?: any): Observable<any> {
    if (result !== null && result !== undefined) {
        return _observableThrow(result);
    } else {
        return _observableThrow(new SwaggerException(message, status, response, headers, null));
    }
}
function blobToText(blob: any): Observable<string> {
    return new Observable<string>((observer: any) => {
        if (!blob) {
            observer.next('');
            observer.complete();
        } else {
            let reader = new FileReader();
            reader.onload = event => {
                observer.next((<any>event.target).result);
                observer.complete();
            };
            reader.readAsText(blob);
        }
    });
}
