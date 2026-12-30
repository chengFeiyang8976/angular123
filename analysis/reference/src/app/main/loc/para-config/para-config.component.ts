import {
  Component,
  OnInit,
  Injector,
  OnDestroy,
  ViewChild,
  AfterViewInit,
} from '@angular/core';
import { AppComponentBase } from '@shared/common/app-component-base';
import { SelectItem } from 'primeng/api';
import {
  ParaConfigSettingServiceProxy, ParaConfigSettingDto, CreateOrEditParaConfigSettingDto
} from '@shared/service-proxies/service-proxies';
import { LazyLoadEvent } from 'primeng/components/common/lazyloadevent';
import * as moment from 'moment';
import { AppConsts } from '@shared/AppConsts';
import * as internal from 'assert';

@Component({
  selector: 'app-para-config',
  templateUrl: './para-config.component.html',
  styleUrls: ['./para-config.component.css'],
  styles: [`
  :host >>> .ant-switch-inner {   
    font-size: 16px;    
    }
  
  `]
})
export class ParaConfigComponent extends AppComponentBase
  implements OnInit, AfterViewInit, OnDestroy {
  form_title: CreateOrEditParaConfigSettingDto = new CreateOrEditParaConfigSettingDto();//系统标题
  form_UseTimeFlag: CreateOrEditParaConfigSettingDto = new CreateOrEditParaConfigSettingDto();//系统使用时间限制是否开启
  form_UseTime: CreateOrEditParaConfigSettingDto = new CreateOrEditParaConfigSettingDto();//系统使用时间
  form_DistanceLevel:CreateOrEditParaConfigSettingDto = new CreateOrEditParaConfigSettingDto();//轨迹距离断开门限
  form_TimeLevel:CreateOrEditParaConfigSettingDto = new CreateOrEditParaConfigSettingDto();//轨迹时间断开门限
  form_AStarIsOpen:CreateOrEditParaConfigSettingDto = new CreateOrEditParaConfigSettingDto();//A星算法是否开启
  form_KaermanIsOpen:CreateOrEditParaConfigSettingDto = new CreateOrEditParaConfigSettingDto();//卡尔曼滤波算法是否开启
  form_KaermanPointNumber:CreateOrEditParaConfigSettingDto = new CreateOrEditParaConfigSettingDto();//卡尔曼滤波参考点位个数
  form_linearSmoothIsOpen:CreateOrEditParaConfigSettingDto = new CreateOrEditParaConfigSettingDto();//是否开启拟合平滑
  form_linearSmoothNumber:CreateOrEditParaConfigSettingDto = new CreateOrEditParaConfigSettingDto();//拟合平滑点数
  form_GridSize:CreateOrEditParaConfigSettingDto = new CreateOrEditParaConfigSettingDto();//黑白图基础宫格大小(米)
  userTimeFlag:boolean=false;
  aStarFlag:boolean=false;
  kaermanFlag:boolean=false;
  kaermanPointNumber:number=2;
  linearSmoothFlag:boolean=false;
  linearSmoothNumber:number=2;
  constructor(
    injector: Injector,
    private _paraConfigSettingServiceProxy: ParaConfigSettingServiceProxy
  ) {
    super(injector);
  }
  ngOnInit() {
    this.getAllParaSetting();
  }
  ngAfterViewInit() {

  }
  ngOnDestroy() {

  }
  btnClick1(){
    //轨迹距离断开门限
    if (this.form_DistanceLevel.paraConfigValue != '') {
      if (!this.validateIsNumber(this.form_DistanceLevel.paraConfigValue)) {
        this.pMessage.add({ severity: 'warn', key: 'tc', summary: '名称只支持数字1' });
        return;
      }
    }
    this.form_DistanceLevel.paraConfigName = 'DistanceLevel';
    this.form_DistanceLevel.paraConfigDisplayName = '轨迹距离断开门限（米）';
    this.form_DistanceLevel.remake = '';
    this.form_DistanceLevel.tenantId = 1;
    //轨迹时间断开门限
    if (this.form_TimeLevel.paraConfigValue != '') {
      if (!this.validateIsNumber(this.form_TimeLevel.paraConfigValue)) {
        this.pMessage.add({ severity: 'warn', key: 'tc', summary: '名称只支持数字2' });
        return;
      }
    }
    this.form_TimeLevel.paraConfigName = 'TimeLevel';
    this.form_TimeLevel.paraConfigDisplayName = '轨迹时间断开门限（秒）';
    this.form_TimeLevel.remake = '';
    this.form_TimeLevel.tenantId = 1;
    //A星算法是否开启
    this.form_AStarIsOpen.paraConfigDisplayName = 'A星算法是否开启';
    this.form_AStarIsOpen.paraConfigName = 'AStarIsOpen';
    this.form_AStarIsOpen.tenantId = 1;
    this.form_AStarIsOpen.remake = '';
    if (this.aStarFlag == true) {
      this.form_AStarIsOpen.paraConfigValue = String(true);
    } else {
      this.form_AStarIsOpen.paraConfigValue = String(false);
    }
    //卡尔曼滤波算法是否开启
    this.form_KaermanIsOpen.paraConfigDisplayName = '卡尔曼滤波算法是否开启';
    this.form_KaermanIsOpen.paraConfigName = 'KaermanIsOpen';
    this.form_KaermanIsOpen.tenantId = 1;
    this.form_KaermanIsOpen.remake = '';
    if (this.kaermanFlag == true) {
      this.form_KaermanIsOpen.paraConfigValue = String(true);
    } else {
      this.form_KaermanIsOpen.paraConfigValue = String(false);
    }
    //卡尔曼滤波参考点位个数
    this.form_KaermanPointNumber.paraConfigDisplayName = '卡尔曼滤波参考点位个数';
    this.form_KaermanPointNumber.paraConfigName = 'KaermanPointNumber';
    this.form_KaermanPointNumber.tenantId = 1;
    this.form_KaermanPointNumber.remake = '';
    if (this.kaermanPointNumber == 2) {
      this.form_KaermanPointNumber.paraConfigValue = String(2);
    } else if (this.kaermanPointNumber == 5) {
      this.form_KaermanPointNumber.paraConfigValue = String(5);
    }else {
      this.form_KaermanPointNumber.paraConfigValue = String(7);
    }
    //是否开启拟合平滑
    this.form_linearSmoothIsOpen.paraConfigDisplayName = '是否开启拟合平滑';
    this.form_linearSmoothIsOpen.paraConfigName = 'linearSmoothIsOpen';
    this.form_linearSmoothIsOpen.tenantId = 1;
    this.form_linearSmoothIsOpen.remake = '';
    if (this.linearSmoothFlag == true) {
      this.form_linearSmoothIsOpen.paraConfigValue = String(true);
    } else {
      this.form_linearSmoothIsOpen.paraConfigValue = String(false);
    }
    //拟合平滑参考点位个数
    this.form_linearSmoothNumber.paraConfigDisplayName = '拟合平滑参考点位个数';
    this.form_linearSmoothNumber.paraConfigName = 'linearSmoothNumber';
    this.form_linearSmoothNumber.tenantId = 1;
    this.form_linearSmoothNumber.remake = '';
    if (this.linearSmoothNumber == 2) {
      this.form_linearSmoothNumber.paraConfigValue = String(2);
    } else if (this.linearSmoothNumber == 5) {
      this.form_linearSmoothNumber.paraConfigValue = String(5);
    }else {
      this.form_linearSmoothNumber.paraConfigValue = String(7);
    }

     //黑白图基础宫格大小(米)
     if (this.form_GridSize.paraConfigValue != '') {
      if (!this.validateIsNumber(this.form_GridSize.paraConfigValue)) {
        this.pMessage.add({ severity: 'warn', key: 'tc', summary: '名称只支持数字3' });
        return;
      }
    }
    this.form_GridSize.paraConfigName = 'GridSize';
    this.form_GridSize.paraConfigDisplayName = '黑白图基础宫格大小(米)';
    this.form_GridSize.remake = '';
    this.form_GridSize.tenantId = 1;

    let _this = this;
    let dtos=new Array();
    dtos.push(this.form_DistanceLevel);
    dtos.push(this.form_TimeLevel);
    dtos.push(this.form_AStarIsOpen);   
    dtos.push(this.form_KaermanIsOpen);   
    dtos.push(this.form_KaermanPointNumber);   
    dtos.push(this.form_linearSmoothIsOpen);   
    dtos.push(this.form_linearSmoothNumber);   
    dtos.push(this.form_GridSize);        
    this._paraConfigSettingServiceProxy.createOrEdit(dtos).subscribe(res => {       
        _this.pMessage.add({ severity: 'success', key: 'tc', summary: '设置成功！' });       
    });
  }
  btnClick() {
    if (this.form_UseTime.paraConfigValue != '') {
      if (!this.validateIsNumber(this.form_UseTime.paraConfigValue)) {
        this.pMessage.add({ severity: 'warn', key: 'tc', summary: '名称只支持数字' });
        return;
      }
    }
    this.form_UseTime.paraConfigName = 'UseTime';
    this.form_UseTime.paraConfigDisplayName = '系统使用授权时间（天）';
    this.form_UseTime.remake = '';
    this.form_UseTime.tenantId = 1;

    this.form_UseTimeFlag.paraConfigDisplayName = '系统使用时间限制是否开启';
    this.form_UseTimeFlag.paraConfigName = 'UseTimeFlag';
    this.form_UseTimeFlag.tenantId = 1;
    this.form_UseTimeFlag.remake = '';
    if (this.userTimeFlag == true) {
      this.form_UseTimeFlag.paraConfigValue = String(true);
    } else {
      this.form_UseTimeFlag.paraConfigValue = String(false);
    }

    this.form_title.paraConfigName = 'title';
    this.form_title.paraConfigDisplayName = '标题';
    this.form_title.remake = '';
    this.form_title.tenantId = 1;

    let _this = this;
    let dtos=new Array();
    dtos.push(this.form_UseTime);
    dtos.push(this.form_UseTimeFlag);
    dtos.push(this.form_title);   
    this._paraConfigSettingServiceProxy.createOrEdit(dtos).subscribe(res => {       
        _this.pMessage.add({ severity: 'success', key: 'tc', summary: '设置成功！' });       
    });
  }
  //下拉绑定
  selectNumberType(event, label: string) {
    if(label=='KaermanPointNumber'){
      this.form_KaermanPointNumber.paraConfigValue=String(event);
      this.kaermanPointNumber=Number(event);
    }
    if(label=='linearSmoothNumber'){
      this.form_linearSmoothNumber.paraConfigValue=String(event);
      this.linearSmoothNumber=Number(event);
    }
}
  //开关切换事件
  switchChangeFlag(value) {
    console.log('chen         ' + value);
    this.userTimeFlag=value;
    this.form_UseTimeFlag.paraConfigValue = String(value);  
  }
  switchChangeFlag1(value) {
    console.log('chen         ' + value);
    this.aStarFlag=value;
    this.form_AStarIsOpen.paraConfigValue = String(value);  
  }
  switchChangeFlag2(value) {
    console.log('chen         ' + value);
    this.kaermanFlag=value;
    this.form_KaermanIsOpen.paraConfigValue = String(value);  
  }
  switchChangeFlag3(value) {
    console.log('chen         ' + value);
    this.linearSmoothFlag=value;
    this.form_linearSmoothIsOpen.paraConfigValue = String(value);  
  }
  // 获取所有参数配置数据
  getAllParaSetting() {
    let _this = this;
    _this._paraConfigSettingServiceProxy.getAll().subscribe((res: any) => {
      console.log(res);
      res.forEach(element => {
        if (element.paraConfigName == 'title') {
          console.log(element);
          _this.form_title.id = element.id;
          _this.form_title.paraConfigName = element.paraConfigName;
          _this.form_title.paraConfigDisplayName = element.paraConfigDisplayName;
          _this.form_title.paraConfigValue = element.paraConfigValue;
          _this.form_title.remake = element.remake;
          _this.form_title.tenantId = element.tenantId;
        }
        if (element.paraConfigName == 'UseTimeFlag') {
          console.log(element);
          _this.form_UseTimeFlag.id = element.id;
          _this.form_UseTimeFlag.paraConfigName = element.paraConfigName;
          _this.form_UseTimeFlag.paraConfigDisplayName = element.paraConfigDisplayName;
          _this.form_UseTimeFlag.paraConfigValue = element.paraConfigValue;
          _this.form_UseTimeFlag.remake = element.remake;
          _this.form_UseTimeFlag.tenantId = element.tenantId;
          if(element.paraConfigValue=='true'){
            this.userTimeFlag=true;
          }else{
            this.userTimeFlag=false;
          }
        }
        if (element.paraConfigName == 'UseTime') {
          console.log(element);
          _this.form_UseTime.id = element.id;
          _this.form_UseTime.paraConfigName = element.paraConfigName;
          _this.form_UseTime.paraConfigDisplayName = element.paraConfigDisplayName;
          _this.form_UseTime.paraConfigValue = element.paraConfigValue;
          _this.form_UseTime.remake = element.remake;
          _this.form_UseTime.tenantId = element.tenantId;
        }

        if (element.paraConfigName == 'DistanceLevel') {
          console.log(element);
          _this.form_DistanceLevel.id = element.id;
          _this.form_DistanceLevel.paraConfigName = element.paraConfigName;
          _this.form_DistanceLevel.paraConfigDisplayName = element.paraConfigDisplayName;
          _this.form_DistanceLevel.paraConfigValue = element.paraConfigValue;
          _this.form_DistanceLevel.remake = element.remake;
          _this.form_DistanceLevel.tenantId = element.tenantId;
        }

        if (element.paraConfigName == 'TimeLevel') {
          console.log(element);
          _this.form_TimeLevel.id = element.id;
          _this.form_TimeLevel.paraConfigName = element.paraConfigName;
          _this.form_TimeLevel.paraConfigDisplayName = element.paraConfigDisplayName;
          _this.form_TimeLevel.paraConfigValue = element.paraConfigValue;
          _this.form_TimeLevel.remake = element.remake;
          _this.form_TimeLevel.tenantId = element.tenantId;
        }

        if (element.paraConfigName == 'AStarIsOpen') {
          console.log(element);
          _this.form_AStarIsOpen.id = element.id;
          _this.form_AStarIsOpen.paraConfigName = element.paraConfigName;
          _this.form_AStarIsOpen.paraConfigDisplayName = element.paraConfigDisplayName;
          _this.form_AStarIsOpen.paraConfigValue = element.paraConfigValue;
          _this.form_AStarIsOpen.remake = element.remake;
          _this.form_AStarIsOpen.tenantId = element.tenantId;
          if(element.paraConfigValue=='true'){
            this.aStarFlag=true;
          }else{
            this.aStarFlag=false;
          }
        }

        if (element.paraConfigName == 'KaermanIsOpen') {
          console.log(element);
          _this.form_KaermanIsOpen.id = element.id;
          _this.form_KaermanIsOpen.paraConfigName = element.paraConfigName;
          _this.form_KaermanIsOpen.paraConfigDisplayName = element.paraConfigDisplayName;
          _this.form_KaermanIsOpen.paraConfigValue = element.paraConfigValue;
          _this.form_KaermanIsOpen.remake = element.remake;
          _this.form_KaermanIsOpen.tenantId = element.tenantId;
          if(element.paraConfigValue=='true'){
            this.kaermanFlag=true;
          }else{
            this.kaermanFlag=false;
          }
        }

        if (element.paraConfigName == 'KaermanPointNumber') {
          console.log(element);
          _this.form_KaermanPointNumber.id = element.id;
          _this.form_KaermanPointNumber.paraConfigName = element.paraConfigName;
          _this.form_KaermanPointNumber.paraConfigDisplayName = element.paraConfigDisplayName;
          _this.form_KaermanPointNumber.paraConfigValue = element.paraConfigValue;
          _this.form_KaermanPointNumber.remake = element.remake;
          _this.form_KaermanPointNumber.tenantId = element.tenantId;
          if(element.paraConfigValue=='2'){
            this.kaermanPointNumber=2;
          }else if(element.paraConfigValue=='5'){
            this.kaermanPointNumber=5;
          }else{
            this.kaermanPointNumber=7;
          }
        }

        if (element.paraConfigName == 'linearSmoothIsOpen') {
          console.log(element);
          _this.form_linearSmoothIsOpen.id = element.id;
          _this.form_linearSmoothIsOpen.paraConfigName = element.paraConfigName;
          _this.form_linearSmoothIsOpen.paraConfigDisplayName = element.paraConfigDisplayName;
          _this.form_linearSmoothIsOpen.paraConfigValue = element.paraConfigValue;
          _this.form_linearSmoothIsOpen.remake = element.remake;
          _this.form_linearSmoothIsOpen.tenantId = element.tenantId;
          if(element.paraConfigValue=='true'){
            this.linearSmoothFlag=true;
          }else{
            this.linearSmoothFlag=false;
          }
        }


        if (element.paraConfigName == 'linearSmoothNumber') {
          console.log(element);
          _this.form_linearSmoothNumber.id = element.id;
          _this.form_linearSmoothNumber.paraConfigName = element.paraConfigName;
          _this.form_linearSmoothNumber.paraConfigDisplayName = element.paraConfigDisplayName;
          _this.form_linearSmoothNumber.paraConfigValue = element.paraConfigValue;
          _this.form_linearSmoothNumber.remake = element.remake;
          _this.form_linearSmoothNumber.tenantId = element.tenantId;
          if(element.paraConfigValue=='2'){
            this.linearSmoothNumber=2;
          }else if(element.paraConfigValue=='5'){
            this.linearSmoothNumber=5;
          }else{
            this.linearSmoothNumber=7;
          }
        }

        if (element.paraConfigName == 'GridSize') {
          console.log(element);
          _this.form_GridSize.id = element.id;
          _this.form_GridSize.paraConfigName = element.paraConfigName;
          _this.form_GridSize.paraConfigDisplayName = element.paraConfigDisplayName;
          _this.form_GridSize.paraConfigValue = element.paraConfigValue;
          _this.form_GridSize.remake = element.remake;
          _this.form_GridSize.tenantId = element.tenantId;
        }

      });

    });
  }
}
