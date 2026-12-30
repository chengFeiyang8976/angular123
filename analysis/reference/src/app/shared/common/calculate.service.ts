import { Injectable } from '@angular/core';
import { AppConsts } from '@shared/AppConsts';
import { XmlHttpRequestHelper } from '@shared/helpers/XmlHttpRequestHelper';
import { Coordinate as POINT2D } from 'ol/coordinate';
export interface IMapAxis {
    leftTopX: number;
    leftTopY: number;
    rightBottomX: number;
    rightBottomY: number;
}

@Injectable()
export class CalculateService {
    GetMasterMapAxis(childMapWidth, childMapHeight, splitStyle, childMapAxis: IMapAxis, masterMapAxis: IMapAxis): IMapAxis {

        let width = 0;
        let height = 0;

        //判断分割方式
        switch (splitStyle) {
            case 0:
                break;
            case 1:
                height = childMapHeight / 2;
                break;
            case 2:
                width = childMapWidth / 2;
                break;
            case 3:
                height = childMapHeight / 3;
                break;
            case 4:
                width = childMapWidth / 2;
                break;
            case 5:
                height = childMapHeight / 2;
                width = childMapWidth / 2;
                break;
            case 6:
                height = childMapHeight / 2;
                width = childMapWidth / 3;
                break;
            case 7:
                height = childMapHeight / 3;
                width = childMapWidth / 2;
                break;
            default:
                break;
        }

        let childToMaserMapAxis: IMapAxis; //分图相对总图的坐标
        //左上X
        childToMaserMapAxis.leftTopX = masterMapAxis.leftTopX - childMapAxis.leftTopX *
            (masterMapAxis.rightBottomX - masterMapAxis.leftTopX) / (childMapAxis.rightBottomX - childMapAxis.leftTopX);
        //左上Y
        childToMaserMapAxis.leftTopY = masterMapAxis.leftTopY - childMapAxis.leftTopY *
            (masterMapAxis.rightBottomY - masterMapAxis.leftTopY) / (childMapAxis.rightBottomY - childMapAxis.leftTopY);
        //右下X
        childToMaserMapAxis.rightBottomX = masterMapAxis.rightBottomX + (width - childMapAxis.rightBottomX) *
            (masterMapAxis.rightBottomX - masterMapAxis.leftTopX) / (childMapAxis.rightBottomX - childMapAxis.leftTopX);
        //右下Y
        childToMaserMapAxis.rightBottomY = masterMapAxis.rightBottomY + (height - childMapAxis.rightBottomY) *
            (masterMapAxis.rightBottomY - masterMapAxis.leftTopY) / (childMapAxis.rightBottomY - childMapAxis.leftTopY);

        return childToMaserMapAxis;
    }

