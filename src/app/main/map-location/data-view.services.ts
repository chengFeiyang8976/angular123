import { Injectable, Injector, NgZone } from '@angular/core';
import { AppComponentBase } from '@shared/common/app-component-base';
import { HubConnection } from '@aspnet/signalr';
// import * as signalR from '@aspnet/signalr';
@Injectable()
export class MapSignalrService extends AppComponentBase {

    constructor(
        injector: Injector,
        public _zone: NgZone
    ) {
        super(injector);
    }

    locationHub: HubConnection;
    isLocationServiceConnected = false;
    willConnect = true;
    configureConnection(connection): void {
        // Set the common hub
        this.locationHub = connection;
        // Reconnect loop
        function start() {
            return new Promise(function (resolve, reject) {
                connection.start()
                    .then(resolve)
                    .catch(() => {
                        setTimeout(() => {
                            start().then(resolve);
                        }, 10000);
                    });
            });
        }

        // Reconnect if hub disconnects
        connection.onclose(e => {
            this.isLocationServiceConnected = false;
            if (e) {
                abp.log.debug('位置服务错误: ' + e);
            } else {
                abp.log.debug('位置服务关闭');
            }
            if (this.willConnect) {
                start().then(() => {
                    this.isLocationServiceConnected = true;
                });
            }
        });

        // Register to get notifications
        this.registerLocationEvents(connection);
    }
    // socket连接
    registerLocationEvents(connection): void {
        // 上线
        connection.on('getLocationMessage', message => {
            console.log(message)
            abp.event.trigger('app.locationService.locationReceived', message);
        });
         // 心率
         connection.on('getLocationXinLvMessage', message => {
            console.log(message)
            abp.event.trigger('app.locationService.locationXinLvReceived', message);
        });
        // 统计
        connection.on('statisticsMessage', message => {
            abp.event.trigger('abp.locationService.statisticsMessage', message);
        });
        // 二道门数据
        connection.on('FaceRecognitionMessage', message => {
            abp.event.trigger('abp.locationService.FaceRecognitionMessage', message);
        });
        // 下线
        connection.on('getOfflineMessage', message => {
            abp.event.trigger('abp.locationService.offlineMessageReceived', message);
        });
    }

    sendCurrentMapID(oldMapid, newMapid, callback): void {
        if (!this.isLocationServiceConnected) {
            if (callback) {
                callback();
            }
            abp.notify.warn('位置服务启动失败！');
            return;
        }

        this.locationHub.invoke('sendMessage', oldMapid, newMapid).then(result => {
            if (result) {
                abp.notify.warn(result);
            }
            if (callback) {
                callback();
            }
        }).catch(error => {
            abp.log.error(error);

            if (callback) {
                callback();
            }
        });
    }
    init(): void {
        this.willConnect = true;
        this._zone.runOutsideAngular(() => {
            abp.signalr.connect();
            abp.signalr.startConnection(abp.appPath + 'signalr-location', connection => {
                this.configureConnection(connection);
            }).then(() => {
                abp.event.trigger('app.locationService.connected');
                this.isLocationServiceConnected = true;
            });
        });
    }
    disconnect(): void {
      // console.log(this.locationHub)
        this.willConnect = false;
        if (this.locationHub) {
            this.locationHub.stop();
        }
    }
}
