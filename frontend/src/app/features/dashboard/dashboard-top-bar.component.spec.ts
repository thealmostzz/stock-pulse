import { TestBed } from '@angular/core/testing';
import { HubConnectionState } from '@microsoft/signalr';

import { DashboardTopBarComponent } from './dashboard-top-bar.component';

describe('DashboardTopBarComponent', () => {
  it('emits a labelled request to manage the watchlist', () => {
    const fixture = TestBed.createComponent(DashboardTopBarComponent);
    let requested = false;
    fixture.componentInstance.watchlistRequested.subscribe(() => requested = true);
    fixture.componentRef.setInput('connectionState', HubConnectionState.Connected);
    fixture.componentRef.setInput('watchlistCount', 2);
    fixture.detectChanges();

    const button = fixture.nativeElement.querySelector('button') as HTMLButtonElement;
    button.click();

    expect(button.getAttribute('aria-label')).toBe('จัดการ Watchlist');
    expect(requested).toBeTrue();
  });

  it('renders distinct live, connecting, reconnecting, and offline statuses', () => {
    const fixture = TestBed.createComponent(DashboardTopBarComponent);
    const cases = [
      { state: HubConnectionState.Connected, text: 'LIVE', statusClass: 'top-bar__status--live' },
      { state: HubConnectionState.Connecting, text: 'CONNECTING', statusClass: 'top-bar__status--pending' },
      { state: HubConnectionState.Reconnecting, text: 'RECONNECTING', statusClass: 'top-bar__status--pending' },
      { state: HubConnectionState.Disconnected, text: 'OFFLINE', statusClass: null },
    ];

    for (const statusCase of cases) {
      fixture.componentRef.setInput('connectionState', statusCase.state);
      fixture.detectChanges();

      const status = fixture.nativeElement.querySelector('[role="status"]') as HTMLElement;
      expect(status.textContent).toContain(statusCase.text);
      expect(status.classList.contains('top-bar__status--live')).toBe(statusCase.statusClass === 'top-bar__status--live');
      expect(status.classList.contains('top-bar__status--pending')).toBe(statusCase.statusClass === 'top-bar__status--pending');
    }
  });

  it('keeps top-bar and skip-link interactive targets at least 44 pixels', () => {
    const fixture = TestBed.createComponent(DashboardTopBarComponent);
    fixture.detectChanges();
    const skipLink = document.createElement('a');
    skipLink.className = 'sp-skip-link';
    document.body.append(skipLink);

    try {
      const brand = fixture.nativeElement.querySelector('.top-bar__brand') as HTMLElement;
      const button = fixture.nativeElement.querySelector('button') as HTMLElement;

      expect(parseFloat(getComputedStyle(brand).minHeight)).toBeGreaterThanOrEqual(44);
      expect(parseFloat(getComputedStyle(button).minHeight)).toBeGreaterThanOrEqual(44);
      expect(parseFloat(getComputedStyle(skipLink).minHeight)).toBeGreaterThanOrEqual(44);
    } finally {
      skipLink.remove();
    }
  });
});
