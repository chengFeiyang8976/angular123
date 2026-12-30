import { async, ComponentFixture, TestBed } from '@angular/core/testing';

import { RangeSettingComponent } from './rangeSetting.component';

describe('EmployeeAttendanceComponent', () => {
  let component: RangeSettingComponent;
  let fixture: ComponentFixture<RangeSettingComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ RangeSettingComponent ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(RangeSettingComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
