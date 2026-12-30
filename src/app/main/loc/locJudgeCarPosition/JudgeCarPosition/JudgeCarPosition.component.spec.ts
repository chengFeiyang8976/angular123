import { async, ComponentFixture, TestBed } from '@angular/core/testing';

import { JudgeCarPositionComponent } from './JudgeCarPosition.component';

describe('JudgeCarPositionComponent', () => {
  let component: JudgeCarPositionComponent;
  let fixture: ComponentFixture<JudgeCarPositionComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ JudgeCarPositionComponent ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(JudgeCarPositionComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
