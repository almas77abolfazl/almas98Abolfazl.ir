import { TestBed } from '@angular/core/testing';
import { TrafficComponent } from './traffic.component';
it('builds a tagged site link preserving query parameters and fragments', () => {
  const c = TestBed.createComponent(TrafficComponent).componentInstance;
  c.destination = 'https://almas98abolfazl.ir/fa/blog/a?lang=fa#part';
  c.campaign = 'post';
  const url = new URL(c.link);
  expect(url.searchParams.get('utm_source')).toBe('instagram');
  expect(url.searchParams.get('utm_medium')).toBe('bio');
  expect(url.searchParams.get('utm_campaign')).toBe('post');
  expect(url.searchParams.get('lang')).toBe('fa');
  expect(url.hash).toBe('#part');
  c.destination = 'https://example.com/';
  expect(c.link).toBe('');
});