    GetMasterPoint(childToMaserMapAxis: IMapAxis, currentPoint: POINT2D, splitStyle,
        childMapWidth, childMapHeight) {
        let zerox = 0, zeroy = 0; //分图每个宫格左上角坐标点
        let penx = 1, peny = 1; //分图x,y坐标轴上的画笔数量
        let iPen = 1;
        switch (splitStyle) {
            case 0:
                iPen = 1;
                break;
            case 1:
                {
                    let y0 = childMapHeight / 2;
                    if (currentPoint[1] < y0) {
                        zerox = 0;
                        zeroy = 0;
                        iPen = 1;
                    } else {
                        zerox = 0;
                        zeroy = y0;
                        iPen = 2;
                    }
                    penx = 1;
                    peny = 2;
                }
                break;
            case 2:
                {
                    let x0 = childMapWidth / 2;
                    if (currentPoint[0] < x0) {
                        zerox = 0;
                        zeroy = 0;
                        iPen = 1;
                    } else {
                        zerox = x0;
                        zeroy = 0;
                        iPen = 2;
                    }
                    penx = 2;
                    peny = 1;
                }
                break;
            case 3:
                {
                    let y0 = childMapHeight / 3;
                    let y1 = childMapHeight - y0;
                    if (currentPoint[1] < y0) {
                        zerox = 0;
                        zeroy = 0;
                        iPen = 1;
                    } else if (currentPoint[1] < y1) {
                        zerox = 0;
                        zeroy = y0;
                        iPen = 2;
                    } else {
                        zerox = 0;
                        zeroy = y1;
                        iPen = 3;
                    }
                    penx = 1;
                    peny = 3;
                }
                break;
            case 4:
                {
                    let x0 = childMapWidth / 3;
                    let x1 = childMapWidth - x0;
                    if (currentPoint[0] < x0) {
                        zerox = 0;
                        zeroy = 0;
                        iPen = 1;
                    } else if (currentPoint[0] < x1) {
                        zerox = x0;
                        zeroy = 0;
                        iPen = 2;
                    } else {
                        zerox = x1;
                        zeroy = 0;
                        iPen = 3;
                    }
                    penx = 3;
                    peny = 1;
                }
                break;
            case 5:
                {
                    let x0 = childMapWidth / 2;
                    let y0 = childMapHeight / 2;
                    if (currentPoint[0] < x0) {
                        if (currentPoint[1] < y0) {
                            zerox = 0;
                            zeroy = 0;
                            iPen = 1;
                        } else {
                            zerox = 0;
                            zeroy = y0;
                            iPen = 2;
                        }
                    } else {
                        if (currentPoint[1] < y0) {
                            zerox = x0;
                            zeroy = 0;
                            iPen = 3;
                        } else {
                            zerox = x0;
                            zeroy = y0;
                            iPen = 4;
                        }
                    }
                    penx = 2;
                    peny = 2;
                }
                break;
            case 6:
                {
                    let x0 = childMapWidth / 3;
                    let x1 = childMapWidth - x0;
                    let y0 = childMapHeight / 2;
                    if (currentPoint[1] < y0) {
                        if (currentPoint[0] < x0) {
                            zerox = 0;
                            zeroy = 0;
                            iPen = 1;
                        } else if (currentPoint[0] > x1) {
                            zerox = x1;
                            zeroy = 0;
                            iPen = 2;
                        } else {
                            zerox = x0;
                            zeroy = 0;
                            iPen = 3;
                        }
                    } else {
                        if (currentPoint[0] < x0) {
                            zerox = 0;
                            zeroy = y0;
                            iPen = 4;
                        } else if (currentPoint[0] > x1) {
                            zerox = x1;
                            zeroy = y0;
                            iPen = 5;
                        } else {
                            zerox = x0;
                            zeroy = y0;
                            iPen = 6;
                        }
                    }
                    penx = 3;
                    peny = 2;
                }
                break;
            case 7:
                {
                    let x0 = childMapWidth / 2;
                    let y0 = childMapHeight / 3;
                    let y1 = childMapHeight - y0;
                    if (currentPoint[0] < x0) {
                        if (currentPoint[1] < y0) {
                            zerox = 0;
                            zeroy = 0;
                            iPen = 1;
                        } else if (currentPoint[1] < y1) {
                            zerox = 0;
                            zeroy = y0;
                            iPen = 2;
                        } else {
                            zerox = 0;
                            zeroy = y1;
                            iPen = 3;
                        }
                    } else {
                        if (currentPoint[1] < y0) {
                            zerox = x0;
                            zeroy = 0;
                            iPen = 4;
                        } else if (currentPoint[1] < y1) {
                            zerox = x0;
                            zeroy = y0;
                            iPen = 5;
                        } else {
                            zerox = x0;
                            zeroy = y1;
                            iPen = 6;
                        }
                    }
                    penx = 2;
                    peny = 3;
                }
                break;
        }
        //最终的坐标
        let finalMasterPoint: POINT2D = [0, 0];
        //x
        finalMasterPoint[0] = (currentPoint[0] - zerox) * 1.0 * (childToMaserMapAxis.rightBottomX - childToMaserMapAxis.leftTopX) *
            penx / (childMapWidth + 1) + childToMaserMapAxis.leftTopX;
        //y
        finalMasterPoint[1] = (currentPoint[1] - zeroy) * 1.0 * (childToMaserMapAxis.rightBottomY - childToMaserMapAxis.leftTopY) *
            peny / (childMapHeight + 1) + childToMaserMapAxis.leftTopY;

        return finalMasterPoint;
    }
}

export class Matrix {
    rows;
    columns;
    values;
    constructor({ rows = 1, columns = 1, initialValue = 0 }) {
        this.rows = rows;
        this.columns = columns;
        this.values = new Array(rows);
        this.initialize(initialValue);
    }

    initialize(initialValue) {
        if (typeof initialValue !== 'number') {
            throw new Error('initial value must be a number');
        }

        for (let i = 0; i < this.rows; i++) {
            this.values[i] = new Array(this.columns);
            for (let j = 0; j < this.columns; j++) {
                this.values[i][j] = initialValue;
            }
        }
    }

