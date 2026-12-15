import { Component, Input, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AdminI18nService } from '../../core/services/admin-i18n.service';

type Source = { name: string; group: string; entries: number; visitors: number | null };
export interface Traffic {
  total: number;
  ai: number;
  previousAi: number;
  previousTotal: number;
  sources: Source[];
  articles: { name: string; title: string; language: string; entries: number }[];
  campaigns: { name: string; medium: string; campaign: string; entries: number }[];
}
@Component({
  selector: 'app-traffic',
  imports: [FormsModule],
  templateUrl: './traffic.component.html',
  styleUrl: './traffic.component.css',
})
export class TrafficComponent {
  @Input({ required: true }) data!: Traffic;
  @Input() mode = 5;
  @Input() previous = '';
  i18n = inject(AdminI18nService);
  get fa() {
    return this.i18n.isFa;
  }
  t(fa: string, en: string) {
    return this.fa ? fa : en;
  }
  n(x: number | null) {
    return x === null ? '—' : x.toLocaleString(this.fa ? 'fa-IR' : 'en-US');
  }
  name(x: string) {
    return x === 'direct' ? this.t('مستقیم یا نامشخص', 'Direct or unknown') : x;
  }
  group(key: string) {
    const labels: Record<string, string[]> = {
      ai: ['هوش مصنوعی', 'AI'],
      search: ['جست‌وجو', 'Search'],
      developer: ['برنامه‌نویسی', 'Developer'],
      social: ['شبکه اجتماعی', 'Social'],
      other: ['سایر', 'Other'],
      direct: ['بدون منبع', 'Unknown'],
    };
    return labels[key][this.fa ? 0 : 1];
  }
  colors = ['#8b80ff', '#20bca6', '#f5aa48', '#53a6f5', '#ea80ba', '#abb5ca'];
  get legend() {
    const items = this.data.sources.slice(0, 5).map((s) => ({ name: this.name(s.name), entries: s.entries }));
    if (this.data.sources.length > 5)
      items.push({
        name: this.t('بقیه منابع', 'Remaining sources'),
        entries: this.data.sources.slice(5).reduce((a, s) => a + s.entries, 0),
      });
    return items;
  }
  share(v: number) {
    return (v / this.data.total).toLocaleString(this.fa ? 'fa-IR' : 'en-US', {
      style: 'percent',
      maximumFractionDigits: 1,
    });
  }
  get donut() {
    let end = 0;
    return (
      'conic-gradient(' +
      this.legend
        .map((item, i) => {
          const start = end;
          end += (item.entries / this.data.total) * 100;
          return this.colors[i] + ' ' + start + '% ' + end + '%';
        })
        .join(',') +
      ')'
    );
  }
  get providers() {
    return this.data.sources.filter((s) => s.group === 'ai');
  }
  language(lang: string) {
    return this.data.articles.filter((a) => a.language === lang).reduce((a, b) => a + b.entries, 0);
  }
  destination = 'https://almas98abolfazl.ir/';
  source = 'instagram';
  medium = 'bio';
  campaign = '';
  copied = false;
  get link() {
    try {
      const u = new URL(this.destination);
      if (
        u.protocol !== 'https:' ||
        !['almas98abolfazl.ir', 'www.almas98abolfazl.ir'].includes(u.host) ||
        u.username ||
        u.password ||
        !this.source.trim()
      )
        return '';
      for (const [key, val] of Object.entries({
        utm_source: this.source,
        utm_medium: this.medium,
        utm_campaign: this.campaign,
      })) {
        const tag = val.trim();
        if (tag && !/^[\p{L}\p{N}_. -]{1,80}$/u.test(tag)) return '';
        if (tag) u.searchParams.set(key, tag);
        else u.searchParams.delete(key);
      }
      return u.href;
    } catch {
      return '';
    }
  }
  async copy(field: HTMLInputElement) {
    try {
      await navigator.clipboard.writeText(this.link);
      this.copied = true;
    } catch {
      field.select();
    }
  }
}
