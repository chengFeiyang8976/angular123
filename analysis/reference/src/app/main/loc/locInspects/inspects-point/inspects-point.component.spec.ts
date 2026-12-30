import { async, ComponentFixture, TestBed } from '@angular/core/testing';

import { InspectsPointComponent } from './inspects-point.component';

describe('InspectsPointComponent', () => {
  let component: InspectsPointComponent;
  let fixture: ComponentFixture<InspectsPointComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ InspectsPointComponent ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(InspectsPointComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
