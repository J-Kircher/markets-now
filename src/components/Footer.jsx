import React from 'react';
import './Footer.css';

export default function Footer({
  isMarketOpen,
  forcePoll,
  secondsUntilNext,
  lastUpdated,
  isRefreshing,
  onToggleForcePoll,
  onRefreshNow,
}) {
  const dotClass = isMarketOpen
    ? 'status-dot active'
    : forcePoll
    ? 'status-dot active'
    : 'status-dot closed';

  let statusLabel = 'MARKETS CLOSED (PAUSED)';
  if (isMarketOpen) statusLabel = 'MARKET OPEN - LIVE (' + secondsUntilNext + 's)';
  else if (forcePoll) statusLabel = 'AFTER-HOURS POLLING (' + secondsUntilNext + 's)';

  return (
    <footer className="markets-footer">
      <div className="status-group">
        <span className={dotClass} />
        <span>{statusLabel}</span>
        {!isMarketOpen && (
          <button className="force-poll-btn" onClick={onToggleForcePoll}>
            {forcePoll ? 'Pause' : 'Poll After-Hours'}
          </button>
        )}
      </div>

      <div className="status-group">
        <span>Updated: {lastUpdated ? lastUpdated.toLocaleTimeString() : '--:--:--'}</span>
        <button
          className="force-poll-btn"
          onClick={onRefreshNow}
          disabled={isRefreshing}
        >
          {isRefreshing ? 'Refreshing...' : 'Refresh Now'}
        </button>
      </div>
    </footer>
  );
}
