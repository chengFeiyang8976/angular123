import { async, ComponentFixture, TestBed } from '@angular/core/testing';

import { LightEquipmentComponent } from './light-equipment.component';

describe('LightEquipmentComponent', () => {
  let component: LightEquipmentComponent;
  let fixture: ComponentFixture<LightEquipmentComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ LightEquipmentComponent ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(LightEquipmentComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
