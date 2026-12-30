//二维数组
export function Array2D(w, h, num) {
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
            //console.log(s);
        }
    }
}
 
//点
export function Point1(x, y) {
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
export function AStar(map2d, startPoint, endPoint, passTag) {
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
 export function GetCurrentPOsition(pointx,pointy,gridSize){
    return {
        x: Math.trunc(pointx/gridSize),
        y: Math.trunc(pointy/gridSize)       
    }
 }
 //根据像素返回两点间距离
 export function LenAB(pointx1,pointy1,pointx2,pointy2){
    var result=Math.sqrt((pointx1-pointx2)*(pointx1-pointx2)+(pointy1-pointy2)*(pointy1-pointy2));
    return result;
 }
 //根据两点返回直线方程 //119 107 110 101
 export function Calculate(x1,y1,x2,y2)//求方程y=kx+b 系数 k ,b
 {
    var kvalue=-1;
    var bvalue=-1;
     var coefficient = 1;//系数值
     var _decimaldigits = 2
     try
     {
         if ((x1 == 0) || (x2 == 0) || (x1 == x2)) 
         {
            return {
                kvalue: kvalue,
                bvalue: bvalue      
            }
         }//排除为零的情况以及x1，x2相等时无法运算的情况
        //if (y1 == y2) return; //根据具体情况而定，如何这两个值相等，得到的就是一条直线
         var temp = 0;
         if (x1 >= x2)
         {
           
             coefficient = x1/x2;            
             temp = y2 * coefficient; //将对应的函数乘以系数
             bvalue = (temp - y1) / (coefficient - 1);
             kvalue =(y1 - bvalue) / x1; //求出k值
         }
         else
         {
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
 export function GetRightPosition(map2D,positionX,positionY,byteYLength,byteXLength) {
    // 检查输入是否有效
    if (!map2D.data || positionX < 0 || positionY < 0 || positionX >= map2D.data.length || positionY >= map2D.data[0].length) {
      return null;
    }
  
    // 定义一个函数来计算两个点之间的距离
    function getDistance(x1, y1, x2, y2) {
      return Math.sqrt(Math.pow(x1 - x2, 2) + Math.pow(y1 - y2, 2));
    }
  
    // 定义一个变量来保存最近的点
    let closestPoint = null;
    let minDistance = Infinity;
  
    // 遍历整个二维数组
    for (let x = 0; x < map2D.data.length; x++) {
      for (let y = 0; y < map2D.data[x].length; y++) {
        // 如果当前点是0，计算与position的距离
        if (map2D.data[x][y] === 0) {
          const distance = getDistance(positionX, positionY, x, y);
          // 如果这个点比之前找到的更近，更新最近点和最小距离
          if (distance < minDistance) {
            closestPoint = { x: x, y: y };
            minDistance = distance;
          }
        }
      }
    }
  
    // 返回最近的点
    return closestPoint;
  }
  
 