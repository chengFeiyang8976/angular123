import { async, ComponentFixture, TestBed } from '@angular/core/testing';

import { HistoryDataShowComponent } from './history-data-show.component';

describe('HistoryDataShowComponent', () => {
  let component: HistoryDataShowComponent;
  let fixture: ComponentFixture<HistoryDataShowComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ HistoryDataShowComponent ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(HistoryDataShowComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
