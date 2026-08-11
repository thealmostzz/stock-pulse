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
    .news-card { position: relative; box-sizing: border-box; height: calc(154px - var(--sp-space-2)); overflow: hidden; margin: var(--sp-space-1) var(--sp-space-3); padding: var(--sp-space-3) var(--sp-space-4); border: 1px solid var(--sp-border); border-radius: var(--sp-radius-md); background: var(--sp-surface-raised); outline: none; cursor: pointer; transition: color var(--sp-motion-fast) ease, transform var(--sp-motion-fast) ease; }
    .news-card:focus-visible { outline: 2px solid var(--sp-focus-ring); outline-offset: -2px; }
    .news-card:hover { transform: translateY(-1px); }
    .news-card--selected { background: color-mix(in srgb, var(--sp-accent) 9%, var(--sp-surface-raised)); box-shadow: inset 3px 0 0 var(--sp-accent); }
    .news-card--new::after { position: absolute; inset: 0; border-radius: inherit; background: color-mix(in srgb, var(--sp-positive) 12%, transparent); content: ''; opacity: 0; pointer-events: none; animation: new-news var(--sp-motion-fast) ease-out; }
    .news-card__meta, .news-card__footer, .news-card__signals, .news-card__tickers { display: flex; align-items: center; gap: var(--sp-space-2); }
    .news-card__meta { color: var(--sp-muted); font-size: .67rem; letter-spacing: .08em; text-transform: uppercase; }
    time { margin-left: auto; letter-spacing: normal; text-transform: none; }
    .news-card__title { margin: var(--sp-space-2) 0; color: var(--sp-text); font-size: .95rem; font-weight: 700; line-height: 1.4; transition: color var(--sp-motion-fast) ease; }
    .news-card:hover .news-card__title { color: var(--sp-accent); }
    .news-card__summary { display: -webkit-box; overflow: hidden; margin: 0 0 var(--sp-space-3); color: var(--sp-muted); font-size: .78rem; line-height: 1.45; -webkit-box-orient: vertical; -webkit-line-clamp: 2; }
    .news-card__footer { justify-content: space-between; font-size: .68rem; }
    .news-card__tickers > span, .news-card__signals > span { border: 1px solid var(--sp-border); border-radius: var(--sp-space-1); padding: .19rem .35rem; }
    .news-card__tickers > span { color: var(--sp-text); background: var(--sp-surface-sunken); }
    .news-card__signals { color: var(--sp-muted); }
    .news-card__signals > .positive { color: var(--sp-positive); border-color: color-mix(in srgb, var(--sp-positive) 55%, var(--sp-border)); }
    .news-card__signals > .negative { color: var(--sp-negative); border-color: color-mix(in srgb, var(--sp-negative) 55%, var(--sp-border)); }
    .news-card__signals > .neutral { color: var(--sp-warning); }
    @keyframes new-news { from { opacity: 1; } to { opacity: 0; } }
    @media (prefers-reduced-motion: reduce) { .news-card, .news-card__title { transition: none; } .news-card--new::after { animation: none; } }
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