    // tslint:disable-next-line:member-ordering
    static add(matrixOne: Matrix, matrixTwo: Matrix) {
        if (
            matrixOne.rows !== matrixTwo.rows ||
            matrixOne.columns !== matrixTwo.columns
        ) {
            throw new Error('matrices being added must have same dimensions');
        } else if (!matrixOne || !matrixTwo) {
            throw new Error('matrices cannot be undefined or null');
        }

        return Matrix.map(
            matrixOne,
            ([i, j]) => matrixOne.values[i][j] + matrixTwo.values[i][j]
        );
    }

    // tslint:disable-next-line:member-ordering
    static clone(matrix) {
        const result = new Matrix({ rows: matrix.rows, columns: matrix.columns });
        result.values = JSON.parse(JSON.stringify(matrix.values));

        return result;
    }

    // tslint:disable-next-line: member-ordering
    static decrement(matrix, dec) {
        if (typeof dec !== 'number') {
            throw new Error('must decrement by a number');
        }
        return Matrix.map(matrix, ([i, j]) => matrix.values[i][j] - dec);
    }

    static entrywiseProduct(matrixOne, matrixTwo) {
        return Matrix.map(
            matrixOne,
            ([i, j]) => matrixOne.values[i][j] * matrixTwo.values[i][j]
        );
    }

    // tslint:disable-next-line: member-ordering
    static fromArray(array) {
        if (!(array instanceof Array)) {
            throw new Error('fromArray input must be an array');
        }

        // convert array to vector
        const matrix = new Matrix({ rows: array.length, columns: 1 });
        for (let i = 0; i < array.length; i++) {
            matrix.values[i][0] = array[i];
        }

        return matrix;
    }

    static increment(matrix, inc) {
        if (typeof inc !== 'number') {
            throw new Error('must increment by a number');
        }

        return Matrix.map(matrix, ([i, j]) => matrix.values[i][j] + inc);
    }

    static map(matrix, operation) {
        if (typeof operation !== 'function') {
            throw new Error('operation must be a function');
        }

        const result = Matrix.clone(matrix);
        result.values = result.values.map((row, i) =>
            row.map((_, j) => operation([i, j], result))
        );
        return result;
    }

    // Returns a new matrix with the number of rows of matrixOne
    // And the number of columns of matrixTwo
    // Uses dot product to calculate result matrix values
    static multiply(matrixOne, matrixTwo) {
        if (matrixOne.columns !== matrixTwo.rows) {
            throw new Error(
                'matrix one must have the same number of columns as matrix two has rows'
            );
        }

        const result = new Matrix({
            rows: matrixOne.rows,
            columns: matrixTwo.columns
        });
        // Calculate dot product of each row of A
        // and each column of B
        for (let i = 0; i < result.rows; i++) {
            for (let j = 0; j < result.columns; j++) {
                let sum = 0;
                for (let k = 0; k < matrixOne.columns; k++) {
                    sum += matrixOne.values[i][k] * matrixTwo.values[k][j];
                }
                result.values[i][j] = sum;
            }
        }

        return result;
    }

    static randomize(matrix, ceiling = 2, floor = -1) {
        if (typeof ceiling !== 'number' || typeof floor !== 'number') {
            throw new Error('ceiling and floor must be numbers');
        }
        return Matrix.map(matrix, () => Math.random() * ceiling + floor);
    }

    static scale(matrix, scalar) {
        if (typeof scalar !== 'number') {
            throw new Error('scalar must be a number');
        }

        return Matrix.map(matrix, ([i, j]) => matrix.values[i][j] * scalar);
    }

    static subtract(matrixOne, matrixTwo) {
        if (
            matrixOne.rows !== matrixTwo.rows ||
            matrixOne.columns !== matrixTwo.columns
        ) {
            throw new Error('matrices being added must have same dimensions');
        } else if (!matrixOne || !matrixTwo) {
            throw new Error('matrices cannot be undefined or null');
        }

        return Matrix.map(
            matrixOne,
            ([i, j]) => matrixOne.values[i][j] - matrixTwo.values[i][j]
        );
    }

    static toArray(matrix) {
        if (!(matrix instanceof Matrix)) {
            throw new Error('toArray input must be a matrix');
        }

        const result = [];
        for (let i = 0; i < matrix.rows; i++) {
            result.push(matrix.values[i][0]);
        }

        return result;
    }

    static transpose(matrix) {
        const result = new Matrix({ rows: matrix.columns, columns: matrix.rows });

        for (let i = 0; i < result.rows; i++) {
            for (let j = 0; j < result.columns; j++) {
                result.values[i][j] = matrix.values[j][i];
            }
        }

        return result;
    }
}
