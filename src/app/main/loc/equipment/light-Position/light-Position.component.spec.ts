import { async, ComponentFixture, TestBed } from '@angular/core/testing';

import { lightPositionComponent } from './light-Position.component';

describe('lightPositionComponent', () => {
  let component: lightPositionComponent;
  let fixture: ComponentFixture<lightPositionComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ lightPositionComponent ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(lightPositionComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
