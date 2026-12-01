import React from 'react';
import './Header.css';

export default function Header({ displayDate, isEditing, onToggleEdit }) {
  return (
    <header className="markets-header">
      <div>
        <div className="date-banner">
          <span className="date-text">{displayDate}</span>
        </div>
        <h1 className="board-title">MARKETS NOW</h1>
      </div>
      <button className="edit-toggle-btn" onClick={onToggleEdit}>
        {isEditing ? 'Done' : 'Customize'}
      </button>
    </header>
  );
}
