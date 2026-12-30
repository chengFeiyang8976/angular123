import { async, ComponentFixture, TestBed } from '@angular/core/testing';

import { DynamicMarkIsOnlineComponent } from './dynamic-mark-is-online.component';

describe('DynamicMarkIsOnlineComponent', () => {
  let component: DynamicMarkIsOnlineComponent;
  let fixture: ComponentFixture<DynamicMarkIsOnlineComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ DynamicMarkIsOnlineComponent ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(DynamicMarkIsOnlineComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
