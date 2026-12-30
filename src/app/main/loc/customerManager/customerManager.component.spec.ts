import { async, ComponentFixture, TestBed } from '@angular/core/testing';

import { customerManagerComponent } from './customerManager.component';

describe('customerManagerComponent', () => {
  let component: customerManagerComponent;
  let fixture: ComponentFixture<customerManagerComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ customerManagerComponent ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(customerManagerComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
