import React, { useState } from 'react';
import './CustomizePanel.css';

export default function CustomizePanel({
  intervalOptions,
  pollInterval,
  onChangeInterval,
  onAddTicker,
  onReset,
  onClearData,
}) {
  const [newSymbol, setNewSymbol] = useState('');
  const [newLabel, setNewLabel] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    const added = onAddTicker(newSymbol, newLabel);
    if (added) {
      setNewSymbol('');
      setNewLabel('');
    }
  };

  return (
    <div className="customize-panel">
      <form onSubmit={handleSubmit} className="add-ticker-form">
        <input
          type="text"
          placeholder="Symbol (e.g., AAPL)"
          value={newSymbol}
          onChange={(e) => setNewSymbol(e.target.value)}
          maxLength={10}
          required
        />
        <input
          type="text"
          placeholder="Display Name (optional)"
          value={newLabel}
          onChange={(e) => setNewLabel(e.target.value)}
          maxLength={28}
        />
        <button type="submit">Add</button>
        <button type="button" className="reset-btn" onClick={onReset}>
          Reset Default
        </button>
      </form>

      <div className="interval-row">
        <div className="interval-controls">
          <label htmlFor="interval-select">Refresh Interval:</label>
          <select
            id="interval-select"
            value={pollInterval}
            onChange={(e) => onChangeInterval(Number(e.target.value))}
          >
            {intervalOptions.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        <button type="button" className="clear-data-btn" onClick={onClearData}>
          Clear Stored Data
        </button>
      </div>
    </div>
  );
}
