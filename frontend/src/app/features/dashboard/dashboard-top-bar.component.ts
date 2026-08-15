import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { HubConnectionState } from '@microsoft/signalr';

@Component({
  selector: 'sp-dashboard-top-bar',
  standalone: true,
  template: `
    <header class="top-bar">
      <a class="top-bar__brand" href="/" aria-label="Stock Pulse home">
        <span class="top-bar__mark" aria-hidden="true">SP</span>
        <span>STOCK PULSE</span>
      </a>
      <p class="top-bar__workspace">MARKET COMMAND CENTER</p>
      <div class="top-bar__actions">
        <p class="top-bar__status" role="status" [class.top-bar__status--live]="isConnected()" [class.top-bar__status--pending]="isPending()">
          <span aria-hidden="true"></span>{{ statusText() }}
        </p>
        <span class="top-bar__watchlist">WATCHLIST <strong class="sp-mono">{{ watchlistCount() }}</strong></span>
        <button type="button" aria-label="จัดการ Watchlist" (click)="watchlistRequested.emit()">จัดการ Watchlist</button>
      </div>
    </header>
  `,
  styles: `
    :host { display: block; }
    .top-bar { display: flex; align-items: center; gap: 1rem; min-height: 4.5rem; padding: .75rem 1.25rem; border-bottom: 1px solid var(--sp-border); background: var(--sp-surface); }
    .top-bar__brand { display: inline-flex; align-items: center; min-width: 44px; min-height: 44px; gap: .55rem; color: var(--sp-text); font-size: .72rem; font-weight: 800; letter-spacing: .08em; text-decoration: none; white-space: nowrap; }
    .top-bar__mark { display: grid; width: 2rem; height: 2rem; place-items: center; border: 1px solid var(--sp-border); border-radius: .35rem; background: var(--sp-surface-raised); color: var(--sp-text); font-size: .62rem; letter-spacing: 0; }
    .top-bar__workspace { margin: 0; color: var(--sp-muted); font-size: .68rem; font-weight: 700; letter-spacing: .1em; }
    .top-bar__actions { display: flex; align-items: center; gap: .9rem; margin-left: auto; }
    .top-bar__status, .top-bar__watchlist { display: inline-flex; align-items: center; gap: .4rem; margin: 0; color: var(--sp-muted); font-size: .68rem; font-weight: 700; letter-spacing: .07em; }
    .top-bar__status span { width: .45rem; height: .45rem; border-radius: 50%; background: var(--sp-muted); }
    .top-bar__status--live { color: var(--sp-positive); }
    .top-bar__status--live span { background: currentColor; }
    .top-bar__status--pending { color: var(--sp-warning); }
    .top-bar__status--pending span { background: currentColor; }
    .top-bar__watchlist strong { color: var(--sp-text); }
    button { min-width: 44px; min-height: 44px; border: 1px solid var(--sp-accent); border-radius: .3rem; background: var(--sp-accent); color: var(--sp-bg); padding: 0 .8rem; cursor: pointer; font: inherit; font-size: .72rem; font-weight: 800; transition: color var(--sp-motion-fast) ease; }
    button:hover { background: transparent; color: var(--sp-accent); }
    button:focus-visible, .top-bar__brand:focus-visible { outline: 2px solid var(--sp-focus-ring); outline-offset: 3px; }
    @media (max-width: 767px) { .top-bar { flex-wrap: wrap; padding: .75rem 1rem; } .top-bar__workspace { order: 3; width: 100%; } .top-bar__actions { gap: .65rem; margin-left: 0; } .top-bar__watchlist { display: none; } }
    @media (prefers-reduced-motion: reduce) { button { transition: none; } }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DashboardTopBarComponent {
  readonly connectionState = input(HubConnectionState.Disconnected);
  readonly watchlistCount = input(0);
  readonly watchlistRequested = output<void>();
  readonly isConnected = computed(() => this.connectionState() === HubConnectionState.Connected);
  readonly isPending = computed(() => {
    const state = this.connectionState();
    return state === HubConnectionState.Connecting || state === HubConnectionState.Reconnecting;
  });
  readonly statusText = computed(() => {
    switch (this.connectionState()) {
      case HubConnectionState.Connected:
        return 'LIVE';
      case HubConnectionState.Connecting:
        return 'CONNECTING';
      case HubConnectionState.Reconnecting:
        return 'RECONNECTING';
      default:
        return 'OFFLINE';
    }
  });
}
