import { async, ComponentFixture, TestBed } from '@angular/core/testing';

import { SeasonSettingComponent } from './season-setting.component';

describe('SeasonSettingComponent', () => {
  let component: SeasonSettingComponent;
  let fixture: ComponentFixture<SeasonSettingComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ SeasonSettingComponent ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(SeasonSettingComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
