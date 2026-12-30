import { Injectable, Injector, NgZone } from '@angular/core';
import { AppComponentBase } from '@shared/common/app-component-base';
import { HubConnection } from '@aspnet/signalr';
import * as signalR from '@aspnet/signalr';
@Injectable()
export class AlarmSignalrService extends AppComponentBase {

    constructor(
        injector: Injector,
        public _zone: NgZone
    ) {
        super(injector);
    }

    alarmHub: HubConnection;
    isAlarmServiceConnected = false;
    willConnect = true;
    configureConnection(connection): void {
        // Set the common hub
        this.alarmHub = connection;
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
            this.isAlarmServiceConnected = false;
            if (e) {
                abp.log.debug('报警服务错误: ' + e);
            } else {
                abp.log.debug('报警服务关闭');
            }
            if (this.willConnect) {
                start().then(() => {
                    this.isAlarmServiceConnected = true;
                });
            }
        });

        // Register to get notifications
        this.registerLocationEvents(connection);
    }
    // socket连接
    registerLocationEvents(connection): void {
        // 报警
        connection.on('alarmMessage', message => {
            abp.event.trigger('abp.locationService.alarmMessage', message);
        });
    }
    // signalr-AlarmHistoryLocation
    // signalr-alarmLocation
    init(): void {
        this.willConnect = true;
        setTimeout(() => {
          this._zone.runOutsideAngular(() => {
          // console.log(abp)
            abp.signalr.connect();
            abp.signalr.startConnection(abp.appPath + 'signalr-alarmLocation', connection => {
                this.configureConnection(connection);
            }).then(() => {
                abp.event.trigger('app.locationService.connected');
                this.isAlarmServiceConnected = true;
            });
          });
        }, 5000)
    }
    disconnect(): void {
        this.willConnect = false;
        if (this.alarmHub) {
            this.alarmHub.stop();
        }
    }
}
