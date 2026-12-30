import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';

@Injectable()
export class appServices {
    // 公共变量管理
    public globalVar: object = {};

    setGlobal(data: any) {
        this.globalVar = Object.assign(this.globalVar, data);
    }
    getGlobal() {
        return this.globalVar;
    }
    getGlobalByKey(key: string) {
      return this.globalVar[key];
    }
}