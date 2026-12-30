import { async, ComponentFixture, TestBed } from '@angular/core/testing';

import { ElecModelInfoComponent } from './elec-model-info.component';

describe('ElecModelComponent', () => {
  let component: ElecModelInfoComponent;
  let fixture: ComponentFixture<ElecModelInfoComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ ElecModelInfoComponent ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(ElecModelInfoComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
