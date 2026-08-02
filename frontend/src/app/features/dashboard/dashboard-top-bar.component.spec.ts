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
});
