import { async, ComponentFixture, TestBed } from '@angular/core/testing';

import { Device4GControlRealDataComponent } from './Device4GControlRealData.component';

describe('Device4GControlRealDataComponent', () => {
  let component: Device4GControlRealDataComponent;
  let fixture: ComponentFixture<Device4GControlRealDataComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ Device4GControlRealDataComponent ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(Device4GControlRealDataComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
