import { async, ComponentFixture, TestBed } from '@angular/core/testing';

import { OriganizationGroupComponent } from './origanization-group.component';

describe('OriganizationGroupComponent', () => {
  let component: OriganizationGroupComponent;
  let fixture: ComponentFixture<OriganizationGroupComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ OriganizationGroupComponent ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(OriganizationGroupComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
