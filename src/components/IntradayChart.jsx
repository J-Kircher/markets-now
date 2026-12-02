import React, { useState } from 'react';
import './IntradayChart.css';

export default function IntradayChart({ points, multiplier, prevClose, isPositive, sessionDate }) {
  const [hoverIdx, setHoverIdx] = useState(null);

  if (!points || points.length === 0) {
    return <div className="chart-empty">Waiting for first live quote...</div>;
  }

  const w = 560;
  const h = 110;
  const pad = 10;
  const scaled = points.map((p) => p.price * multiplier);
  const scaledPrev = prevClose ? prevClose * multiplier : scaled[0];
  const allVals = [...scaled, scaledPrev];
  const minVal = Math.min(...allVals);
  const maxVal = Math.max(...allVals);
  const span = maxVal - minVal || 1;
  const strokeColor = isPositive ? '#16a34a' : '#dc2626';

  const coords = scaled.map((val, idx) => {
    const x = scaled.length === 1 ? w / 2 : pad + (idx / (scaled.length - 1)) * (w - pad * 2);
    const y = h - pad - ((val - minVal) / span) * (h - pad * 2);
    return { x, y };
  });

  const coordStr = coords.map((c) => c.x.toFixed(1) + ',' + c.y.toFixed(1)).join(' ');
  const prevY = (h - pad - ((scaledPrev - minVal) / span) * (h - pad * 2)).toFixed(1);
  const areaPoints = pad + ',' + (h - pad) + ' ' + coordStr + ' ' + (w - pad) + ',' + (h - pad);
  const activePoint = hoverIdx !== null && coords[hoverIdx] ? coords[hoverIdx] : null;
  const activeData = hoverIdx !== null && points[hoverIdx] ? points[hoverIdx] : null;
  const firstTime = points[0] ? points[0].time : '';
  const lastTime = points[points.length - 1] ? points[points.length - 1].time : '';

  const handleMouseMove = (e) => {
    if (points.length <= 1) {
      setHoverIdx(0);
      return;
    }
    const svg = e.currentTarget;
    const pt = svg.createSVGPoint();
    pt.x = e.clientX;
    pt.y = e.clientY;
    const ctm = svg.getScreenCTM();
    if (!ctm) return;

    const svgX = pt.matrixTransform(ctm.inverse()).x;
    const plotWidth = w - pad * 2;
    const relX = Math.max(0, Math.min(1, (svgX - pad) / plotWidth));
    setHoverIdx(Math.round(relX * (points.length - 1)));
  };

  return (
    <div className="chart-box">
      <div className="chart-meta">
        <span>Session: {sessionDate}</span>
        <span>High: {Math.max(...scaled).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
        <span>Low: {Math.min(...scaled).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
        <span>Prev Close: {scaledPrev.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
        {activeData ? (
          <span className="chart-hover-readout">
            {activeData.time}: {(activeData.price * multiplier).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </span>
        ) : (
          <span>{points.length} ticks today</span>
        )}
      </div>
      <svg
        viewBox={'0 0 ' + w + ' ' + h}
        preserveAspectRatio="none"
        className="intraday-svg"
        onMouseMove={handleMouseMove}
        onMouseLeave={() => setHoverIdx(null)}
      >
        <line x1={pad} y1={prevY} x2={w - pad} y2={prevY} stroke="#94a3b8" strokeDasharray="4 4" strokeWidth="1.2" vectorEffect="non-scaling-stroke" />
        {scaled.length > 1 && <polygon points={areaPoints} fill={strokeColor} fillOpacity="0.14" />}
        {scaled.length > 1 ? (
          <polyline fill="none" stroke={strokeColor} strokeWidth="2.5" points={coordStr} vectorEffect="non-scaling-stroke" />
        ) : (
          <circle cx={w / 2} cy={prevY} r="4.5" fill={strokeColor} />
        )}
        {activePoint && (
          <g>
            <line x1={activePoint.x} y1={pad} x2={activePoint.x} y2={h - pad} stroke="#475569" strokeWidth="1" strokeDasharray="3 3" vectorEffect="non-scaling-stroke" />
            <circle cx={activePoint.x} cy={activePoint.y} r="4.5" fill={strokeColor} stroke="#ffffff" strokeWidth="1.5" />
          </g>
        )}
      </svg>
      <div className="chart-times">
        <span>{firstTime}</span>
        <span>{lastTime}</span>
      </div>
    </div>
  );
}
