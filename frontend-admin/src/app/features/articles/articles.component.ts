import { Component, OnInit, computed, signal, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { AdminI18nService } from '../../core/services/admin-i18n.service';
import { ToastService } from '../../core/services/toast.service';
import { ConfirmService } from '../../core/services/confirm.service';
import { MarkdownEditorComponent } from '../../core/components/markdown-editor/markdown-editor.component';
import { ImageUploadComponent } from '../../core/components/image-upload/image-upload.component';

interface Article {
  id?: string;
  title: string;
  slug: string;
  content: string;
  excerpt?: string;
  coverUrl?: string;
  language: string;
  tags?: string[];
  readingTime?: number;
  likeCount?: number;
  published: boolean;
  publishedAt?: string;
}

type SortCol = 'title' | 'language' | 'readingTime' | 'likeCount' | 'published' | null;

@Component({
  selector: 'app-articles',
  imports: [CommonModule, FormsModule, MarkdownEditorComponent, ImageUploadComponent],
  templateUrl: './articles.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styles: [`.font-fa { font-family: 'Vazirmatn', system-ui, sans-serif; }`],
})
export class ArticlesComponent implements OnInit {
  model: Article = this.emptyModel();
  tagsInput = '';
  items = signal<Article[]>([]);
  editId?: string;
  dirty = signal(false);

  markDirty(): void {
    this.dirty.set(true);
  }

  canDeactivate(): boolean {
    return !this.dirty();
  }

  sortCol = signal<SortCol>(null);
  sortDir = signal<'asc' | 'desc'>('asc');

  view = computed(() => {
    const col = this.sortCol();
    if (!col) return this.items();
    const dir = this.sortDir();
    return [...this.items()].sort((a, b) => {
      const av = a[col];
      const bv = b[col];
      if (typeof av === 'number' && typeof bv === 'number') {
        return dir === 'asc' ? av - bv : bv - av;
      }
      const as = String(av ?? '').toLowerCase();
      const bs = String(bv ?? '').toLowerCase();
      return dir === 'asc' ? as.localeCompare(bs) : bs.localeCompare(as);
    });
  });

  constructor(
    private http: HttpClient,
    public i18n: AdminI18nService,
    private toast: ToastService,
    private confirm: ConfirmService,
  ) {}

  ngOnInit(): void { this.load(); }

  load(): void {
    this.http.get<Article[]>('/api/admin/articles').subscribe((data) => this.items.set(data));
  }

  parsedTags(): string[] {
    return this.tagsInput
      .split(',')
      .map((t) => t.trim())
      .filter((t) => t.length > 0);
  }

  /** Two-way bridge between the ISO `model.publishedAt` and the `datetime-local` input value (`YYYY-MM-DDTHH:mm`). */
  get publishedAtLocal(): string {
    if (!this.model.publishedAt) return '';
    const d = new Date(this.model.publishedAt);
    if (isNaN(d.getTime())) return '';
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }

  set publishedAtLocal(value: string) {
    this.model.publishedAt = value ? new Date(value).toISOString() : undefined;
    this.markDirty();
  }

  estimatedReadingTime(): number {
    const words = this.model.content?.trim() ? this.model.content.trim().split(/\s+/).length : 0;
    return words > 0 ? Math.ceil(words / 200) : 0;
  }

  toggleSort(col: SortCol): void {
    if (this.sortCol() === col) {
      this.sortDir.update((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      this.sortCol.set(col);
      this.sortDir.set('asc');
    }
  }

  sortArrow(col: SortCol): string {
    if (this.sortCol() !== col) return '↕';
    return this.sortDir() === 'asc' ? '↑' : '↓';
  }

  onSubmit(): void {
    const payload: Article = { ...this.model, tags: this.parsedTags() };
    const req = this.editId
      ? this.http.put(`/api/admin/articles/${this.editId}`, payload)
      : this.http.post('/api/admin/articles', payload);
    const editing = !!this.editId;
    req.subscribe(() => {
      this.reset();
      this.load();
      this.dirty.set(false);
      this.toast.success(editing ? this.i18n.t('toast_updated') : this.i18n.t('toast_added'));
    });
  }

  async edit(item: Article): Promise<void> {
    if (this.dirty() && !(await this.confirm.confirm({
      title: this.i18n.t('confirm_title'),
      message: this.i18n.isFa ? 'تغییرات ذخیره نشده کنار گذاشته شوند؟' : 'Discard unsaved changes?',
      confirmText: this.i18n.t('confirm_yes'),
      cancelText: this.i18n.t('confirm_no'),
      danger: true,
    }))) return;
    this.dirty.set(false);
    this.model = { ...item };
    this.tagsInput = (item.tags ?? []).join(', ');
    this.editId = item.id;
  }

  async del(id: string): Promise<void> {
    const ok = await this.confirm.confirm({
      title: this.i18n.t('confirm_title'),
      message: this.i18n.t('confirm_delete'),
      confirmText: this.i18n.t('confirm_yes'),
      cancelText: this.i18n.t('confirm_no'),
      danger: true,
    });
    if (!ok) return;
    this.http.delete(`/api/admin/articles/${id}`).subscribe(() => {
      this.load();
      this.toast.success(this.i18n.t('toast_deleted'));
    });
  }

  reset(): void {
    this.model = this.emptyModel();
    this.tagsInput = '';
    this.editId = undefined;
    this.dirty.set(false);
  }

  private emptyModel(): Article {
    return { title: '', slug: '', content: '', language: 'en', tags: [], published: false };
  }
}
