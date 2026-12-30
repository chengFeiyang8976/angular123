import { async, ComponentFixture, TestBed } from '@angular/core/testing';

import { AdminInspectionComponent } from './admin-inspection.component';

describe('AdminInspectionComponent', () => {
  let component: AdminInspectionComponent;
  let fixture: ComponentFixture<AdminInspectionComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ AdminInspectionComponent ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(AdminInspectionComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
