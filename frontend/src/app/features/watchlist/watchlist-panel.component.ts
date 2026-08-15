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
      <header class="watchlist__header">
        <p class="watchlist__eyebrow">YOUR MARKET</p>
        <h2 id="watchlist-title">Watchlist <span class="watchlist__count" [attr.aria-label]="'หุ้นที่กำลังติดตาม ' + items().length + ' รายการ'"><span class="sp-mono">{{ items().length }}</span> รายการ</span></h2>
      </header>
      <form class="watchlist__form" (ngSubmit)="addTicker()">
        <label for="watchlist-ticker">เพิ่มหุ้น</label>
        <div class="watchlist__input-group">
          <input #tickerInput id="watchlist-ticker" name="ticker" [(ngModel)]="ticker" maxlength="20" autocomplete="off" placeholder="เช่น NVDA" />
          <button
            class="watchlist__add"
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
        <ul class="watchlist__items" aria-live="polite">
          @for (item of items(); track item.id) {
            <li class="watchlist__item">
              <span class="watchlist__item-copy"><strong class="sp-mono">{{ item.ticker }}</strong><small>{{ item.displayName || item.market || 'ติดตามข่าวล่าสุด' }}</small></span>
              <button class="watchlist__remove" type="button" (click)="removeTicker(item)" [attr.aria-label]="'ลบ ' + item.ticker">×</button>
            </li>
          }
        </ul>
      }
    </section>
  `,
  styles: `
    .watchlist { display: grid; gap: var(--sp-space-3); padding: var(--sp-space-5) var(--sp-space-4); background: var(--sp-surface-sunken); }
    form { display: grid; gap: var(--sp-space-1); margin: 0; font-size: .75rem; }
    header p, label, small { margin: 0; color: var(--sp-muted); }
    header p { font-size: .625rem; font-weight: 700; letter-spacing: .12em; }
    h2 { margin: 0; font-size: 1rem; }
    form div, li { display: flex; align-items: center; }
    input, button { height: 2.75rem; font: inherit; }
    input { min-width: 0; width: 100%; border: 1px solid var(--sp-border); border-radius: var(--sp-radius-md) 0 0 var(--sp-radius-md); background: var(--sp-surface-sunken); color: var(--sp-text); padding: var(--sp-space-2) var(--sp-space-3); }
    button { border: 1px solid var(--sp-border); cursor: pointer; transition: var(--sp-transition-interactive); }
    form button { min-width: 3.25rem; border-color: var(--sp-accent); border-radius: 0 var(--sp-radius-md) var(--sp-radius-md) 0; background: var(--sp-accent); color: var(--sp-bg); font-weight: 700; }
    form button:not(:disabled):hover { opacity: .88; }
    input:focus-visible, button:focus-visible { outline: 2px solid var(--sp-focus-ring); outline-offset: 2px; }
    input:focus-visible { border-color: var(--sp-accent); }
    button:disabled { cursor: not-allowed; opacity: .55; }
    ul { display: grid; gap: var(--sp-space-2); margin: 0; padding: 0; list-style: none; }
    li { justify-content: space-between; gap: var(--sp-space-2); min-width: 0; padding: var(--sp-space-2) var(--sp-space-3); border: 1px solid var(--sp-border); border-radius: var(--sp-radius-md); background: var(--sp-surface-raised); box-shadow: var(--sp-shadow-panel); }
    li > span { min-width: 0; }
    strong, small { display: block; }
    small { margin-top: var(--sp-space-1); overflow: hidden; white-space: nowrap; }
    li button { flex: 0 0 auto; min-width: 2.75rem; border-radius: var(--sp-radius-md); background: transparent; color: var(--sp-muted); font-size: 1.25rem; line-height: 1; }
    li button:not(:disabled):hover { color: var(--sp-accent); }
    .watchlist__error { margin: 0; border-left: 2px solid var(--sp-negative); padding-left: var(--sp-space-2); color: var(--sp-negative); }
    @media (prefers-reduced-motion: reduce) { button { transition: none; } }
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
