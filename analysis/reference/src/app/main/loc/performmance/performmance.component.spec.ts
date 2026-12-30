import { async, ComponentFixture, TestBed } from '@angular/core/testing';

import { PerformmanceComponent } from './performmance.component';

describe('PerformmanceComponent', () => {
  let component: PerformmanceComponent;
  let fixture: ComponentFixture<PerformmanceComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ PerformmanceComponent ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(PerformmanceComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
