import { async, ComponentFixture, TestBed } from '@angular/core/testing';

import { LightControlTableComponent } from './light-control-table.component';

describe('LightControlTableComponent', () => {
  let component: LightControlTableComponent;
  let fixture: ComponentFixture<LightControlTableComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ LightControlTableComponent ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(LightControlTableComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
