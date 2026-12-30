import { async, ComponentFixture, TestBed } from '@angular/core/testing';

import { ElecModelComponent } from './elec-model.component';

describe('ElecModelComponent', () => {
  let component: ElecModelComponent;
  let fixture: ComponentFixture<ElecModelComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ ElecModelComponent ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(ElecModelComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
