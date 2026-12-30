/*
 * Copyright (c) 2021. Lorem ipsum dolor sit amet, consectetur adipiscing elit.
 * Morbi non lorem porttitor neque feugiat blandit. Ut vitae ipsum eget quam lacinia accumsan.
 * Etiam sed turpis ac ipsum condimentum fringilla. Maecenas magna.
 * Proin dapibus sapien vel ante. Aliquam erat volutpat. Pellentesque sagittis ligula eget metus.
 * Vestibulum commodo. Ut rhoncus gravida arcu.
 */

import { Pipe, PipeTransform } from '@angular/core';

@Pipe({
    name: 'replaceFilter',
    pure: false
})
export class FilterOriganizationPipe implements PipeTransform {
    transform(items: string, ...args: any[]): any {
        if (!items) {
            return ;
        }
        return 'ok';
        let str = items;
        for (const arg of args) {
            str = str.replace(new RegExp(arg, 'gm'), '');
        }
        return str;
    }
}
