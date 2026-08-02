import { ChangeDetectionStrategy, Component, DestroyRef, ElementRef, inject, output, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize } from 'rxjs';

import { WatchlistItem } from '../../core/models/watchlist-item';
import { WatchlistApiService } from '../../core/services/watchlist-api.service';

const validTicker = /^[A-Z][A-Z0-9.-]{0,19}$/;

@Component({
  selector: 'sp-watchlist-panel',
  standalone: true,
  imports: [FormsModule],
  template: `
    <section class="watchlist" aria-labelledby="watchlist-title">
      <header><p>YOUR MARKET</p><h2 id="watchlist-title">Watchlist</h2></header>
      <form class="watchlist__form" (ngSubmit)="addTicker()">
        <label for="watchlist-ticker">เพิ่มหุ้น</label>
        <div>
          <input #tickerInput id="watchlist-ticker" name="ticker" [(ngModel)]="ticker" maxlength="20" autocomplete="off" placeholder="เช่น NVDA" />
          <button
            type="submit"
            [disabled]="isSaving()"
            [attr.aria-busy]="isSaving()"
            [attr.aria-label]="isSaving() ? 'กำลังเพิ่มหุ้น' : 'เพิ่มหุ้นใน Watchlist'"
          >เพิ่ม</button>
        </div>
      </form>
      @if (errorMessage()) { <p class="watchlist__error" role="alert">{{ errorMessage() }}</p> }
      @if (isLoading()) {
        <p class="watchlist__state" role="status" aria-busy="true">กำลังโหลด Watchlist</p>
      } @else if (items().length === 0) {
        <p class="watchlist__state" role="status">ยังไม่มีหุ้นใน Watchlist</p>
      } @else {
        <ul aria-live="polite">
          @for (item of items(); track item.id) {
            <li>
              <span><strong class="sp-mono">{{ item.ticker }}</strong><small>{{ item.displayName || item.market || 'ติดตามข่าวล่าสุด' }}</small></span>
              <button type="button" (click)="removeTicker(item)" [attr.aria-label]="'ลบ ' + item.ticker">×</button>
            </li>
          }
        </ul>
      }
    </section>
  `,
  styles: `
    .watchlist { padding: 1.4rem 1rem; }
    header p { margin: 0 0 .35rem; color: var(--sp-muted); font-size: .63rem; font-weight: 700; letter-spacing: .12em; }
    h2 { margin: 0; font-size: 1rem; }
    .watchlist__form { margin: 1.6rem 0 1rem; }
    label { display: block; margin-bottom: .4rem; color: var(--sp-muted); font-size: .72rem; }
    .watchlist__form div { display: flex; }
    input { min-width: 0; min-height: 2.75rem; width: 100%; border: 1px solid var(--sp-border); border-radius: .3rem 0 0 .3rem; background: var(--sp-bg); color: var(--sp-text); padding: .55rem .6rem; font: inherit; font-size: .78rem; transition: border-color var(--sp-motion-fast) ease, background-color var(--sp-motion-fast) ease; }
    button { border: 1px solid var(--sp-border); background: var(--sp-surface); color: var(--sp-text); cursor: pointer; transition: color var(--sp-motion-fast) ease, border-color var(--sp-motion-fast) ease, background-color var(--sp-motion-fast) ease; }
    .watchlist__form button { min-width: 3.5rem; min-height: 2.75rem; border-left: 0; border-radius: 0 .3rem .3rem 0; font: inherit; font-size: .72rem; font-weight: 700; }
    .watchlist__form button:not(:disabled):hover { background: var(--sp-positive); color: var(--sp-bg); }
    button:focus-visible, input:focus-visible { outline: 2px solid var(--sp-focus-ring); outline-offset: 2px; }
    button:disabled { cursor: wait; opacity: .55; }
    ul { display: grid; gap: .3rem; margin: 0; padding: 0; list-style: none; }
    li { display: flex; align-items: center; justify-content: space-between; padding: .65rem .1rem; border-bottom: 1px solid var(--sp-border); }
    strong, small { display: block; }
    strong { font-size: .78rem; }
    small { margin-top: .2rem; color: var(--sp-muted); font-size: .66rem; }
    li button { min-width: 2.75rem; min-height: 2.75rem; border-radius: .25rem; color: var(--sp-muted); }
    li button:not(:disabled):hover { border-color: var(--sp-negative); color: var(--sp-negative); }
    .watchlist__error { margin: .8rem 0; border-left: 2px solid var(--sp-negative); padding-left: .55rem; color: var(--sp-negative); font-size: .72rem; line-height: 1.4; }
    .watchlist__state { margin: .8rem 0; color: var(--sp-muted); font-size: .72rem; line-height: 1.4; }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class WatchlistPanelComponent {
  private readonly destroyRef = inject(DestroyRef);
  private readonly watchlistApi = inject(WatchlistApiService);

  readonly items = signal<WatchlistItem[]>([]);
  readonly isLoading = signal(true);
  readonly isSaving = signal(false);
  readonly errorMessage = signal('');
  readonly activeTickersChanged = output<readonly string[]>();
  private readonly tickerInput = viewChild.required<ElementRef<HTMLInputElement>>('tickerInput');
  ticker = '';

  ngOnInit(): void {
    this.watchlistApi.getAll().pipe(takeUntilDestroyed(this.destroyRef), finalize(() => this.isLoading.set(false))).subscribe({
      next: (items) => {
        const activeItems = items.filter((item) => item.isActive);
        this.items.set(activeItems);
        this.publishActiveTickers(activeItems);
      },
      error: () => this.errorMessage.set('ไม่สามารถโหลด Watchlist ได้'),
    });
  }

  addTicker(): void {
    const normalizedTicker = this.ticker.trim().toUpperCase();
    if (!validTicker.test(normalizedTicker)) {
      this.errorMessage.set('Ticker ต้องขึ้นต้นด้วย A-Z และใช้ได้เฉพาะ A-Z, 0-9, จุด หรือ - ความยาวไม่เกิน 20 ตัวอักษร');
      return;
    }

    this.isSaving.set(true);
    this.errorMessage.set('');
    this.watchlistApi.add({ ticker: normalizedTicker, displayName: null, market: null })
      .pipe(takeUntilDestroyed(this.destroyRef), finalize(() => this.isSaving.set(false)))
      .subscribe({
        next: (item) => {
          const items = [...this.items().filter((current) => current.ticker !== item.ticker), item];
          this.items.set(items);
          this.publishActiveTickers(items);
          this.ticker = '';
        },
        error: () => this.errorMessage.set('ไม่สามารถเพิ่มหุ้นใน Watchlist ได้'),
      });
  }

  removeTicker(item: WatchlistItem): void {
    this.watchlistApi.remove(item.ticker).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => {
        const items = this.items().filter((current) => current.id !== item.id);
        this.items.set(items);
        this.publishActiveTickers(items);
      },
      error: () => this.errorMessage.set('ไม่สามารถลบหุ้นจาก Watchlist ได้'),
    });
  }

  focusTickerInput(): void {
    this.tickerInput().nativeElement.focus();
  }

  private publishActiveTickers(items: readonly WatchlistItem[]): void {
    this.activeTickersChanged.emit(items.filter((item) => item.isActive).map((item) => item.ticker));
  }
}
