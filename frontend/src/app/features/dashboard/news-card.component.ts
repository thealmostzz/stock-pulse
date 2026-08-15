import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';

import { NewsItem } from '../../core/models/news-item';

const newsTimeFormatter = new Intl.DateTimeFormat('th-TH', { hour: '2-digit', minute: '2-digit' });

@Component({
  selector: 'sp-news-card',
  standalone: true,
  template: `
    <article
      class="news-card"
      [class.news-card--new]="isNewest()"
      [class.news-card--selected]="isSelected()"
      role="button"
      tabindex="0"
      [attr.aria-pressed]="isSelected()"
      (click)="activate()"
      (keydown)="onKeydown($event)"
    >
      <div class="news-card__meta">
        <span>{{ item().sourceCode }}</span>
        <time class="sp-mono" [attr.datetime]="item().publishedAtUtc">{{ publishedTime }}</time>
      </div>
      <p class="news-card__title">{{ item().title }}</p>
      @if (item().summary) {
        <p class="news-card__summary">{{ item().summary }}</p>
      }
      <footer class="news-card__footer">
        <div class="news-card__tickers" aria-label="Related tickers">
          @for (ticker of item().tickers; track ticker) {
            <span class="sp-mono">{{ ticker }}</span>
          }
        </div>
        <div class="news-card__signals" aria-label="News signals">
          <span [class]="sentimentClass">{{ item().sentiment }}</span>
          <span>Impact <span class="news-card__impact-score sp-mono">{{ item().impactScore }}</span></span>
        </div>
      </footer>
    </article>
  `,
  styles: `
    :host { display: block; height: 154px; padding: 4px 12px; }
    .news-card { height: 146px; overflow: hidden; padding: 12px 1rem; border: 1px solid var(--sp-border); border-radius: 12px; background: var(--sp-surface-raised); cursor: pointer; }
    .news-card:focus-visible { outline: 2px solid var(--sp-focus-ring); outline-offset: -2px; }
    .news-card--selected { background: color-mix(in srgb, var(--sp-accent) 9%, var(--sp-surface-raised)); box-shadow: inset 3px 0 0 var(--sp-accent); }
    .news-card--new { animation: new-news var(--sp-motion-fast) ease-out; }
    .news-card__meta, .news-card__footer, .news-card__signals, .news-card__tickers { display: flex; align-items: center; gap: 8px; }
    .news-card__meta { color: var(--sp-muted); font-size: .67rem; letter-spacing: .08em; text-transform: uppercase; }
    time { margin-left: auto; letter-spacing: normal; text-transform: none; }
    .news-card__title { margin: 8px 0; color: var(--sp-text); font-size: .95rem; font-weight: 700; line-height: 1.4; transition: color var(--sp-motion-fast); }
    .news-card:hover .news-card__title { color: var(--sp-accent); }
    .news-card__summary { display: -webkit-box; overflow: hidden; margin: 0 0 12px; color: var(--sp-muted); font-size: .78rem; line-height: 1.45; -webkit-box-orient: vertical; -webkit-line-clamp: 2; }
    .news-card__footer { justify-content: space-between; font-size: .68rem; }
    .news-card__tickers > span, .news-card__signals > span { border: 1px solid var(--sp-border); border-radius: 4px; padding: .19rem .35rem; }
    .news-card__tickers > span { color: var(--sp-text); background: var(--sp-surface-sunken); }
    .news-card__signals { color: var(--sp-muted); }
    .news-card__signals > .positive { color: var(--sp-positive); border-color: color-mix(in srgb, var(--sp-positive) 55%, var(--sp-border)); }
    .news-card__signals > .negative { color: var(--sp-negative); border-color: color-mix(in srgb, var(--sp-negative) 55%, var(--sp-border)); }
    .news-card__signals > .neutral { color: var(--sp-warning); }
    @keyframes new-news { from { background: color-mix(in srgb, var(--sp-positive) 13%, transparent); } to { background: transparent; } }
    @media (prefers-reduced-motion: reduce) { .news-card__title { transition: none; } .news-card--new { animation: none; } }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NewsCardComponent {
  readonly item = input.required<NewsItem>();
  readonly isNewest = input(false);
  readonly isSelected = input(false);
  readonly newsSelected = output<NewsItem>();

  activate(): void {
    this.newsSelected.emit(this.item());
  }

  onKeydown(event: KeyboardEvent): void {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      this.activate();
    }
  }

  get publishedTime(): string {
    return newsTimeFormatter.format(new Date(this.item().publishedAtUtc));
  }

  get sentimentClass(): string {
    return this.item().sentiment.toLowerCase();
  }
}
