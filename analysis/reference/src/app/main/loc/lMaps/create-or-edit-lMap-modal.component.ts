import { Component, ViewChild, Injector, Output, EventEmitter } from '@angular/core';
import { ModalDirective } from 'ngx-bootstrap/modal';
import { finalize } from 'rxjs/operators';
import { LMapsServiceProxy, CreateOrEditLMapDto } from '@shared/service-proxies/service-proxies';
import { AppComponentBase } from '@shared/common/app-component-base';
import { AppConsts } from '@shared/AppConsts';
import { HttpResponse } from '@angular/common/http';


interface SnapParams {
    width: number;
    height: number;
}

@Component({
    selector: 'createOrEditLMapModal',
    styleUrls: [ './create-or-edit-lMap-modal.component.less' ],
    templateUrl: './create-or-edit-lMap-modal.component.html',
    styles: [`    :host >>> .ui-dialog .ui-dialog-titlebar {
        background: #014f68;
        color: #ffffff;
        border: 2px solid #023547;
    }
    :host >>> .ui-dialog .ui-dialog-content {
        background-color: #00202f;
        color: #00FFFF
    }`]
})
export class CreateOrEditLMapModalComponent extends AppComponentBase {
    @ViewChild('createOrEditModal', { static: true }) modal: ModalDirective;
    @Output() modalSave: EventEmitter<any> = new EventEmitter<any>();

    active: boolean;
    saving: boolean;
    isLoading: boolean;
    isLoading1: boolean;
    uploadUrl = '';
    uploadAStarUrl='';//A星算法对应图片地址
    mapUrl = '';
    aStarMapUrl='';//A星算法对应图片路径
    mapTitle = '地图';
    mapTitle1='地图';
    displayMap: boolean;
    displayMap1: boolean;
    lMap: CreateOrEditLMapDto = new CreateOrEditLMapDto();
    mapSnap: SnapParams = {
        width: 0,
        height: 0
    };

    constructor(
        injector: Injector,
        private _lMapsServiceProxy: LMapsServiceProxy
    ) {
        super(injector);
        this.uploadUrl = AppConsts.remoteServiceBaseUrl + '/File/UploadFilesToPath';
        this.uploadAStarUrl = AppConsts.remoteServiceBaseUrl + '/File/UploadAStarFilesToPath';
    }

