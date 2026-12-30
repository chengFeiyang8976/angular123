import { async, ComponentFixture, TestBed } from '@angular/core/testing';

import { SetSoundLightComponent } from './set-sound-light.component';

describe('SetSoundLightComponent', () => {
  let component: SetSoundLightComponent;
  let fixture: ComponentFixture<SetSoundLightComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ SetSoundLightComponent ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(SetSoundLightComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
