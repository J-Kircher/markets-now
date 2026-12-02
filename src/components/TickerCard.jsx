import React from 'react';
import IntradayChart from './IntradayChart';
import './TickerCard.css';

export default function TickerCard({
  item,
  quote,
  flashDirection,
  isOpen,
  isEditing,
  historyPoints,
  sessionDate,
  onToggle,
  onRemove,
}) {
  const mult = item.multiplier || 1;
  const isPositive = quote ? quote.changePercent >= 0 : true;
  const scaledPrice = quote ? quote.price * mult : null;
  const scaledChange = quote ? quote.changeAmount * mult : null;
  const flashClass = flashDirection ? ' flash-' + flashDirection : '';

  return (
    <div className={'ticker-wrapper' + (isOpen ? ' expanded' : '')}>
      <div className={'ticker-card clickable' + flashClass} onClick={() => onToggle(item.symbol)}>
        <div className="ticker-name-group">
          <span className="chevron">{isOpen ? '\u25BE' : '\u25B8'}</span>
          <span className="ticker-name">{item.label}</span>
          {item.label !== item.symbol && <span className="ticker-symbol">{item.symbol}</span>}
        </div>

        <div className="ticker-price">
          {scaledPrice !== null
            ? scaledPrice.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
            : '---'}
        </div>

        <div className="ticker-percent-col">
          {quote ? (
            <div className={'ticker-change ' + (isPositive ? 'positive' : 'negative')}>
              <span>
                {isPositive ? '+' : ''}
                {quote.changePercent.toFixed(2)}%
              </span>
              <span className="triangle">{isPositive ? '\u25B2' : '\u25BC'}</span>
            </div>
          ) : (
            <span className="loading-text">Loading...</span>
          )}
        </div>

        <div className="ticker-amount-col">
          {scaledChange !== null ? (
            <span className={'ticker-amount ' + (isPositive ? 'positive' : 'negative')}>
              {scaledChange >= 0 ? '+' : ''}
              {scaledChange.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </span>
          ) : (
            <span className="loading-text">--</span>
          )}

          {isEditing && (
            <button
              className="remove-btn"
              onClick={(e) => {
                e.stopPropagation();
                onRemove(item.symbol);
              }}
              title="Remove ticker"
            >
              X
            </button>
          )}
        </div>
      </div>

      {isOpen && (
        <div className="accordion-panel">
          <IntradayChart
            points={historyPoints}
            multiplier={mult}
            prevClose={quote ? quote.prevClose : null}
            isPositive={isPositive}
            sessionDate={sessionDate}
          />
        </div>
      )}
    </div>
  );
}
