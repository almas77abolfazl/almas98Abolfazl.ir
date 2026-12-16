import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { ApiService } from '../../shared/services/api.service';
import { I18nService } from '../../shared/services/i18n.service';
import { SeoService } from '../../shared/services/seo.service';
import { SiteConfigService } from '../../shared/services/site-config.service';
import { ArticleDetailComponent } from './article-detail.component';

describe('Article section navigation', () => {
  async function renderArticle() {
    TestBed.configureTestingModule({
      imports: [ArticleDetailComponent],
      providers: [
        provideRouter([]),
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: { get: () => 'example' } } } },
        { provide: ApiService, useValue: { getArticleBySlug: () => of({
          slug: 'example', title: 'Test', language: 'en', tags: [], createdAt: '2026-01-01',
          content: '## Overview\n\n### Details?\n\n## Overview',
        }) } },
        { provide: I18nService, useValue: { isFa: true, t: (key: string) => key, route: () => '/fa/blog' } },
        { provide: SeoService, useValue: { update() {}, setJsonLd() {} } },
        { provide: SiteConfigService, useValue: { displayName: () => 'Test', resolveImage: () => '' } },
      ],
    });
    const fixture = TestBed.createComponent(ArticleDetailComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    const root: HTMLElement = fixture.nativeElement;
    return { fixture, root, links: root.querySelectorAll<HTMLAnchorElement>('.toc-link') };
  }

  it('keeps the article URL, closes the mobile list and scrolls to the requested heading', async () => {
    const { fixture, root, links } = await renderArticle();
    expect(links.length).toBe(3);
    expect(links[0].hash).not.toBe(links[2].hash);
    expect(links[1].href).toBe(location.href.split('#')[0] + '#details');
    expect(root.querySelector('nav')?.dir).toBe('ltr');
    const toggle = root.querySelector<HTMLButtonElement>('aside button')!;
    toggle.click();
    await fixture.whenStable();
    const heading = root.querySelector<HTMLElement>('.article-content h3')!;
    const scroll = spyOn(heading, 'scrollIntoView');
    const replace = spyOn(history, 'replaceState');
    const click = new MouseEvent('click', { bubbles: true, cancelable: true });
    links[1].dispatchEvent(click);
    expect(click.defaultPrevented).toBeTrue();
    await fixture.whenStable();
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    expect(replace).toHaveBeenCalledWith(history.state, '', links[1].href);
    expect(scroll).toHaveBeenCalledWith(jasmine.objectContaining({ block: 'start' }));
  });

  it('preserves browser shortcuts for opening section links in a new tab', async () => {
    const { fixture } = await renderArticle();
    const click = new MouseEvent('click', { ctrlKey: true, cancelable: true });
    fixture.componentInstance.jumpToSection(click, 'details');
    expect(click.defaultPrevented).toBeFalse();
  });
});
