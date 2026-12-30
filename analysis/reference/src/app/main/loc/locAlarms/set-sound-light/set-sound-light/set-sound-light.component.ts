import {
    Component,
    ViewChild,
    Injector,
    Output,
    EventEmitter,
    OnInit,
    AfterViewInit,
    Input,
} from '@angular/core';
import { ModalDirective } from 'ngx-bootstrap/modal';
import {
    IOControlServiceProxy,
    CreateOrEditIOControlDto,
    IOControlViewDto
} from '@shared/service-proxies/service-proxies';
import { AppComponentBase } from '@shared/common/app-component-base';
import { TabsetComponent } from 'ngx-bootstrap/tabs';

@Component({
    selector: 'settingSoundLightModal',
    templateUrl: './set-sound-light.component.html',
    styleUrls: ['./set-sound-light.component.less'],
})
export class SetSoundLightComponent extends AppComponentBase implements OnInit {
    @ViewChild('createOrEditModal', { static: true }) modal: ModalDirective;
    @ViewChild('bottomTabs', { static: false }) staticTabs: TabsetComponent;
    @Output() modalSave: EventEmitter<any> = new EventEmitter<any>();
    @Input() light: any;
    active = false;
    saving = false;
    form: CreateOrEditIOControlDto = new CreateOrEditIOControlDto();
    constructor(
        injector: Injector,
        private _IOControlService: IOControlServiceProxy
    ) {
        super(injector);
    }

    ngOnInit() {}
    // 弹框显示触发
    onShown() {}
    show(): void {
        this.getLightDetail();
        this.active = true;
        this.modal.show();
    }
    getLightDetail() {
        const self = this;
        this._IOControlService.getAll().subscribe((res: IOControlViewDto) => {
            // console.log(res)
            self.form.id = res.id;
            self.form.ip = res.ip;
            self.form.port = res.port;
            self.form.channel = res.channel;
        });
    }
    // 保存
    save(): void {
        if (!this.form.ip || this.form.ip.trim() === '') {
            this.pMessage.add({
                severity: 'warn',
                key: 'tc',
                summary: '请填写ip地址',
            });
            return;
        }
        if (!this.form.port) {
            this.pMessage.add({
                severity: 'warn',
                key: 'tc',
                summary: '请填写端口',
            });
            return;
        }
        if (!this.form.channel) {
            this.pMessage.add({
                severity: 'warn',
                key: 'tc',
                summary: '请填写通讯路',
            });
            return;
        }
        this.saving = true;
        this._IOControlService
            .createOrEdit(this.form)
            .subscribe(() => {
                this.pMessage.add({
                    severity: 'success',
                    key: 'tc',
                    summary: '编辑成功',
                });
                this.close();
            });
        this.saving = false;
    }
    close(): void {
        this.active = false;
        this.modal.hide();
    }
}
