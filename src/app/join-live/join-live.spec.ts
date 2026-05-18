import { ComponentFixture, TestBed } from '@angular/core/testing';

import { JoinLive } from './join-live';

describe('JoinLive', () => {
  let component: JoinLive;
  let fixture: ComponentFixture<JoinLive>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [JoinLive]
    })
    .compileComponents();

    fixture = TestBed.createComponent(JoinLive);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
