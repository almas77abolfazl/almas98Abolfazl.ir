import { entryAttribution } from './entry-attribution';
import { Injectable, inject, PLATFORM_ID } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { isPlatformBrowser } from '@angular/common';

@Injectable({ providedIn: 'root' })
export class AnalyticsService {
  private firstNavigation = true;
  private visitorId?: string;
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));

  constructor(private http: HttpClient) {}

  track(url: string): void {
    if (!this.isBrowser) {
      return;
    }
    const initial = this.firstNavigation;
    this.firstNavigation = false;
    if (
      this.isAdmin() ||
      navigator.doNotTrack === '1' ||
      (navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl
    ) {
      return;
    }
    // A browser profile can return across tabs and days. Leave legacy/blocked IDs unknown.
    try {
      const key = 'analytics.visitor.v1';
      const stored = localStorage.getItem(key);
      if (stored && /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(stored)) {
        this.visitorId = stored;
      } else {
        this.visitorId = crypto.randomUUID();
        localStorage.setItem(key, this.visitorId);
      }
    } catch {
      this.visitorId ??= globalThis.crypto?.randomUUID?.();
    }
    this.http
      .post('/api/analytics/track', {
        url: url.split(/[?#]/)[0],
        visitorId: this.visitorId,
        ...(initial
          ? entryAttribution(
              location.search,
              document.referrer,
              location.hostname,
              (performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined)
                ?.type,
            )
          : {}),
      })
      .subscribe({ error: () => undefined });
  }

  private isAdmin(): boolean {
    try {
      if (typeof window === 'undefined') return false;

      if (/(?:^|;\s*)is_admin=1(?=$|;)/.test(document.cookie)) return true;
      const params = new URLSearchParams(window.location.search);
      if (params.get('admin') === '1' || params.get('no_track') === '1') {
        localStorage.setItem('isAdmin', 'true');
        return true;
      }

      if (
        localStorage.getItem('analytics.disabled') === '1' ||
        localStorage.getItem('token') ||
        localStorage.getItem('isAdmin') === 'true'
      ) {
        return true;
      }
    } catch {
      return true;
    }
    return false;
  }
}
