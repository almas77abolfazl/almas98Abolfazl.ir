import { Traffic, TrafficComponent } from './traffic.component';
import { Component, Input, OnInit, OnDestroy, signal, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Subscription } from 'rxjs';
import { AdminI18nService } from '../../core/services/admin-i18n.service';

interface Day {
  date: string;
  count: number;
  visitors: number | null;
}
interface Totals {
  visitors: number | null;
  pageViews: number;
  articleViews: number;
  projectViews: number;
  unknown: number;
  likes: number;
  articles: number;
  projects: number;
  messages: number;
  pending: number;
}
interface Report {
  traffic?: Traffic;
  totals: Totals;
  previous: Totals;
  daily: Day[];
  previousDaily: Day[];
  recent?: { time: string; url: string; title?: string; titleFa?: string }[];
  journeys: {
    count: number;
    sharedSessions?: number;
    ipTag?: string;
    steps: { time: string; source?: string; url: string }[];
  }[];
  topPages: { url: string; title?: string; titleFa?: string; count: number }[];
  articles: {
    topViewed: {
      title: string;
      language: string;
      views: number;
      previous: number;
      likeCount: number;
      publishedAt: string | null;
    }[];
  };
  projects: { topViewed: { title: string; titleFa?: string; views: number }[] };
}
@Component({
  selector: 'app-reports',
  imports: [RouterLink, TrafficComponent],
  templateUrl: './reports.component.html',
  styleUrls: ['./reports.component.css', './report-visuals.css', './journeys.css'],
})
export class ReportsComponent implements OnInit, OnDestroy {
  @Input() dashboard = false;
  i18n = inject(AdminI18nService);
  private http = inject(HttpClient);
  private request?: Subscription;
  report = signal<Report | null>(null);
  failed = signal(false);
  days = 30;
  limit = 10;
  peakDay = '';
  readonly ranges = [1, 7, 30, 90, 365];
  readonly tabs = [
    ['نمای کلی', 'Overview'],
    ['بازدیدکنندگان', 'Visitors'],
    ['مقاله‌ها', 'Articles'],
    ['پروژه‌ها', 'Projects'],
    ['آمار روزانه', 'Daily totals'],
    ['منابع ورودی', 'Traffic sources'],
    ['هوش مصنوعی', 'AI referrals'],
    ['لینک‌ساز', 'Link builder'],
  ];
  private route = inject(ActivatedRoute);
  tab = 0;
  step = 1;
  bars: { first: string; last: string; count: number }[] = [];
  ticks: number[] = [];
  selected = 0;
  highest = 0;
  recentLimit = 10;
  metric: 'count' | 'visitors' = 'count';

  n(value: number | null) {
    return value === null ? this.t('نامشخص', 'Unknown') : value.toLocaleString(this.fa ? 'fa-IR' : 'en-US');
  }
  comparison() {
    return this.days === 1
      ? this.t('دیروز', 'Yesterday')
      : this.fa
        ? this.n(this.days) + ' روز پیش از این بازه'
        : 'Preceding ' + this.days + ' days';
  }
  weekday(value: string) {
    return new Intl.DateTimeFormat(this.fa ? 'fa-IR' : 'en-GB', {
      weekday: 'long',
      timeZone: 'Asia/Tehran',
    }).format(new Date(value));
  }
  period(first: string, last: string) {
    return first === last ? this.date(first) : this.date(first) + this.t(' تا ', ' – ') + this.date(last);
  }
  change(value: number, prev: number) {
    if (value === prev) return this.t('بدون تغییر', 'No change');
    return (
      this.n(Math.abs(value - prev)) + (value > prev ? this.t(' بیشتر', ' more') : this.t(' کمتر', ' fewer'))
    );
  }
  choose(tab: number) {
    this.tab = tab;
    this.limit = 10;
    this.recentLimit = 10;
  }
  chart(r: Report, metric: 'count' | 'visitors') {
    this.metric = metric;
    this.step = metric === 'visitors' ? 1 : this.days === 365 ? 30 : this.days === 90 ? 7 : 1;
    this.bars = [];
    for (let i = 0; i < r.daily.length; i += this.step) {
      const group = r.daily.slice(i, i + this.step);
      this.bars.push({
        first: group[0].date,
        last: group[group.length - 1].date,
        count: group.reduce((sum, d) => sum + (d[metric] ?? 0), 0),
      });
    }
    const peak = Math.max(...this.bars.map((b) => b.count));
    this.highest = peak;
    this.selected = this.bars.findIndex((b) => b.count === peak);
    const unit = Math.max(1, Math.ceil(peak / 4));
    this.ticks = [4, 3, 2, 1, 0].map((x) => x * unit);
  }
  peak = 0;
  get fa() {
    return this.i18n.isFa;
  }
  t(fa: string, en: string) {
    return this.fa ? fa : en;
  }
  ngOnInit() {
    const requested = Number(this.route.snapshot.queryParamMap.get('days'));
    this.load(this.ranges.includes(requested) ? requested : this.dashboard ? 1 : 30);
  }
  ngOnDestroy() {
    this.request?.unsubscribe();
  }
  load(days: number) {
    this.request?.unsubscribe();
    this.days = days;
    this.limit = 10;
    this.recentLimit = 10;
    this.failed.set(false);
    this.report.set(null);
    this.request = this.http.get<Report>('/api/analytics/reports?days=' + days).subscribe({
      next: (r) => {
        this.peak = Math.max(...r.daily.map((d) => d.count));
        this.peakDay = r.daily.find((d) => d.count === this.peak)!.date;
        this.chart(r, 'count');
        this.report.set(r);
      },
      error: () => this.failed.set(true),
    });
  }
  date(value: string, time = false) {
    return new Intl.DateTimeFormat(this.fa ? 'fa-IR' : 'en-GB', {
      timeZone: 'Asia/Tehran',
      month: 'short',
      ...(this.days === 365 ? { year: 'numeric' as const } : {}),
      day: 'numeric',
      ...(time ? { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' as const } : {}),
    }).format(new Date(value));
  }
  label(path: string) {
    const key = path.replace(/^\/fa(?=\/|$)/, '') || '/';
    const pages: Record<string, string> = {
      '/': 'page_home',
      '/about-me': 'nav_about',
      '/blog': 'page_blog',
      '/projects': 'nav_projects',
      '/videos': 'nav_videos',
    };
    return pages[key] ? this.i18n.t(pages[key]) : path;
  }
  cards(r: Report) {
    return [
      {
        title: this.t('تعداد بازدیدکنندگان', 'Unique browsers'),
        value: r.totals.visitors,
        prev: r.previous.visitors,
      },
      {
        title: this.t('کل بازدیدها', 'Page views'),
        value: r.totals.pageViews,
        prev: r.previous.pageViews,
      },
      {
        title: this.t('بازدید مقاله‌ها', 'Article views'),
        value: r.totals.articleViews,
        prev: r.previous.articleViews,
      },
      {
        title: this.t('بازدید پروژه‌ها', 'Project views'),
        value: r.totals.projectViews,
        prev: r.previous.projectViews,
      },
    ];
  }
}
