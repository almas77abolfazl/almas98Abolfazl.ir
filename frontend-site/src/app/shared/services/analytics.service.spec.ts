import { TestBed } from '@angular/core/testing';
import { HttpClient } from '@angular/common/http';
import { of } from 'rxjs';
import { AnalyticsService } from './analytics.service';

describe('AnalyticsService', () => {
  const key = 'analytics.visitor.v1';
  const post = jasmine.createSpy().and.returnValue(of({}));
  beforeEach(() => {
    post.calls.reset();
    TestBed.configureTestingModule({ providers: [{ provide: HttpClient, useValue: { post } }] });
  });
  afterEach(() => {
    localStorage.removeItem(key);
    localStorage.removeItem('isAdmin');
    localStorage.removeItem('analytics.disabled');
  });
  it('keeps one browser ID on repeated navigations without query strings', () => {
    const service = TestBed.inject(AnalyticsService);
    for (const url of ['/', '/blog', '/blog/a', '/blog', '/?src=test']) service.track(url);
    expect(post.calls.count()).toBe(5);
    for (const args of post.calls.allArgs().slice(1)) expect(args[1].source).toBeUndefined();
    const id = localStorage.getItem(key);
    expect(id).toBeTruthy();
    for (const args of post.calls.allArgs()) expect(args[1].visitorId).toBe(id);
    expect(post.calls.mostRecent().args[1].url).toBe('/');
  });
  it('respects the analytics opt-out before assigning an identifier', () => {
    localStorage.setItem('analytics.disabled', '1');
    TestBed.inject(AnalyticsService).track('/');
    expect(post).not.toHaveBeenCalled();
    expect(localStorage.getItem(key)).toBeNull();
  });
  it('skips the admin before creating an identifier', () => {
    localStorage.setItem('isAdmin', 'true');
    TestBed.inject(AnalyticsService).track('/');
    expect(post).not.toHaveBeenCalled();
    expect(localStorage.getItem(key)).toBeNull();
  });
});