    onUpload(event: any): void {
        let res: HttpResponse<any> = event.originalEvent;
        console.log(res);
        let path = res.body.result[0].path;
        this.lMap.filePath = path;
        this.mapUrl = AppConsts.remoteServiceBaseUrl + this.lMap.filePath;      
        // this.saving = false;
        this.isLoading = false;
    }
    onUpload1(event: any): void {
        let res: HttpResponse<any> = event.originalEvent;
        console.log(res);
        let path = res.body.result[0].path;
        this.lMap.workShop = path;        
        this.aStarMapUrl=AppConsts.remoteServiceBaseUrl + this.lMap.workShop;//暂时代替
        // this.saving = false;
        this.isLoading = false;
    }
    onBeforeLoad(event: any): void {
        this.isLoading = true;
        // this.saving = true;
    }
    onBeforeLoad1(event: any): void {
        this.isLoading1 = true;
        // this.saving = true;
    }
    onError(event: any): void {
        // this.saving = false;
        this.isLoading = false;
        this.pMessage.add({severity: 'error', key: 'tc', summary: '地图上传失败！'});
    }
    onError1(event: any): void {
        // this.saving = false;
        this.isLoading1 = false;
        this.pMessage.add({severity: 'error', key: 'tc', summary: '黑白地图上传失败！'});
    }
    onBeforeUpload(event: any): void {
        event.xhr.setRequestHeader('Authorization', 'Bearer ' + abp.auth.getToken());
    }
    show(lMapId?: number): void {
        let self = this;
        if (!lMapId) {
            this.lMap = new CreateOrEditLMapDto();
            this.lMap.id = lMapId;
            this.active = true;
            this.mapUrl = '';
            this.aStarMapUrl='';
            this.modal.show();
        } else {
            this._lMapsServiceProxy.getLMapForEdit(lMapId).subscribe(result => {
                self.lMap = result.lMap;
                self.mapUrl = AppConsts.remoteServiceBaseUrl + self.lMap.filePath;
                self.aStarMapUrl = AppConsts.remoteServiceBaseUrl + self.lMap.workShop;
                self.mapTitle = self.lMap.name + '地图';
                self.splitTypeChange(self.lMap.splitType);
                self.active = true;
                self.modal.show();
            });
        }
    }
    // 保存
    save(): void {
        this.saving = true;
        const isValidate = this.checkParamsValidate(this.lMap.toJSON());
        if (isValidate) {
              this._lMapsServiceProxy.createOrEdit(this.lMap)
                .pipe(finalize(() => { this.saving = false; }))
                .subscribe(() => {
                  this.pMessage.add({severity: 'success', key: 'tc', summary: this.l('SavedSuccessfully')});
                  this.close();
                  this.modalSave.emit(null);
              });
        }
    }
    // 检测添加地图时的参数是否填写完整
    checkParamsValidate(params: any): boolean {
        for (let key in params) {
            if (['id', 'code', 'filePath', 'workShop', 'floor'].includes(key)) { continue; }
            if (typeof params[key] === 'undefined') {
                this.pMessage.add({severity: 'warn', key: 'tc', summary: '请完善地图参数！'});
                this.saving = false;
                return false;
            }
        }
        return true;
    }
    close(): void {
        this.active = false;
        this.modal.hide();
    }
    splitTypeChange(event: any): void {
        let type = Number(event);
        this.mapSnap.width = this.lMap.width;
        this.mapSnap.height = this.lMap.height;
        switch (type) {
            case 0:
                break;
            case 1:
                this.mapSnap.height = this.lMap.height / 2;
                break;
            case 2:
                this.mapSnap.width = this.lMap.width / 2;
                break;
            case 3:
                this.mapSnap.height = this.lMap.height / 3;
                break;
            case 4:
                this.mapSnap.width = this.lMap.width / 2;
                break;
            case 5:
                this.mapSnap.width = this.lMap.width / 2;
                this.mapSnap.height = this.lMap.height / 2;
                break;
            case 6:
                this.mapSnap.height = this.lMap.height / 2;
                this.mapSnap.width = this.lMap.width / 3;
                break;
            case 7:
                this.mapSnap.height = this.lMap.height / 3;
                this.mapSnap.width = this.lMap.width / 2;
                break;
            default:
                break;
        }
    }
    // childToMaserMapAxis.leftTopX = masterMapAxis.leftTopX - childMapAxis.leftTopX * (masterMapAxis.rightBottomX - masterMapAxis.leftTopX) / (childMapAxis.rightBottomX - childMapAxis.leftTopX);
    // childToMaserMapAxis.leftTopY = masterMapAxis.leftTopY - childMapAxis.leftTopY*
    // (masterMapAxis.rightBottomY - masterMapAxis.leftTopY) / (childMapAxis.rightBottomY - childMapAxis.leftTopY);
    //右下X
    // 	childToMaserMapAxis.rightBottomX = masterMapAxis.rightBottomX + (width - childMapAxis.rightBottomX)*
    //     (masterMapAxis.rightBottomX - masterMapAxis.leftTopX) / (childMapAxis.rightBottomX - childMapAxis.leftTopX);
    // //右下Y
    // childToMaserMapAxis.rightBottomY = masterMapAxis.rightBottomY + (height - childMapAxis.rightBottomY)*
    //     (masterMapAxis.rightBottomY - masterMapAxis.leftTopY) / (childMapAxis.rightBottomY - childMapAxis.leftTopY);
    changeInputValue(event: Event, name: string) {
        this.splitTypeChange(this.lMap.splitType);
        this.lMap[name] = event;
        let relatedLeftTopX = Math.ceil(
            this.lMap.cankaoFullMapLeftTopX - this.lMap.cankaoCurrentLeftTopX *
            (this.lMap.cankaoFullMapRigthBottomX - this.lMap.cankaoFullMapLeftTopX) /
            (this.lMap.cankaoCurrentRigthBottomX - this.lMap.cankaoCurrentLeftTopX));

        this.lMap.relatedLeftTopX = relatedLeftTopX;
        let relatedLeftTopY = Math.ceil(
            this.lMap.cankaoFullMapLeftTopY - this.lMap.cankaoCurrentLeftTopY *
            (this.lMap.cankaoFullMapRigthBottomY - this.lMap.cankaoFullMapLeftTopY) /
            (this.lMap.cankaoCurrentRigthBottomY - this.lMap.cankaoCurrentLeftTopY));

        this.lMap.relatedLeftTopY = relatedLeftTopY;
        let relatedpRigthBottomX = Math.ceil(
            this.lMap.cankaoFullMapRigthBottomX + (this.mapSnap.width - this.lMap.cankaoCurrentRigthBottomX) *
            (this.lMap.cankaoFullMapRigthBottomX - this.lMap.cankaoFullMapLeftTopX) /
            (this.lMap.cankaoCurrentRigthBottomX - this.lMap.cankaoCurrentLeftTopX));
        this.lMap.relatedpRigthBottomX = relatedpRigthBottomX;
        let relatedpRigthBottomY = Math.ceil(
          this.lMap.cankaoFullMapRigthBottomY + (this.mapSnap.height - this.lMap.cankaoCurrentRigthBottomY) *
          (this.lMap.cankaoFullMapRigthBottomY - this.lMap.cankaoFullMapLeftTopY) /
          (this.lMap.cankaoCurrentRigthBottomY - this.lMap.cankaoCurrentLeftTopY));
        this.lMap.relatedpRigthBottomY = relatedpRigthBottomY;
    }

    viewMap(event: any) {
      this.displayMap = true;
    }
    viewMap1(event: any) {
        this.displayMap1 = true;
      }
    // 分割类型选择触发
    selectSplit(event: any) {
        this.lMap.splitType = event;
        this.splitTypeChange(event);
        this.changeInputValue(event, 'splitType');
    }
}
