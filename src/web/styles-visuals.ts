export const visualStyles = `
/* Shared bespoke SVG visual block layout */
.pv-block { display: flex; flex-direction: column; gap: 14px; }
.pv-header { display: flex; justify-content: space-between; align-items: flex-start; gap: 12px; flex-wrap: wrap; }
.pv-title { margin: 0; font-size: 1.05rem; font-weight: 700; line-height: 1.3; letter-spacing: -0.01em; color: #161922; }
.pv-subtitle { margin: 4px 0 0; font-size: 0.84rem; color: #4E5768; line-height: 1.4; }
.pv-callout-pill {
  font-size: 0.78rem; font-weight: 700; padding: 5px 10px; border-radius: 999px;
  background: #FDE8EE; color: #BE123C; white-space: nowrap;
}
.pv-legend-row { display: flex; flex-wrap: wrap; align-items: center; gap: 14px; font-size: 0.78rem; color: #4E5768; }
.pv-legend-item { display: inline-flex; align-items: center; gap: 6px; }
.pv-swatch { display: inline-block; width: 11px; height: 11px; border-radius: 2px; }
.pv-swatch-hatched {
  background: repeating-linear-gradient(45deg, #475569, #475569 2px, #ffffff 2px, #ffffff 4px);
  border: 1px solid #475569;
}
.pv-swatch-dashed { background: #ffffff; border: 1.5px dashed currentColor; }
.pv-dot-swatch { display: inline-block; width: 10px; height: 10px; border-radius: 50%; }
.pv-dot-hollow { background: #ffffff; border: 2.5px solid currentColor; }
.pv-unit-tag { margin-left: auto; font-size: 0.76rem; color: #4E5768; font-variant-numeric: tabular-nums; }
.pv-svg { width: 100%; height: auto; display: block; overflow: visible; }
.pv-inspect-bar {
  font-size: 0.78rem; line-height: 1.45; color: #4E5768;
  padding-top: 10px; border-top: 1px solid #CBD5E1; min-height: 36px;
}

/* Waffle share layout */
.pv-tab-pills { display: flex; gap: 6px; flex-wrap: wrap; }
.pv-pill {
  padding: 5px 10px; border-radius: 999px; border: 1px solid #CBD5E1;
  background: #FFFFFF; color: #161922; font-size: 0.76rem; font-weight: 600; cursor: pointer;
}
.pv-pill.is-active { background: #312E81; color: #FFFFFF; border-color: #312E81; }
.pv-waffle-layout { display: grid; grid-template-columns: minmax(180px, 220px) 1fr; gap: 20px; align-items: center; }
.pv-waffle-svg { width: 100%; max-width: 220px; height: auto; display: block; }
.pv-big-stat { margin: 0; font-size: 2rem; font-weight: 800; line-height: 1.05; letter-spacing: -0.02em; font-variant-numeric: tabular-nums; }
.pv-waffle-sub { margin: 8px 0 4px; font-size: 0.9rem; font-weight: 600; line-height: 1.35; color: #161922; }
.pv-waffle-note { margin: 0 0 12px; font-size: 0.83rem; color: #4E5768; line-height: 1.45; }
.pv-waffle-legend { list-style: none; padding: 0; margin: 0 0 10px; display: flex; flex-direction: column; gap: 6px; font-size: 0.8rem; color: #2B3242; }
.pv-waffle-legend li { display: flex; align-items: center; gap: 8px; }
.pv-context-strip {
  display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 12px;
  padding: 10px 12px; border-radius: 6px; background: rgba(15, 29, 44, 0.04);
}
.pv-context-item { display: flex; justify-content: space-between; align-items: baseline; gap: 8px; font-size: 0.8rem; color: #2B3242; }
.pv-context-item strong { font-size: 0.96rem; }

/* Trend trajectory scrub readout & callout */
.pv-scrub-readout {
  display: flex; flex-wrap: wrap; align-items: center; gap: 12px;
  font-size: 0.82rem; font-variant-numeric: tabular-nums;
  padding: 8px 12px; border-radius: 6px; background: #F2F4F7;
  color: #161922;
}
.pv-kind-pill {
  margin-left: auto; font-size: 0.74rem; font-weight: 600;
  padding: 2px 8px; border-radius: 999px; background: #E6E9F2; color: #312E81;
}
.pv-callout-strip {
  display: flex; justify-content: space-between; align-items: center; gap: 16px;
  padding: 12px 14px; border-radius: 6px; border: 1px solid #CBD5E1;
  background: #FFFFFF; transition: border-color 220ms ease, background 220ms ease;
}
.pv-callout-strip.is-highlighted { border-color: #B45309; background: #FFFBEB; }
.pv-callout-label { font-size: 0.78rem; font-weight: 700; display: block; color: #161922; }
.pv-callout-detail { margin: 3px 0 0; font-size: 0.8rem; color: #4E5768; line-height: 1.4; }
.pv-callout-value { font-size: 1.05rem; white-space: nowrap; font-variant-numeric: tabular-nums; color: #B45309; }

/* Comparative matrix */
.pv-matrix { display: flex; flex-direction: column; border-top: 1px solid #CBD5E1; }
.pv-matrix-head, .pv-matrix-row {
  display: grid; grid-template-columns: 120px 1fr 1fr; gap: 10px;
  padding: 8px 6px; border-bottom: 1px solid #E2E8F0;
}
.pv-matrix-head { font-size: 0.76rem; font-weight: 700; color: #161922; }
.pv-matrix-row { cursor: pointer; transition: opacity 220ms ease, background 220ms ease; }
.pv-matrix-row.is-dim { opacity: 0.36; }
.pv-matrix-row.is-focused:hover { background: #F8FAFC; }
.pv-matrix-crit { display: flex; flex-direction: column; gap: 2px; font-size: 0.8rem; color: #161922; }
.pv-matrix-src { font-size: 0.72rem; color: #4E5768; text-decoration: none; }
a.pv-matrix-src:hover { text-decoration: underline; color: #312E81; }
.pv-matrix-col-label { display: none; font-size: 0.72rem; font-weight: 700; margin-bottom: 2px; }
.pv-matrix-tag { display: flex; align-items: center; gap: 6px; font-size: 0.78rem; font-weight: 700; margin-bottom: 2px; color: #161922; }
.pv-matrix-cell p { margin: 0; font-size: 0.76rem; line-height: 1.38; color: #4E5768; }

/* Tension split */
.pv-tension-bar { width: 100%; height: auto; display: block; }
.pv-tension-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; }
.pv-tension-card {
  padding: 14px; border-top: 3px solid currentColor;
  background: #FFFFFF; border-left: 1px solid #E2E8F0;
  border-right: 1px solid #E2E8F0; border-bottom: 1px solid #E2E8F0;
  cursor: pointer; transition: opacity 220ms ease;
}
.pv-tension-card.is-dim { opacity: 0.38; }
.pv-tension-top { display: flex; justify-content: space-between; align-items: baseline; gap: 8px; font-size: 0.76rem; font-weight: 700; }
.pv-tension-card h5 { margin: 8px 0 4px; font-size: 1rem; line-height: 1.25; color: #161922; }
.pv-tension-tagline { margin: 0 0 8px; font-size: 0.82rem; font-weight: 600; color: #262C3A; }
.pv-tension-summary { margin: 0 0 10px; font-size: 0.8rem; line-height: 1.45; color: #4E5768; }
.pv-tension-list { margin: 0; padding-left: 16px; font-size: 0.78rem; line-height: 1.45; display: flex; flex-direction: column; gap: 4px; color: #2B3242; }
.pv-tension-quote {
  margin: 12px 0 0; padding: 10px 12px; border-left: 2px solid #CBD5E1;
  background: #F2F4F7; font-size: 0.78rem; line-height: 1.45;
  display: flex; flex-direction: column; gap: 6px; color: #161922;
}
.pv-source-trigger {
  color: #312E81; font-size: 0.76rem; font-weight: 600;
  text-decoration: underline; text-underline-offset: 2px;
}
.pv-source-meta { font-size: 0.76rem; color: #4E5768; font-weight: 600; }

@media (max-width: 959px) {
  .pv-waffle-layout, .pv-tension-grid, .pv-context-strip { grid-template-columns: 1fr; }
  .pv-matrix-head, .pv-matrix-row { grid-template-columns: 1fr; gap: 6px; }
  .pv-matrix-head { display: none; }
  .pv-matrix-col-label { display: block; }
  .pv-callout-strip { flex-direction: column; align-items: flex-start; gap: 6px; }
}

@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { transition-duration: 0.01ms !important; scroll-behavior: auto !important; }
}

@media print {
  * { -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
  .vc-sticky-progress { display: none !important; }
  .vc-sticky-plate { position: static !important; top: auto !important; max-height: none !important; overflow: visible !important; }
  .vc-scrolly-grid { display: block !important; }
  .vc-chapter, .pv-block, .pv-matrix-row, .pv-callout-strip { break-inside: avoid; page-break-inside: avoid; }
  .vc-beat, .pv-matrix-row.is-dim, .pv-tension-card.is-dim { opacity: 1 !important; }
  .vc-beat { margin-bottom: 16px !important; min-height: 0 !important; }
}
`;
