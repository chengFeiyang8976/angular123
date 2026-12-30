import { async, ComponentFixture, TestBed } from '@angular/core/testing';

import { InspectsRouteComponent } from './inspects-route.component';

describe('InspectsRouteComponent', () => {
  let component: InspectsRouteComponent;
  let fixture: ComponentFixture<InspectsRouteComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ InspectsRouteComponent ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(InspectsRouteComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
