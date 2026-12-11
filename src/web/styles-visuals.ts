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
.pv-unit-tag { margin-left: auto; font-size: 0.76rem; color: #4E5768; font-variant-numeric: tabular-nums; }
.pv-svg { width: 100%; height: auto; display: block; overflow: visible; }
.pv-inspect-bar {
  font-size: 0.78rem; line-height: 1.45; color: #4E5768;
  padding-top: 10px; border-top: 1px solid #CBD5E1; min-height: 36px;
}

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
  .pv-tension-grid { grid-template-columns: 1fr; }
}

@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { transition-duration: 0.01ms !important; scroll-behavior: auto !important; }
}

@media print {
  * { -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
  .vc-sticky-progress { display: none !important; }
  .vc-sticky-plate { position: static !important; top: auto !important; max-height: none !important; overflow: visible !important; }
  .vc-scrolly-grid { display: block !important; }
  .vc-chapter, .pv-block { break-inside: avoid; page-break-inside: avoid; }
  .vc-beat { opacity: 1 !important; margin-bottom: 16px !important; min-height: 0 !important; }
}
`;
