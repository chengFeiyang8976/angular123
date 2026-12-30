import { Injectable, Injector, NgZone, ViewChild } from '@angular/core';
import { AppComponentBase } from '@shared/common/app-component-base';
import { HubConnection } from '@aspnet/signalr';
@Injectable()
export class locAlarmSignalrService extends AppComponentBase {
    constructor(
        injector: Injector,
        public _zone: NgZone
    ) {
        super(injector);
    }

    alarmHub: HubConnection;
    isAlarmServiceConnected = false;
    willConnect = true;
    configureConnection(connection: any): void {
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
        connection.onclose((e: any) => {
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
    registerLocationEvents(connection: any): void {
        // 报警
        connection.on('isUpdateState', message => {
            abp.event.trigger('abp.locationService.isUpdateState', message);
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
            abp.signalr.startConnection(abp.appPath + 'signalr-alarmHistoryLocation', connection => {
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
