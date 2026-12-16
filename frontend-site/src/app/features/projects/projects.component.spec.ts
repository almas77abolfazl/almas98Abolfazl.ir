import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { ApiService } from '../../shared/services/api.service';
import { I18nService } from '../../shared/services/i18n.service';
import { SeoService } from '../../shared/services/seo.service';
import { ProjectsComponent } from './projects.component';

describe('Project card preview', () => {
  it('formats bold text in the first paragraph without rendering arbitrary markup', () => {
    const fa = signal(true);
    const project = {
      id: 'example',
      title: 'Demo',
      descriptionFa: '**نمونه** و **تست**\n\nپاراگراف بعدی',
      description: '**Demo** <img> *',
    };
    TestBed.configureTestingModule({
      imports: [ProjectsComponent],
      providers: [
        provideRouter([]),
        { provide: ApiService, useValue: { getProjects: () => of([project]) } },
        { provide: SeoService, useValue: { update() {} } },
        { provide: I18nService, useValue: {
          get isFa() { return fa(); },
          t: (key: string) => key,
          route: (path: string) => path,
        } },
      ],
    });
    const fixture = TestBed.createComponent(ProjectsComponent);
    fixture.detectChanges();
    const card: HTMLElement = fixture.nativeElement.querySelector('.line-clamp-3');
    expect(card.textContent?.trim()).toBe('نمونه و تست');
    expect(card.querySelectorAll('strong').length).toBe(2);
    fa.set(false);
    fixture.detectChanges();
    expect(card.textContent?.trim()).toBe('Demo <img> *');
    expect(card.querySelector('img')).toBeNull();
  });
});
