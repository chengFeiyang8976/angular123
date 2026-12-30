import { async, ComponentFixture, TestBed } from '@angular/core/testing';

import { LightTaskComponent } from './light-task.component';

describe('LightTaskComponent', () => {
  let component: LightTaskComponent;
  let fixture: ComponentFixture<LightTaskComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ LightTaskComponent ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(LightTaskComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
