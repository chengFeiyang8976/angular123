import { Injectable } from '@angular/core';
import { TreeNode } from 'primeng/api';
export enum PTreeFindIdType {
    MarkerID,
    MacID
}


@Injectable({
    providedIn: 'root'
})
export class OlmapService {

    constructor() { }
    findTreeNodeRecursive(node: TreeNode, findId, findIdType: PTreeFindIdType): TreeNode {

        if (findIdType === PTreeFindIdType.MarkerID) {
            if (node.data.markerId === findId) {
                return node;
            }
        } else {
            if (node.data.locationMaker && node.data.locationMaker.identifyID === findId) {
                return node;
            }
        }
        if (node.children) {
            for (let n of node.children) {
                let res = this.findTreeNodeRecursive(n, findId, findIdType);
                if (res) {
                    return res;
                }
            }
        }

    }
    findTreeNodeRecursiveDevice(node: TreeNode, findId, findIdType: PTreeFindIdType): TreeNode {

        if (findIdType === PTreeFindIdType.MarkerID) {
            if (node.data.markerId === findId) {
                return node;
            }
        } else {            
            if (node.data.deviceCardDto && node.data.deviceCardDto.cardSN === findId) {
                return node;
            }
        }
        if (node.children) {
            for (let n of node.children) {
                let res = this.findTreeNodeRecursiveDevice(n, findId, findIdType);
                if (res) {
                    return res;
                }
            }
        }

    }
    findTreeNodeByID(node: TreeNode, findId): TreeNode {

        if (node.data.id === findId) {
            return node;
        }
        if (node.children) {
            for (let n of node.children) {
                let res = this.findTreeNodeByID(n, findId);
                if (res) {
                    return res;
                }
            }
        }
    }

    isOnline(property: string) {
        return function (a, b) {
            let av = a.data[property];
            let bv = b.data[property];

            if (!av && bv) {
                return 1;
            }
            if (av && !bv) {
                return -1;
            }

            // if (av > bv) {
            //     return -1;
            // }
            // if (av < bv) {
            //     return 1;
            // }
            return 0;
        };
    }
}
