import { Injectable } from '@angular/core';
// import { AppConsts } from '@shared/AppConsts';
// import { XmlHttpRequestHelper } from '@shared/helpers/XmlHttpRequestHelper';
import { TreeNode } from 'primeng/api';
import Feature from 'ol/Feature';
// import Geometry from 'ol/geom/Geometry';
import { CalculateService, IMapAxis } from '@app/shared/common/calculate.service';

let isDrawDisplayLayer: boolean;
@Injectable()
export class DisplayService extends CalculateService {

  public layerTreeData: TreeNode[];
  public displayAreaLayerFeatures: any[];
  public parentsOriginal: any[];
  public superUser: any[] = ['admin', 'cadmin', 'hfadmin', 'qmadmin'];
  

  constructor(treeData = [], features = [], parents = []) {
    super();
    this.layerTreeData = treeData;
    this.displayAreaLayerFeatures = features;
    this.parentsOriginal = parents;
    // console.log(this.parentsOriginal)
  }
  // 判断当前点位是否属于当前角色和显示区域
  JudgeMacIsBelongDisplay(markerTreeNode: any, geo: any, macAddr: string): boolean {
    let baseInfo = window.localStorage.getItem('baseInfo');
    let rootParent = this.parentsOriginal.find(item => !item.parentId);
    // console.log()
    let isCatch = false;
    if (baseInfo) {
      let superUserName = 'admin';
      // 判断点位是否属于角色所属组织
      baseInfo = JSON.parse(baseInfo);
      let username = baseInfo['loginUserName'] ? baseInfo['loginUserName'] : baseInfo["userName"];
      let aOrganizationId = baseInfo['organizationIds'].split(',');
      // if (baseInfo['userName'] === superUserName || aOrganizationId.includes(String(rootParent['id']))) {
      //   return true;
      // }
      if(this.superUser.includes(username)|| aOrganizationId.includes(String(rootParent['id']))) {
        return true
      }
      // console.log(markerTreeNode['data'])
      const { parentId: markParentId } = markerTreeNode['data'];
      if (aOrganizationId.includes(String(markParentId))) {
        return true;
      } else {
        let isExit = this.judgeBelongParent(markParentId, aOrganizationId);
        if (isExit) {
          isCatch = true;
        } else {
          // 如果不在组织内，就判断是否在显示区域内
          isCatch = this.judgeIsAreaByCoord(geo);
        }
        // for(let i=0; i<aOrganizationId.length; i++) {
        //   let oId = Number(aOrganizationId[i]);
        //   // 判断标签的父级是否处于显示角色中
        //   console.log('markParentId', markParentId)
        //   let isExit = this.judgeBelongParent(markParentId, oId);
        //   if (isExit) {
        //     isCatch = true;
        //     break;
        //   } else {
        //     // 如果不在组织内，就判断是否在显示区域内
        //     isCatch = this.judgeIsAreaByCoord(geo);
        //     break;
        //   }
        // }
      }
      return isCatch;
    }
  }
  /**
   * 
   * @param markParentId 标签的父级ID
   * @param oParentIds 所属组织ID
   */
  judgeBelongParent(markParentId: number, oParentIds: any[]): boolean {
    if (this.parentsOriginal.length > 0) {
      return this.getMarkParentIdParent(markParentId, oParentIds);
    } else {
      return false;
    }
  }
  /**
   * 
   * @param mParentId 标签的父级ID
   * @param oParentIds 需要对比的组织ID
   */
  getMarkParentIdParent(mParentId: number, oParentIds: any[]): boolean {
    let isBelong: boolean;
    if (mParentId) {
      for (let i=0; i<this.parentsOriginal.length; i++) {
        let item = this.parentsOriginal[i];
        if (item['id'] === mParentId) {
          // console.log(item)
          if (item['parentId'] && oParentIds.includes(String(item['parentId']))) {
            // console.log(mParentId, oParentId)
            isBelong = true;
            break;
          } else {
            return this.getMarkParentIdParent(item['parentId'], oParentIds);
          }
        }
      }
    }
    return isBelong;
  }
  // 根据坐标判断坐标是否在显示区域内
  judgeIsAreaByCoord(geo: any) {
    const { mapcode, x, y } = geo;
    let xG = Number(x), yG = Number(y);
    if (mapcode !== 0) {
      let datalayer = this.layerTreeData[0].children.find(
        (p) => p.data.lMap.code === parseInt(mapcode) + 1
      );
      if (datalayer) {
        let coord = this.coordConversion(datalayer, [xG, yG]);
        xG = coord[0];
        yG = coord[1];
      }
    }
    yG = this.layerTreeData[0]['data']['lMap']['height'] - yG;
    let features = this.displayAreaLayerFeatures;
    let isIn = false;
    // console.log(features)
    for (let i = 0; i < features.length; i++) {
      let feature = features[i] as Feature;
      if (feature) {
        let geo = feature.getGeometry();
        isIn = geo.intersectsCoordinate([xG, yG]);
        if (isIn) {
          break;
        }
      } else {
        break;
      }
    }
    // console.log(isIn)
    return isIn;
  }
  // 将分图坐标投影成总图
  coordConversion(datalayer: any, coord: any) {
    let mapAxis: IMapAxis = {
			leftTopX: datalayer.data.lMap.relatedLeftTopX,
			leftTopY: datalayer.data.lMap.relatedLeftTopY,
			rightBottomX: datalayer.data.lMap.relatedpRigthBottomX,
			rightBottomY: datalayer.data.lMap.relatedpRigthBottomY
    };
    return this.GetMasterPoint(
      mapAxis,
      coord,
      datalayer.data.lMap.splitType,
      datalayer.data.lMap.width,
      datalayer.data.lMap.height
    );
  }
  // 判断是否在区域内
	isInArea(feature: Feature, coordinate: any[]) {
		let geo = feature.getGeometry();
		return geo.intersectsCoordinate(coordinate);
	}
}