import { async, ComponentFixture, TestBed } from '@angular/core/testing';

import { ParaConfigComponent } from './para-config.component';

describe('ParaConfigComponent', () => {
  let component: ParaConfigComponent;
  let fixture: ComponentFixture<ParaConfigComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ ParaConfigComponent ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(ParaConfigComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
