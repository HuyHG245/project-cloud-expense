import { useState } from 'react';
import { formatCompactMoney, formatMoney, formatMonthLabel } from '../utils/format.js';

const SLICE_COLORS = [
  '#0f766e', '#2563eb', '#d97706', '#dc2626', '#7c3aed',
  '#0891b2', '#db2777', '#65a30d', '#ea580c', '#64748b',
];

function polarToCartesian(cx, cy, r, angleDeg) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
}

function describeArc(cx, cy, r, startAngle, endAngle) {
  const start = polarToCartesian(cx, cy, r, endAngle);
  const end = polarToCartesian(cx, cy, r, startAngle);
  const largeArc = endAngle - startAngle <= 180 ? '0' : '1';
  return `M ${start.x} ${start.y} A ${r} ${r} 0 ${largeArc} 0 ${end.x} ${end.y}`;
}

export function DonutChart({ data, total }) {
  const [hovered, setHovered] = useState(null);
  const sum = total || data.reduce((s, d) => s + Number(d.total), 0) || 1;

  let cursor = 0;
  const slices = data.map((d, i) => {
    const value = Number(d.total);
    const angle = (value / sum) * 360;
    const startAngle = cursor;
    cursor += angle;
    return {
      ...d,
      value,
      percent: Math.round((value / sum) * 100),
      color: SLICE_COLORS[i % SLICE_COLORS.length],
      startAngle,
      endAngle: cursor,
    };
  });

  const active = hovered !== null ? slices[hovered] : null;

  return (
    <div className="donut-layout">
      <div className="donut-svg-wrap">
        <svg viewBox="0 0 220 220" className="donut-svg" role="img" aria-label="Biểu đồ cơ cấu chi tiêu theo danh mục">
          <circle cx="110" cy="110" r="76" fill="none" stroke="var(--line)" strokeWidth="26" />
          {slices.length === 1 ? (
            <circle
              cx="110"
              cy="110"
              r="76"
              fill="none"
              stroke={slices[0].color}
              strokeWidth={hovered === 0 ? 31 : 26}
              style={{ transition: 'stroke-width 0.15s ease', cursor: 'pointer' }}
              onMouseEnter={() => setHovered(0)}
              onMouseLeave={() => setHovered(null)}
            />
          ) : (
            slices.map((s, idx) => (
              <path
                key={s.categoryName}
                d={describeArc(110, 110, 76, s.startAngle, s.endAngle - 0.5)}
                fill="none"
                stroke={s.color}
                strokeWidth={hovered === idx ? 32 : 26}
                opacity={hovered === null || hovered === idx ? 1 : 0.45}
                style={{ transition: 'all 0.15s ease', cursor: 'pointer' }}
                onMouseEnter={() => setHovered(idx)}
                onMouseLeave={() => setHovered(null)}
              />
            ))
          )}
        </svg>
        <div className="donut-center">
          <span className="donut-center-label">{active ? active.categoryName : 'Tổng chi'}</span>
          <span className="donut-center-value">{formatCompactMoney(active ? active.value : sum)}</span>
          {active && <span className="donut-center-pct">{active.percent}%</span>}
        </div>
      </div>

      <ul className="donut-legend">
        {slices.map((s, idx) => (
          <li
            key={s.categoryName}
            className={hovered === idx ? 'active' : ''}
            onMouseEnter={() => setHovered(idx)}
            onMouseLeave={() => setHovered(null)}
          >
            <span className="legend-dot" style={{ background: s.color }} />
            <span className="legend-name">{s.categoryName}</span>
            <span className="legend-pct">{s.percent}%</span>
            <span className="legend-val">{formatMoney(s.value)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function TrendBarChart({ data, activeMonth, onSelectMonth }) {
  const [hoveredIdx, setHoveredIdx] = useState(null);

  const width = 620;
  const height = 240;
  const pad = { top: 18, right: 16, bottom: 38, left: 56 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const rawMax = Math.max(100000, ...data.flatMap((d) => [d.income, d.expense]));
  const magnitude = Math.pow(10, Math.floor(Math.log10(rawMax)));
  const niceMax = Math.ceil(rawMax / (magnitude / 2)) * (magnitude / 2);
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((t) => Math.round(niceMax * t));

  const groupW = plotW / Math.max(1, data.length);
  const barW = Math.min(26, Math.max(10, groupW * 0.28));
  const gap = 5;

  const active = hoveredIdx !== null ? data[hoveredIdx] : null;

  return (
    <div className="trend-wrap">
      <div className="trend-meta">
        <div className="trend-legend">
          <span><i className="swatch income-bg" />Khoản thu</span>
          <span><i className="swatch expense-bg" />Khoản chi</span>
        </div>
        {active ? (
          <div className="trend-readout">
            <strong>{formatMonthLabel(active.month)}</strong>
            {' · '}Thu <span className="income">{formatMoney(active.income)}</span>
            {' · '}Chi <span className="expense">{formatMoney(active.expense)}</span>
          </div>
        ) : (
          <span className="muted small-text">Di chuột xem chi tiết hoặc bấm vào tháng để lọc</span>
        )}
      </div>

      <svg viewBox={`0 0 ${width} ${height}`} className="trend-svg" role="img" aria-label="Biểu đồ xu hướng thu chi 6 tháng">
        {ticks.map((t) => {
          const y = pad.top + plotH - (t / niceMax) * plotH;
          return (
            <g key={t}>
              <line x1={pad.left} y1={y} x2={width - pad.right} y2={y} stroke="var(--line)" strokeDasharray={t === 0 ? undefined : '4 4'} />
              <text x={pad.left - 8} y={y + 4} textAnchor="end" className="axis-label">
                {formatCompactMoney(t)}
              </text>
            </g>
          );
        })}

        {data.map((d, idx) => {
          const cx = pad.left + idx * groupW + groupW / 2;
          const incH = Math.max(d.income > 0 ? 3 : 0, (d.income / niceMax) * plotH);
          const expH = Math.max(d.expense > 0 ? 3 : 0, (d.expense / niceMax) * plotH);
          const isSelected = d.month === activeMonth;
          const isHover = hoveredIdx === idx;

          return (
            <g
              key={d.month}
              className="trend-group"
              style={{ cursor: 'pointer' }}
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={() => setHoveredIdx(null)}
              onClick={() => onSelectMonth?.(d.month)}
            >
              {(isHover || isSelected) && (
                <rect
                  x={pad.left + idx * groupW + 4}
                  y={pad.top - 4}
                  width={groupW - 8}
                  height={plotH + 34}
                  rx="8"
                  fill={isSelected ? 'var(--primary-soft)' : 'var(--bg)'}
                  opacity={isSelected ? 0.65 : 0.85}
                />
              )}
              <rect
                x={cx - barW - gap / 2}
                y={pad.top + plotH - incH}
                width={barW}
                height={incH}
                rx="4"
                fill="var(--income)"
              />
              <rect
                x={cx + gap / 2}
                y={pad.top + plotH - expH}
                width={barW}
                height={expH}
                rx="4"
                fill="var(--expense)"
              />
              <text
                x={cx}
                y={height - 14}
                textAnchor="middle"
                className={`axis-label ${isSelected ? 'axis-label-active' : ''}`}
              >
                {formatMonthLabel(d.month)}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
