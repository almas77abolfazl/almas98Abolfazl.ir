import { Component, OnInit, computed, signal, ChangeDetectionStrategy } from '@angular/core';

import { RouterLink } from '@angular/router';
import { ApiService, Project } from '../../shared/services/api.service';
import { I18nService } from '../../shared/services/i18n.service';
import { SeoService } from '../../shared/services/seo.service';

@Component({
  selector: 'app-projects',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './projects.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProjectsComponent implements OnInit {
  projects = signal<Project[]>([]);
  loading = signal(true);

  // Cards only need inline emphasis. Keep links, images and HTML out of the preview DOM.
  readonly cards = computed(() => this.projects().map(project => {
    const text = this.i18n.isFa
      ? project.descriptionFa || project.description
      : project.description || project.descriptionFa;
    const preview = (text ?? '').trim().split(/\r?\n\s*\r?\n/, 1)[0];
    return { project, parts: preview.split(/\*\*([^*\n]+)\*\*/) };
  }));

  constructor(
    public i18n: I18nService,
    private api: ApiService,
    private seo: SeoService,
  ) {}

  ngOnInit(): void {
    this.seo.update({
      title: this.i18n.t('projectsTitle'),
      description: this.i18n.t('seoProjectsDesc'),
      path: '/projects',
    });

    this.api.getProjects().subscribe({
      next: (data) => {
        this.projects.set(data);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }
}
