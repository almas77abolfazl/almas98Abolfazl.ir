import { Component, OnInit, signal, computed, HostListener, ChangeDetectionStrategy, afterRenderEffect, ViewChild, ElementRef, afterNextRender, Injector, inject, PLATFORM_ID } from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { RouterLink, ActivatedRoute } from '@angular/router';
import { ApiService, Article } from '../../shared/services/api.service';
import { I18nService } from '../../shared/services/i18n.service';
import { ArticleDatePipe } from '../../shared/pipes/article-date.pipe';
import { SeoService } from '../../shared/services/seo.service';
import { SiteConfigService } from '../../shared/services/site-config.service';
import { MarkdownService } from '../../shared/services/markdown.service';
import Prism from '../../shared/utils/prism';

interface TocItem {
  id: string;
  href: string;
  text: string;
  level: 2 | 3;
}

@Component({
  selector: 'app-article-detail',
  imports: [CommonModule, RouterLink, ArticleDatePipe],
  templateUrl: './article-detail.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ArticleDetailComponent implements OnInit {
  article = signal<Article | null>(null);
  loading = signal(true);
  liked = signal(false);
  likeCount = signal(0);
  progress = signal(0);
  tocOpen = signal(false);
  toc = signal<TocItem[]>([]);
  activeId = signal<string>('');

  showBackToTop = computed(() => this.progress() > 12);

  contentHtml = computed<string>(() => {
    const art = this.article();
    if (!art?.content) return '';
    return this.markdownService.renderMarkdown(art.content);
  });

  @ViewChild('content') contentRef?: ElementRef<HTMLElement>;
  @ViewChild('tocNav') tocNav?: ElementRef<HTMLElement>;
  private headings: HTMLElement[] = [];
  private readonly injector = inject(Injector);
  private lastSlug?: string;
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));

  constructor(
    public i18n: I18nService,
    private api: ApiService,
    private route: ActivatedRoute,
    private seo: SeoService,
    private config: SiteConfigService,
    private markdownService: MarkdownService
  ) {
    afterRenderEffect(() => {
      const art = this.article();
      if (!art) {
        return;
      }
      if (this.lastSlug === art.slug) {
        return;
      }
      this.lastSlug = art.slug;
      this.buildToc();
    });
  }

  ngOnInit(): void {
    const slug = this.route.snapshot.paramMap.get('slug') || '';
    this.api.getArticleBySlug(slug).subscribe({
      next: (data) => {
        this.article.set(data);
        this.likeCount.set(data.likeCount);
        if (this.isBrowser) {
          this.liked.set(localStorage.getItem(`liked_${slug}`) === '1');
        }
        this.loading.set(false);
        this.applySeo(data);
      },
      error: () => {
        this.loading.set(false);
        this.seo.update({
          noindex: true,
          title: this.i18n.t('articleNotFound'),
          description: this.i18n.t('seoBlogDesc'),
          path: `/blog/${slug}`,
        });
      },
    });
  }

  private applySeo(article: Article): void {
    const description = article.excerpt?.trim() || article.content.slice(0, 160);
    const path = `/blog/${article.slug}`;
    this.seo.update({
      title: article.title,
      description,
      image: article.coverUrl,
      path,
      type: 'article',
      language: article.language,
    });

    const schema: Record<string, unknown> = {
      '@context': 'https://schema.org',
      '@type': 'Article',
      headline: article.title,
      description,
      author: { '@type': 'Person', name: this.config.displayName() },
      inLanguage: article.language,
      dateModified: article.updatedAt,
    };
    if (article.publishedAt) {
      schema['datePublished'] = article.publishedAt;
    }
    schema['image'] = this.config.resolveImage(article.coverUrl);
    this.seo.setJsonLd(schema);
  }

  @HostListener('window:resize')
  @HostListener('window:scroll')
  onScroll(): void {
    if (!this.isBrowser) {
      return;
    }
    const el = document.documentElement;
    const height = el.scrollHeight - el.clientHeight;
    this.progress.set(height > 0 ? Math.min(100, (el.scrollTop / height) * 100) : 0);
    if (!this.headings.length) return;

    // Find the last heading above the reading line, even between distant headings.
    let low = 0;
    let high = this.headings.length;
    while (low < high) {
      const mid = Math.floor((low + high) / 2);
      if (this.headings[mid].getBoundingClientRect().top <= 110) low = mid + 1;
      else high = mid;
    }
    const index = el.scrollTop >= height - 1 ? this.headings.length - 1 : Math.max(0, low - 1);
    const id = this.headings[index].id;
    if (this.activeId() === id) return;
    this.activeId.set(id);
    const nav = this.tocNav?.nativeElement;
    const link = nav?.children[index] as HTMLElement | undefined;
    if (nav && link && nav.clientHeight) {
      const top = link.offsetTop;
      const bottom = top + link.offsetHeight;
      if (top < nav.scrollTop) nav.scrollTop = top;
      else if (bottom > nav.scrollTop + nav.clientHeight) nav.scrollTop = bottom - nav.clientHeight;
    }
  }

  toggleLike(): void {
    const art = this.article();
    if (!art) {
      return;
    }
    if (this.liked()) {
      this.api.unlikeArticle(art.slug).subscribe({
        next: (res) => {
          this.likeCount.set(res.likeCount);
          this.liked.set(false);
          if (this.isBrowser) {
            localStorage.removeItem(`liked_${art.slug}`);
          }
        },
      });
    } else {
      this.api.likeArticle(art.slug).subscribe({
        next: (res) => {
          this.likeCount.set(res.likeCount);
          this.liked.set(true);
          if (this.isBrowser) {
            localStorage.setItem(`liked_${art.slug}`, '1');
          }
        },
      });
    }
  }

  jumpToSection(event: MouseEvent, id: string): void {
    if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    const target = this.headings.find(heading => heading.id === id);
    if (!target) return;

    history.replaceState(history.state, '', (event.currentTarget as HTMLAnchorElement).href);
    const jump = () => {
      target.focus({ preventScroll: true });
      const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      target.scrollIntoView({ behavior: reducedMotion ? 'instant' : 'smooth', block: 'start' });
    };
    if (this.tocOpen()) {
      // Measure the destination after the mobile list has collapsed.
      this.tocOpen.set(false);
      afterNextRender(jump, { injector: this.injector });
    } else {
      jump();
    }
  }

  scrollTop(): void {
    if (!this.isBrowser) {
      return;
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  private buildToc(): void {
    if (!this.isBrowser) {
      return;
    }
    const host = this.contentRef?.nativeElement;
    if (!host) {
      return;
    }

    this.enhanceCodeBlocks(host);
    Prism.highlightAllUnder(host);

    const headings = Array.from(host.querySelectorAll('h2, h3')) as HTMLElement[];
    if (headings.length < 2) {
      this.toc.set([]);
      this.activeId.set('');
      this.headings = [];
      return;
    }

    const seen = new Map<string, number>();
    // A bare #fragment resolves against the application's <base href="/">.
    const page = window.location.href.split('#')[0];
    const items: TocItem[] = [];
    for (const el of headings) {
      const text = (el.textContent ?? '').trim();
      const base = this.slugify(text) || 'section';
      let id = base;
      let n = seen.get(base) ?? 0;
      while (seen.has(id)) {
        n++;
        id = `${base}-${n}`;
      }
      seen.set(base, n + 1);
      seen.set(id, 1);
      el.id = id;
      el.tabIndex = -1;
      items.push({ id, href: page + '#' + encodeURIComponent(id), text, level: el.tagName === 'H2' ? 2 : 3 });
    }
    this.headings = headings;
    this.toc.set(items);
    afterNextRender(() => {
      const target = headings.find(heading => encodeURIComponent(heading.id) === location.hash.slice(1));
      target?.scrollIntoView({ behavior: 'instant', block: 'start' });
      this.onScroll();
    }, { injector: this.injector });
  }

  private enhanceCodeBlocks(host: HTMLElement): void {
    const pres = Array.from(host.querySelectorAll('pre')) as HTMLElement[];
    for (const pre of pres) {
      if (pre.getAttribute('data-copy') === '1') {
        continue;
      }
      pre.setAttribute('data-copy', '1');
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'copy-btn';
      btn.textContent = 'Copy';
      btn.addEventListener('click', () => {
        const code = pre.querySelector('code');
        const text = (code?.textContent ?? pre.textContent ?? '').trim();
        navigator.clipboard?.writeText(text).then(() => {
          btn.textContent = 'Copied';
          setTimeout(() => {
            btn.textContent = 'Copy';
          }, 1500);
        });
      });
      pre.appendChild(btn);
    }
  }

  private slugify(text: string): string {
    return text
      .toLowerCase()
      .trim()
      .replace(/[^\p{L}\p{N}\s-]/gu, '')
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-');
  }
}
