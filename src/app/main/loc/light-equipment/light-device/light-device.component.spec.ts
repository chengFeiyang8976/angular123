import { async, ComponentFixture, TestBed } from '@angular/core/testing';

import { LightDeviceComponent } from './light-device.component';

describe('LightDeviceComponent', () => {
  let component: LightDeviceComponent;
  let fixture: ComponentFixture<LightDeviceComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ LightDeviceComponent ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(LightDeviceComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
