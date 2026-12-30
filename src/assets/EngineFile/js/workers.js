
this.onmessage = function (event) {
    //1.获取主线程通过消息传递的数据

    let data = event.data;
    //console.log(data);
    let x = data.x;
    let y = data.y;
    let macAddr = data.macAddr;
    let astarinfo = data.g_map2d;
    let IsJump=data.IsJump;
    let mapCode_=data.mapCode_;
    let AllMarks=data.AllMarks;
    let g_map2d = []; // A星算法数组
    //console.log(g_map2d.length+' '+astarinfo.length);
    if (g_map2d.length != astarinfo.length) {
        astarinfo.forEach(element => {
            var map2d = Array2D(element.byteYLength, element.byteXLength);
            var astarinfo = element.datainfo;
            for (var i = 0; i < element.byteXLength; i++) {
                for (var j = 0; j < element.byteYLength; j++) {
                    map2d.data[j][i] = Number(astarinfo.slice(0, 1));
                    astarinfo = astarinfo.slice(1);
                }
            }           
            g_map2d.push({
                datainfo: map2d,
                gridSize: element.gridSize,
                mapCode: element.mapCode,
                byteYLength: element.byteYLength,
                byteXLength: element.byteXLength
            });
        })
    }
    
    

   
    //前台A星算法逻辑
    if (g_map2d.length == 0) {
        //不存在A星算法数组 发什么数据显示什么数据        
        let pointObj = {
            id: macAddr,
            type: "location2",
            points: [{ x: x, y: y }],
            height: 0,
            map: mapCode_,
            connect: true
        };
        if (IsJump) {
            pointObj = {
                id: macAddr,
                type: "location2",
                points: [{ x: x, y: y }],
                height: 0,
                map: mapCode_,
                connect: false
            };
        }
        //console.log(JSON.stringify(pointObj));
        // 传入人员位置信息接口  
        //3.worker线程以消息的方式将结果通知主线程
        this.postMessage(pointObj);
        //this.THREE_APP3D.setPoints(pointObj);
    } else {
        //存在A星算法数组 判断是否有该图数组
        var containFlag = false;
        var datainfo = null;
        var gridSize = null;
        var byteYLength = null;
        var byteXLength = null;
        g_map2d.forEach(element => {
            if (element.mapCode == mapCode_) {
                containFlag = true;
                datainfo = element.datainfo;
                gridSize = element.gridSize;
                byteYLength = element.byteYLength;
                byteXLength = element.byteXLength;
            }
        });

        if (containFlag) {
            //A星算法存在该图数组
            var currentPosition = GetCurrentPOsition(x, y, gridSize);//获取当前数组坐标
            console.log(currentPosition);
            //判断该点是否为模型
            if (datainfo.data[currentPosition.x][currentPosition.y] == 1) {
                //该点为模型
                var resultCurrentPoint = GetRightPosition(datainfo, currentPosition.x, currentPosition.y, byteYLength, byteXLength);
                console.log(resultCurrentPoint);
                //判断是否需要跳转
                if (IsJump) {
                    let pointObj = {
                        id: macAddr,
                        type: "location2",
                        points: [{ x: resultCurrentPoint.x * gridSize + gridSize / 2, y: resultCurrentPoint.y * gridSize + gridSize / 2 }],
                        height: 0,
                        map: mapCode_,
                        connect: false//不平滑
                    };
                   // console.log(JSON.stringify(pointObj));
                    //3.worker线程以消息的方式将结果通知主线程
                    this.postMessage(pointObj);
                } else {
                    if (AllMarks != null) {
                        if (AllMarks[0].mapcode == mapCode_) {
                            var prePosition = GetCurrentPOsition(AllMarks[0].loc_x, AllMarks[0].loc_y, gridSize);//获取上一点数组坐标 同一张图
                            //判断上一点是否为模型
                            if (datainfo.data[prePosition.x][prePosition.y] == 1) {
                                //该点为模型
                                prePosition = GetRightPosition(datainfo, prePosition.x, prePosition.y, byteYLength, byteXLength);
                            }
                            //判断两点间是否存在模型
                            var calresult = Calculate(prePosition.x * gridSize + gridSize / 2, byteXLength * gridSize - prePosition.y * gridSize + gridSize / 2, resultCurrentPoint.x * gridSize + gridSize / 2, byteXLength * gridSize - resultCurrentPoint.y * gridSize + gridSize / 2);
                            var IsExitModel = false;
                           // console.log(calresult.kvalue + " " + calresult.bvalue);
                            if (calresult.kvalue != -1 && calresult.bvalue != -1) {
                                if (prePosition.x * gridSize + gridSize / 2 < resultCurrentPoint.x * gridSize + gridSize / 2) {
                                    var oX = prePosition.x * gridSize + gridSize / 2;
                                    while (resultCurrentPoint.x * gridSize + gridSize / 2 > oX) {
                                        oX = oX + 1;
                                        var oy = byteXLength * gridSize - Math.trunc(calresult.kvalue * oX + calresult.bvalue);
                                        var geoPos = GetCurrentPOsition(oX, oy, gridSize);
                                        if (datainfo.data[geoPos.x][geoPos.y] == 1) {
                                            IsExitModel = true;
                                            break;
                                        }
                                    }
                                } else {
                                    var oX = resultCurrentPoint.x * gridSize + gridSize / 2;
                                    while (prePosition.x * gridSize + gridSize / 2 > oX) {
                                        oX = oX + 1;
                                        var oy = byteXLength * gridSize - Math.trunc(calresult.kvalue * oX + calresult.bvalue);
                                        var geoPos = GetCurrentPOsition(oX, oy, gridSize);
                                        if (datainfo.data[geoPos.x][geoPos.y] == 1) {
                                            IsExitModel = true;
                                            break;
                                        }
                                    }
                                }
                            } else {
                                IsExitModel = true;
                            }
                            if (IsExitModel) {
                                //两点间存在模型 使用A星算法
                                //使用A星算法
                                var aStar = AStar(datainfo, Point1(prePosition.x, prePosition.y), Point1(resultCurrentPoint.x, resultCurrentPoint.y));
                              //  console.log(prePosition.x + " " + prePosition.y + " " + resultCurrentPoint.x + " " + resultCurrentPoint.y);
                                var pathList = aStar.start();
                                let points = [];
                              //  console.log(pathList);
                                if (pathList == null || pathList.length == 0 || pathList.length > 30) {
                                    let pointObj = {
                                        id: macAddr,
                                        type: "location2",
                                        points: [{ x: resultCurrentPoint.x * gridSize + gridSize / 2, y: resultCurrentPoint.y * gridSize + gridSize / 2 }],
                                        height: 0,
                                        map: mapCode_,
                                        connect: false//不平滑
                                    };
                                  //  console.log(JSON.stringify(pointObj));
                                    //3.worker线程以消息的方式将结果通知主线程
                                    this.postMessage(pointObj);
                                } else {
                                    for (var point2 of pathList) {
                                        points.push({ x: point2.x * gridSize + gridSize / 2, y: point2.y * gridSize + gridSize / 2 });
                                    }
                                    let pointObj = {
                                        id: macAddr,
                                        type: "location2",
                                        points: points,
                                        height: 0,
                                        map: mapCode_,
                                        connect: true//平滑
                                    };
                                    //console.log(JSON.stringify(pointObj));
                                    //3.worker线程以消息的方式将结果通知主线程
                                    this.postMessage(pointObj);
                                }
                            } else {
                                //两点间不存在模型 直接直线移动
                                let pointObj = {
                                    id: macAddr,
                                    type: "location2",
                                    points: [{ x: resultCurrentPoint.x * gridSize + gridSize / 2, y: resultCurrentPoint.y * gridSize + gridSize / 2 }],
                                    height: 0,
                                    map: mapCode_,
                                    connect: true//平滑
                                };
                               // console.log(JSON.stringify(pointObj));
                                //3.worker线程以消息的方式将结果通知主线程
                                this.postMessage(pointObj);
                            }
                        } else {
                            //不同地图
                            let pointObj = {
                                id: macAddr,
                                type: "location2",
                                points: [{ x: resultCurrentPoint.x * gridSize + gridSize / 2, y: resultCurrentPoint.y * gridSize + gridSize / 2 }],
                                height: 0,
                                map: mapCode_,
                                connect: false//不平滑
                            };
                           // console.log(JSON.stringify(pointObj));
                            //3.worker线程以消息的方式将结果通知主线程
                            this.postMessage(pointObj);
                        }
                    }
                }

            } else {
                //该点位为正常非模型点位
                //判断是否需要跳转
                if (IsJump) {
                    let pointObj = {
                        id: macAddr,
                        type: "location2",
                        points: [{ x: currentPosition.x * gridSize + gridSize / 2, y: currentPosition.y * gridSize + gridSize / 2 }],
                        height: 0,
                        map: mapCode_,
                        connect: false//不平滑
                    };
                    //console.log(JSON.stringify(pointObj));
                    //3.worker线程以消息的方式将结果通知主线程
                    this.postMessage(pointObj);
                } else {
                    if (AllMarks != null) {
                       // console.log(AllMarks[0]);
                        if (AllMarks[0].mapcode == mapCode_) {
                            var prePosition = GetCurrentPOsition(AllMarks[0].loc_x, AllMarks[0].loc_y, gridSize);//获取上一点数组坐标 同一张图
                            //判断上一点是否为模型
                            if (datainfo.data[prePosition.x][prePosition.y] == 1) {
                                //该点为模型
                                prePosition = GetRightPosition(datainfo, prePosition.x, prePosition.y, byteYLength, byteXLength);
                            }
                            //判断两点间是否存在模型
                            var calresult = Calculate(prePosition.x * gridSize + gridSize / 2, byteXLength * gridSize - prePosition.y * gridSize + gridSize / 2, currentPosition.x * gridSize + gridSize / 2, byteXLength * gridSize - currentPosition.y * gridSize + gridSize / 2);
                            var IsExitModel = false;
                           // console.log(calresult.kvalue + " " + calresult.bvalue);
                            if (calresult.kvalue != -1 && calresult.bvalue != -1) {
                                if (prePosition.x * gridSize + gridSize / 2 < currentPosition.x * gridSize + gridSize / 2) {
                                    var oX = prePosition.x * gridSize + gridSize / 2;
                                    while (currentPosition.x * gridSize + gridSize / 2 > oX) {
                                        oX = oX + 1;
                                        var oy = byteXLength * gridSize - Math.trunc(calresult.kvalue * oX + calresult.bvalue);
                                        var geoPos = GetCurrentPOsition(oX, oy, gridSize);
                                        if (datainfo.data[geoPos.x][geoPos.y] == 1) {
                                            IsExitModel = true;
                                            break;
                                        }
                                    }
                                } else {
                                    var oX = currentPosition.x * gridSize + gridSize / 2;
                                    while (prePosition.x * gridSize + gridSize / 2 > oX) {
                                        oX = oX + 1;
                                        var oy = byteXLength * gridSize - Math.trunc(calresult.kvalue * oX + calresult.bvalue);
                                        var geoPos = GetCurrentPOsition(oX, oy, gridSize);
                                        if (datainfo.data[geoPos.x][geoPos.y] == 1) {
                                            IsExitModel = true;
                                            break;
                                        }
                                    }
                                }
                            } else {
                                IsExitModel = true;
                            }
                            if (IsExitModel) {
                                //两点间存在模型 使用A星算法
                                //使用A星算法
                                var aStar = AStar(datainfo, Point1(prePosition.x, prePosition.y), Point1(currentPosition.x, currentPosition.y));
                              //  console.log(prePosition.x + " " + prePosition.y + " " + currentPosition.x + " " + currentPosition.y);
                                var pathList = aStar.start();
                                let points = [];
                             //   console.log(pathList);
                                if (pathList == null || pathList.length == 0 || pathList.length > 30) {
                                    let pointObj = {
                                        id: macAddr,
                                        type: "location2",
                                        points: [{ x: currentPosition.x * gridSize + gridSize / 2, y: currentPosition.y * gridSize + gridSize / 2 }],
                                        height: 0,
                                        map: mapCode_,
                                        connect: false//不平滑
                                    };
                                 //   console.log(JSON.stringify(pointObj));
                                    //3.worker线程以消息的方式将结果通知主线程
                                    this.postMessage(pointObj);
                                } else {
                                    for (var point2 of pathList) {
                                        points.push({ x: point2.x * gridSize + gridSize / 2, y: point2.y * gridSize + gridSize / 2 });
                                    }
                                    let pointObj = {
                                        id: macAddr,
                                        type: "location2",
                                        points: points,
                                        height: 0,
                                        map: mapCode_,
                                        connect: true//平滑
                                    };
                                 //   console.log(JSON.stringify(pointObj));
                                    //3.worker线程以消息的方式将结果通知主线程
                                    this.postMessage(pointObj);
                                }
                            } else {                              
                                //两点间不存在模型
                                let pointObj = {
                                    id: macAddr,
                                    type: "location2",
                                    points: [{ x: currentPosition.x * gridSize + gridSize / 2, y: currentPosition.y * gridSize + gridSize / 2 }],
                                    height: 0,
                                    map: mapCode_,
                                    connect: true//平滑
                                };
                               // console.log(JSON.stringify(pointObj));
                                //3.worker线程以消息的方式将结果通知主线程
                                this.postMessage(pointObj);
                            }


                        } else {
                            //不同地图
                            let pointObj = {
                                id: macAddr,
                                type: "location2",
                                points: [{ x: currentPosition.x * gridSize + gridSize / 2, y: currentPosition.y * gridSize + gridSize / 2 }],
                                height: 0,
                                map: mapCode_,
                                connect: false//不平滑
                            };
                           // console.log(JSON.stringify(pointObj));
                            //3.worker线程以消息的方式将结果通知主线程
                            this.postMessage(pointObj);
                        }
                    }
                }
            }
        } else {
            let pointObj = {
                id: macAddr,
                type: "location2",
                points: [{ x: x, y: y }],
                height: 0,
                map: mapCode_,
                connect: true
            };
            if (IsJump) {
                pointObj = {
                    id: macAddr,
                    type: "location2",
                    points: [{ x: x, y: y }],
                    height: 0,
                    map: mapCode_,
                    connect: false
                };
            }
            // if(pointObj.id=='000000000176'){
            //     console.log(JSON.stringify(pointObj));
            // }
           
            //3.worker线程以消息的方式将结果通知主线程
            this.postMessage(pointObj);
        }
    }

     //4.关闭worker线程
     this.close();
}
//二维数组
 function Array2D(w, h, num) {
    var data = [];
    var default_num = num || 0;
    for (var x = 0; x < w; x++) {
        var temp = [];
        for (var y = 0; y < h; y++) {
            temp.push(default_num);
        }
        data.push(temp);
    }
    return {
        w: w,
        h: h,
        data: data,

        showArray2D: function () {
            var s = "";
            for (var y = 0; y < this.h; y++) {
                for (var x = 0; x < this.w; x++) {
                    s += this.data[x][y] + " ";
                }
                s += "\n";
            }
            console.log(s);
        }
    }
}

