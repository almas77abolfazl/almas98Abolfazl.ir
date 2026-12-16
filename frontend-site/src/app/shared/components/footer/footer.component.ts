import { Component, OnInit, signal, afterNextRender } from '@angular/core';
import { I18nService } from '../../services/i18n.service';
import { ApiService, AboutMe } from '../../services/api.service';
import { SiteConfigService } from '../../services/site-config.service';

@Component({
  selector: 'app-footer',
  standalone: true,
  templateUrl: './footer.component.html',
  styleUrl: './footer.component.scss'
})
export class FooterComponent implements OnInit {
  aboutMe = signal<AboutMe | undefined>(undefined);

  analyticsDisabled = signal(false);
  storageError = signal(false);
  constructor(public i18n: I18nService, private api: ApiService, public config: SiteConfigService) {
    afterNextRender(() => {
      try { this.analyticsDisabled.set(localStorage.getItem('analytics.disabled') === '1'); }
      catch { this.analyticsDisabled.set(true); }
    });
  }

  toggleAnalytics(): void {
    try {
      const disabled = !this.analyticsDisabled();
      localStorage.setItem('analytics.disabled', disabled ? '1' : '0');
      if (disabled) localStorage.removeItem('analytics.visitor.v1');
      this.analyticsDisabled.set(disabled);
      this.storageError.set(false);
    } catch { this.storageError.set(true); }
  }

  ngOnInit(): void {
    this.api.getAboutMe().subscribe(data => this.aboutMe.set(data));
  }

  get socials(): { key: string; url: string; label: string }[] {
    const about = this.aboutMe();
    if (!about) return [];
    const map: [keyof AboutMe, string][] = [
      ['linkedinUrl', 'LinkedIn'],
      ['githubUrl', 'GitHub'],
      ['youtubeUrl', 'YouTube'],
      ['twitterUrl', 'X'],
      ['instagramUrl', 'Instagram'],
    ];
    return map
      .filter(([k]) => !!about[k])
      .map(([k, label]) => ({ key: k as string, url: about[k] as string, label }));
  }

  get firstName(): string {
    return this.config.displayName().trim().split(/\s+/)[0];
  }

  get currentYear(): string {
    return new Date().getFullYear().toLocaleString(this.i18n.isFa ? 'fa-IR' : 'en', { useGrouping: false });
  }
}
