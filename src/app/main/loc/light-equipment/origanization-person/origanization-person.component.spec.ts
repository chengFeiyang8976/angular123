import { async, ComponentFixture, TestBed } from '@angular/core/testing';

import { OriganizationPersonComponent } from './origanization-person.component';

describe('OriganizationPersonComponent', () => {
  let component: OriganizationPersonComponent;
  let fixture: ComponentFixture<OriganizationPersonComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ OriganizationPersonComponent ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(OriganizationPersonComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