//点
 function Point1(x, y) {
    return {
        x: x,
        y: y,
        eq: function (other) {
            return this.x === other.x && this.y === other.y;
        }
    }
}

/*
    功能：
        创建AStar对象，进行寻路
    参数：
        map2d:Array2D类型的地图数组
        startPoint:Point类型的寻路起点
        endPoint:Point类型的寻路终点
        passTag:int类型的可行走标记（若地图数据!=passTag即为障碍）
 */
 function AStar(map2d, startPoint, endPoint, passTag) {
    var tag = passTag || 0;

    var Node = function (point, endPoint, g) {        //描述AStar中的节点
        var tG = g || 0;
        return {
            point: point,        //节点的坐标
            father: null,        //父节点
            g: tG,               //G值，g值在用到的时候会重新算
            h: (Math.abs(endPoint.x - point.x) + Math.abs(endPoint.y - point.y)) * 10        //计算H值
        }
    };

    return {
        map2d: map2d,
        startPoint: startPoint,
        endPoint: endPoint,
        passTag: tag,
        openList: [],        //开启表
        closeList: [],       //关闭表

        //获得openList中F值最小的节点
        getMinNode: function () {
            var currentNode = this.openList[0];
            for (var node of this.openList) {
                if (node.g + node.h < currentNode.g + currentNode.h)
                    currentNode = node;
            }
            return currentNode;
        },

        //判断point是否在关闭表中
        pointInCloseList: function (point) {
            for (var node of this.closeList) {
                if (node.point.eq(point))
                    return true;
            }
            return false;
        },

        //判断point是否在开启表中
        pointInOpenList: function (point) {
            for (var node of this.openList) {
                if (node.point.eq(point))
                    return node;
            }
            return null;
        },

        //判断终点是否在关闭表中
        endPointInCloseList: function () {
            for (var node of this.closeList) {
                if (node.point.eq(this.endPoint))
                    return node;
            }
            return null;
        },
        //搜索节点周围的点
        searchNear: function (minF, offsetX, offsetY) {
            //越界检测
            if (minF.point.x + offsetX < 0 || minF.point.x + offsetX > this.map2d.w - 1 || minF.point.y + offsetY < 0 || minF.point.y + offsetY > this.map2d.h - 1)
                return null;
            //如果是障碍就忽略
            if (this.map2d.data[minF.point.x + offsetX][minF.point.y + offsetY] !== this.passTag)
                return null;
            //如果在关闭表中就忽略
            var currentPoint = Point1(minF.point.x + offsetX, minF.point.y + offsetY);
            if (this.pointInCloseList(currentPoint))
                return null;
            //设置单位花费
            var step = 0;
            if (offsetX === 0 || offsetY === 0)
                step = 10;
            else
                step = 14;
            //如果不在openList中，就把它加入openList
            var currentNode = this.pointInOpenList(currentPoint);
            if (currentNode == null) {
                currentNode = Node(currentPoint, this.endPoint, minF.g + step);
                currentNode.father = minF;
                this.openList.push(currentNode);
                return null;
            }
            //如果在openList中，判断minF到当前点的G是否更小
            if (minF.g + step < currentNode.g) {
                currentNode.g = minF + step;
                currentNode.father = minF;
            }

        },

        //开始寻路
        start: function () {
            //1.将起点放入开启列表
            var startNode = Node(this.startPoint, this.endPoint);
            this.openList.push(startNode);
            //2.主循环逻辑
            while (true) {
                //找到F值最小的节点
                var minF = this.getMinNode();
                //把这个点加入closeList中，并且在openList中删除它
                this.closeList.push(minF);
                var index = this.openList.indexOf(minF);
                this.openList.splice(index, 1);
                //搜索这个节点的上下左右节点
                this.searchNear(minF, 0, -1);
                this.searchNear(minF, 0, 1);
                this.searchNear(minF, -1, 0);
                this.searchNear(minF, 1, 0);
                // 判断是否终止
                var point = this.endPointInCloseList();
                if (point) {  //如果终点在关闭表中，就返回结果
                    var cPoint = point;
                    var pathList = [];
                    while (true) {
                        if (cPoint.father) {
                            pathList.push(cPoint.point);
                            cPoint = cPoint.father;
                        } else {
                            return pathList.reverse();
                        }
                    }
                }
                //开启表为空
                if (this.openList.length === 0)
                    return null;
            }
        }
    }
}
//根据像素点位返回对应数组位置
//pointx 像素对应x
//pointy 像素对应y
//gridSize 宫格大小
 function GetCurrentPOsition(pointx, pointy, gridSize) {
    return {
        x: Math.trunc(pointx / gridSize),
        y: Math.trunc(pointy / gridSize)
    }
}
//根据像素返回两点间距离
 function LenAB(pointx1, pointy1, pointx2, pointy2) {
    var result = Math.sqrt((pointx1 - pointx2) * (pointx1 - pointx2) + (pointy1 - pointy2) * (pointy1 - pointy2));
    return result;
}
//根据两点返回直线方程 //119 107 110 101
 function Calculate(x1, y1, x2, y2)//求方程y=kx+b 系数 k ,b
{
    var kvalue = -1;
    var bvalue = -1;
    var coefficient = 1;//系数值
    var _decimaldigits = 2
    try {
        if ((x1 == 0) || (x2 == 0) || (x1 == x2)) {
            return {
                kvalue: kvalue,
                bvalue: bvalue
            }
        }//排除为零的情况以及x1，x2相等时无法运算的情况
        //if (y1 == y2) return; //根据具体情况而定，如何这两个值相等，得到的就是一条直线
        var temp = 0;
        if (x1 >= x2) {

            coefficient = x1 / x2;
            temp = y2 * coefficient; //将对应的函数乘以系数
            bvalue = (temp - y1) / (coefficient - 1);
            kvalue = (y1 - bvalue) / x1; //求出k值
        }
        else {
            coefficient = x2 / x1;
            temp = y1 * coefficient;
            bvalue = (temp - y2) / (coefficient - 1);//求出b值
            kvalue = (y2 - bvalue) / x2; //求出k值
        }

    }
    catch
    {
        console.log("x系数不能为0或相等");
    }
    return {
        kvalue: kvalue,
        bvalue: bvalue
    }
}
function GetRightPosition(map2d, positionX, positionY, byteYLength, byteXLength) {
    var X = [];
    var Y = [];
    var Xindex = 1000;
    var resultX = 1000;
    var Yindex = 1000;
    var resultY = 1000;
    console.log('positionX:'+positionX+' positionY:'+positionY);
    console.log('byteYLength:'+byteYLength+' byteXLength:'+byteXLength);    
    for (var i = 0; i < byteXLength; i++) {
        if (map2d.data[positionX][i] == 0) {
            if (Math.abs(positionY - i) < resultY) {
                Yindex = i;
                resultY = Math.abs(positionY - i);
            }
        }
    }
    for (var i = 0; i < byteYLength; i++) {
        if (map2d.data[i][positionY] == 0) {
            if (Math.abs(positionX - i) < resultX) {
                Xindex = i;
                resultX = Math.abs(positionX - i);
            }
        }
    }
    console.log('resultX:'+resultX+' resultY:'+resultY);
    console.log('Xindex:'+Xindex+' Yindex:'+Yindex);
    if (resultX > resultY) {
        return {
            x: positionX,
            y: Yindex
        }
    } else if (resultY > resultX) {
        return {
            x: Xindex,
            y: positionY
        }
    } else if (resultX == resultY && resultX != 1000 && resultY != 1000) {
        return {
            x: positionX,
            y: Yindex
        }
    } else {
        var leftTopIndexA = -1;
        var leftTopIndexB = -1;
        var firstFlag = false;
        for (var i = 0; i < byteXLength; i++) {
            for (var j = 0; j < byteYLength; j++) {
                if (map2d.data[j][i] == 0) {
                    if (firstFlag == false) {
                        leftTopIndexA = j;
                        leftTopIndexB = i;
                        firstFlag = true;
                        break;
                    }
                }
            }
            if (firstFlag == true) {
                break;
            }
        }
        return {
            x: leftTopIndexA,
            y: leftTopIndexB
        }
    }

}
//返回A星算法中离该点最近的非模型点位
//map2d A星对应数组
//positionX 数组对应x
//positionY 数组对应y
//byteYLength 256
//byteXLength 192
//  function GetRightPosition(map2d, positionX, positionY, byteYLength, byteXLength) {
//     var X = [];
//     var Y = [];
//     var Xindex = 1000;
//     var resultX = 1000;
//     var Yindex = 1000;
//     var resultY = 1000;
//     console.log('positionX:'+positionX+' positionY:'+positionY);
//     console.log('byteYLength:'+byteYLength+' byteXLength:'+byteXLength);    
//     for (var i = 0; i < byteYLength; i++) {
//         if (map2d.data[positionX][i] == 0) {
//             if (Math.abs(positionY - i) < resultY) {
//                 Yindex = i;
//                 resultY = Math.abs(positionY - i);
//             }
//         }
//     }
//     for (var i = 0; i < byteXLength; i++) {
//         if (map2d.data[i][positionY] == 0) {
//             if (Math.abs(positionX - i) < resultX) {
//                 Xindex = i;
//                 resultX = Math.abs(positionX - i);
//             }
//         }
//     }
//     console.log('resultX:'+resultX+' resultY:'+resultY);
//     console.log('Xindex:'+Xindex+' Yindex:'+Yindex);
//     if (resultX > resultY) {
//         return {
//             x: positionX,
//             y: Yindex
//         }
//     } else if (resultY > resultX) {
//         return {
//             x: Xindex,
//             y: positionY
//         }
//     } else if (resultX == resultY && resultX != 1000 && resultY != 1000) {
//         return {
//             x: positionX,
//             y: Yindex
//         }
//     } else {
//         var leftTopIndexA = -1;
//         var leftTopIndexB = -1;
//         var firstFlag = false;
//         for (var i = 0; i < byteXLength; i++) {
//             for (var j = 0; j < byteYLength; j++) {
//                 if (map2d.data[j][i] == 0) {
//                     if (firstFlag == false) {
//                         leftTopIndexA = j;
//                         leftTopIndexB = i;
//                         firstFlag = true;
//                         break;
//                     }
//                 }
//             }
//             if (firstFlag == true) {
//                 break;
//             }
//         }
//         return {
//             x: leftTopIndexA,
//             y: leftTopIndexB
//         }
//     }

// }
// var map2d = Array2D(10, 10);
// map2d.data[4][0] = 1;
// map2d.data[4][1] = 1;
// map2d.data[4][2] = 1;
// map2d.data[4][3] = 1;
// map2d.data[4][4] = 1;
// map2d.data[4][5] = 1;
// map2d.data[4][6] = 1;
// map2d.showArray2D();
// // console.log(map2d.data[4][0]);
// aStar=AStar(map2d,Point(0,0),Point(9,0));
// var pathList=aStar.start();
// for (var point of pathList){
//     map2d.data[point.x][point.y]=8;
// }
// map2d.showArray2D();
