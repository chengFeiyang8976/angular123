import { mergeMap as _observableMergeMap, catchError as _observableCatch } from 'rxjs/operators';
import { Observable, throwError as _observableThrow, of as _observableOf } from 'rxjs';
import { HttpClient, HttpHeaders, HttpResponse, HttpResponseBase } from '@angular/common/http';
import { Injectable, Inject, Optional, InjectionToken } from '@angular/core';
import { AppConsts } from '@shared/AppConsts';

export const API_BASE_URL = new InjectionToken<string>('API_BASE_URL');
@Injectable()
export class ServicesHomeService {
    private http: HttpClient;
    private baseUrl: string;
    protected jsonParseReviver: ((key: string, value: any) => any) | undefined = undefined;   

    constructor(@Inject(HttpClient) http: HttpClient, @Optional() @Inject(API_BASE_URL) baseUrl?: string) {
      this.http = http;
      this.baseUrl = baseUrl ? baseUrl : AppConsts.remoteServiceBaseUrl;
    }
    /**
     * @description 首页获取离线人员位置数据
     */
    getOutLineMarkerLocatoin(): Observable<void> {
        let url_ = this.baseUrl + '/File/GetOutLineDataInfo';
        let options_: any = {
          observe: 'response',
          responseType: 'blob',
          headers: new HttpHeaders({
            'Content-Type': 'application/json',
            'Accept': 'application/json'
          })
        };
        return this.http.request('get', url_, options_).pipe(_observableMergeMap((response_: any) => {
          return this.processGetOutLineMarkerLocation(response_);
        })).pipe(_observableCatch((response_: any) => {
            if (response_ instanceof HttpResponseBase) {
                try {
                    return this.processGetOutLineMarkerLocation(<any>response_);
                } catch (e) {
                    return <Observable<void>><any>_observableThrow(e);
                }
            } else {
                return <Observable<void>><any>_observableThrow(response_);
            }
        }));
      }
      protected processGetOutLineMarkerLocation(response: HttpResponseBase): Observable<any> {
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
     * @description 首页初次获取点位数据
     */
    getRealMarkerLocatoin(): Observable<void> {
      let url_ = this.baseUrl + '/File/GetRealDataList';
      let options_: any = {
        observe: 'response',
        responseType: 'blob',
        headers: new HttpHeaders({
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        })
      };
      return this.http.request('get', url_, options_).pipe(_observableMergeMap((response_: any) => {
        return this.processGetRealMarkerLocation(response_);
      })).pipe(_observableCatch((response_: any) => {
          if (response_ instanceof HttpResponseBase) {
              try {
                  return this.processGetRealMarkerLocation(<any>response_);
              } catch (e) {
                  return <Observable<void>><any>_observableThrow(e);
              }
          } else {
              return <Observable<void>><any>_observableThrow(response_);
          }
      }));
    }
    protected processGetRealMarkerLocation(response: HttpResponseBase): Observable<any> {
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
     * @description 获取休眠标签
     */
    getSleepRealDataList(): Observable<void> {
        let url_ = this.baseUrl + '/File/GetSleepRealDataList';
        let options_: any = {
          observe: 'response',
          responseType: 'blob',
          headers: new HttpHeaders({
            'Content-Type': 'application/json',
            'Accept': 'application/json'
          })
        };
        return this.http.request('get', url_, options_).pipe(_observableMergeMap((response_: any) => {
          return this.processGetSleepMarkerLocation(response_);
        })).pipe(_observableCatch((response_: any) => {
            if (response_ instanceof HttpResponseBase) {
                try {
                    return this.processGetSleepMarkerLocation(<any>response_);
                } catch (e) {
                    return <Observable<void>><any>_observableThrow(e);
                }
            } else {
                return <Observable<void>><any>_observableThrow(response_);
            }
        }));
      }
      protected processGetSleepMarkerLocation(response: HttpResponseBase): Observable<any> {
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
    }
    else {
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
