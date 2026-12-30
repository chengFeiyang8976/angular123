import { async, ComponentFixture, TestBed } from '@angular/core/testing';

import { DeviceCardRealDataComponent } from './DeviceCardRealData.component';

describe('DeviceCardRealDataComponent', () => {
  let component: DeviceCardRealDataComponent;
  let fixture: ComponentFixture<DeviceCardRealDataComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ DeviceCardRealDataComponent ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(DeviceCardRealDataComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
