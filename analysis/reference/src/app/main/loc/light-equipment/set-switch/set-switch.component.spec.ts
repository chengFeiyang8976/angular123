import { async, ComponentFixture, TestBed } from '@angular/core/testing';

import { SetSwitchComponent } from './set-switch.component';

describe('SetSwitchComponent', () => {
  let component: SetSwitchComponent;
  let fixture: ComponentFixture<SetSwitchComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ SetSwitchComponent ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(SetSwitchComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
