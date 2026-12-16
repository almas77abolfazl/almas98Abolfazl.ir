import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { AdminI18nService } from '../../core/services/admin-i18n.service';
import { ReportsComponent } from './reports.component';

describe('Reports', () => {
  it('cancels stale ranges and renders one visitor with five steps', () => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: AdminI18nService, useValue: { isFa: false, t: (key: string) => key } },
      ],
    });
    const fixture = TestBed.createComponent(ReportsComponent);
    const http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
    const stale = http.expectOne('/api/analytics/reports?days=30');
    fixture.componentInstance.load(1);
    expect(stale.cancelled).toBeTrue();
    const day = { date: '2026-12-15', count: 5, visitors: 1 };
    const totals = { visitors: 1, pageViews: 5, articleViews: 1, projectViews: 0, likes: 0, unknown: 0 };
    http.expectOne('/api/analytics/reports?days=1').flush({
      daily: [day],
      previousDaily: [day],
      previous: totals,
      totals,
      topPages: [],
      articles: { topViewed: [] },
      projects: { topViewed: [] },
      journeys: [
        { count: 5, steps: ['/', '/blog', '/blog/a', '/blog', '/'].map((url, i) => ({
          url, time: day.date, source: i === 0 ? 'GitHub' : undefined,
        })) },
      ],
    });
    fixture.detectChanges();
    const el: HTMLElement = fixture.nativeElement;
    expect(el.querySelector('strong')?.textContent?.trim()).toBe('1');
    const tabs = el.querySelectorAll<HTMLButtonElement>('.tabs button');
    tabs[1].click();
    fixture.detectChanges();
    const steps = el.querySelectorAll('details ol li');
    expect(steps.length).toBe(5);
    expect(steps[0].querySelector('.source')?.textContent).toContain('GitHub');
    expect(steps[1].querySelector('.source')).toBeNull();
    expect(steps[4].querySelector('.step')?.textContent).toBe('5');
    expect(el.querySelector('summary .latest')?.textContent).toContain('Last viewed');
    expect(el.querySelectorAll('details').length).toBe(1);
    fixture.componentInstance.load(7);
    const week = Array.from({ length: 7 }, (_, i) => ({ ...day, date: '2026-12-' + (10 + i), count: i }));
    http.expectOne('/api/analytics/reports?days=7').flush({
      daily: week,
      previousDaily: week,
      previous: totals,
      totals: { ...totals, pageViews: 21 },
      topPages: [],
      articles: { topViewed: [] },
      projects: { topViewed: [] },
      journeys: [],
    });
    fixture.detectChanges();
    expect(el.querySelectorAll('details').length).toBe(0);
    expect(tabs[1].getAttribute('aria-pressed')).toBe('true');
    tabs[0].click();
    fixture.detectChanges();
    expect(el.querySelectorAll('.plot button').length).toBe(7);
    expect(el.querySelectorAll('strong')[1].textContent?.trim()).toBe('21');
    http.verify();
  });
});
