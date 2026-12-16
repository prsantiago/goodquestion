export const styles = `
*, *::before, *::after { box-sizing: border-box; }
html { scroll-behavior: smooth; }
body { margin: 0; -webkit-font-smoothing: antialiased; text-rendering: optimizeLegibility; background: #FFFFFF; color: #161922; font-family: "IBM Plex Sans", -apple-system, BlinkMacSystemFont, sans-serif; }
button, textarea { font: inherit; }

/* Variant C ("Briefing Desk") Landing Composer */
.vc-desk-box { max-width: 780px; margin: 64px auto 0; padding: 0 28px; }
.vc-landing-title {
  margin: 0 0 28px; font-family: "Source Serif 4", Georgia, serif;
  font-size: clamp(2rem, 4vw, 3rem); line-height: 1.1; font-weight: 600;
}
.vc-form { border-top: 1px solid #CBD5E1; padding-top: 22px; display: flex; flex-direction: column; gap: 12px; }
.vc-label { font-size: 0.88rem; font-weight: 600; color: #161922; }
.vc-textarea {
  width: 100%; min-height: 170px; padding: 16px; border: 1.5px solid #94A3B8; border-radius: 3px;
  background: #F8FAFC; color: #161922; font: inherit; font-size: 1rem; line-height: 1.55; resize: vertical;
}
.vc-textarea:focus { outline: none; border-color: #312E81; background: #FFFFFF; }
.vc-textarea:disabled { opacity: 0.7; }
.vc-form-bar { display: flex; justify-content: space-between; align-items: center; gap: 16px; flex-wrap: wrap; font-size: 0.84rem; color: #4E5768; }
.vc-primary-btn {
  padding: 11px 22px; border: none; border-radius: 3px; cursor: pointer;
  background: #312E81; color: #FFFFFF; font-weight: 600; font-size: 0.92rem;
}
.vc-primary-btn:hover { background: #1E1B4B; }
.vc-primary-btn:disabled { opacity: 0.6; cursor: wait; }
.vc-status { margin: 4px 0 0; font-size: 0.86rem; color: #312E81; font-weight: 600; }
.vc-error { margin: 4px 0 0; padding: 12px 14px; border-left: 3px solid #BE123C; background: #FEF2F2; color: #BE123C; font-size: 0.86rem; overflow-wrap: anywhere; }

/* Variant C ("Briefing Desk") Story Page */
.vc-root {
  min-height: 100vh;
  background: #FFFFFF;
  color: #161922;
  font-family: "IBM Plex Sans", -apple-system, BlinkMacSystemFont, sans-serif;
  padding-bottom: 96px;
}
.vc-topbar {
  max-width: 1260px; margin: 0 auto; padding: 18px 28px;
  display: flex; justify-content: space-between; align-items: center;
  border-bottom: 2px solid #161922;
}
.vc-brand {
  text-decoration: none;
  font-family: "Source Serif 4", Georgia, serif; font-size: 1.3rem; font-weight: 700; color: #161922;
}
.vc-top-note { font-size: 0.84rem; color: #4E5768; }
.vc-link-btn {
  color: #312E81; font-weight: 600; font-size: 0.88rem; text-decoration: underline; text-underline-offset: 3px;
}

/* Inverted-Pyramid Executive Brief */
.vc-brief { max-width: 1260px; margin: 0 auto; padding: 40px 28px 34px; }
.vc-question { margin: 0 0 10px; font-size: 0.92rem; font-weight: 600; color: #BE123C; }
.vc-headline {
  margin: 0 0 14px; font-family: "Source Serif 4", Georgia, serif;
  font-size: clamp(2rem, 3.8vw, 3.1rem); line-height: 1.09; font-weight: 600; max-width: 28ch;
}
.vc-dek { margin: 0 0 24px; font-size: 1.08rem; line-height: 1.5; color: #4E5768; max-width: 68ch; }
.vc-brief-grid {
  display: grid; grid-template-columns: 1.45fr 0.85fr; gap: 36px; margin-bottom: 28px;
}
.vc-exec-summary { margin: 0; font-size: 1.03rem; line-height: 1.62; color: #262C3A; max-width: 66ch; }
.vc-verdict-box {
  padding: 16px 18px; background: #F2F4F7; border-left: 3px solid #312E81;
  font-size: 0.9rem; line-height: 1.5;
}
.vc-verdict-box strong { display: block; margin-bottom: 6px; color: #312E81; }
.vc-verdict-box p { margin: 0; color: #2E3545; }

.vc-dim-strip {
  display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
  border-top: 1px solid #161922; border-bottom: 1px solid #CBD5E1;
}
.vc-dim-cell {
  padding: 14px; text-decoration: none; display: flex; flex-direction: column; gap: 4px;
  border-right: 1px solid #E2E8F0; transition: background 180ms ease; color: inherit;
}
.vc-dim-cell:first-child { padding-left: 0; }
.vc-dim-cell:last-child { border-right: none; }
.vc-dim-cell:hover { background: #F8FAFC; }
.vc-dim-name { font-size: 0.78rem; color: #4E5768; font-weight: 600; }
.vc-dim-badge { font-size: 0.96rem; font-weight: 700; font-variant-numeric: tabular-nums; }
.vc-dim-summary { font-size: 0.78rem; color: #4E5768; line-height: 1.4; }
.vc-dim-cell.tone-primary .vc-dim-badge { color: #312E81; }
.vc-dim-cell.tone-contrast .vc-dim-badge { color: #BE123C; }
.vc-dim-cell.tone-mixed .vc-dim-badge { color: #4E5768; }
.vc-dim-cell.tone-caution .vc-dim-badge { color: #B45309; }

/* Sticky Top Chapter Progress Rail */
.vc-sticky-progress {
  position: sticky; top: 0; z-index: 40;
  background: rgba(255, 255, 255, 0.96); backdrop-filter: blur(8px);
  border-top: 1px solid #CBD5E1; border-bottom: 1px solid #CBD5E1;
}
.vc-progress-inner {
  max-width: 1260px; margin: 0 auto; padding: 0 28px;
  display: flex; gap: 4px; overflow-x: auto;
}
.vc-progress-item {
  padding: 11px 12px; font-size: 0.8rem; font-weight: 500; color: #4E5768;
  text-decoration: none; white-space: nowrap; border-bottom: 2.5px solid transparent;
  display: inline-flex; align-items: center; gap: 6px;
}
.vc-progress-item span { font-weight: 700; font-variant-numeric: tabular-nums; }
.vc-progress-item.is-active { color: #312E81; font-weight: 700; border-bottom-color: #312E81; }

/* 40% / 60% Scrollytelling Split Grid */
.vc-main { max-width: 1260px; margin: 0 auto; padding: 0 28px; }
.vc-chapter { padding: 52px 0 48px; scroll-margin-top: 64px; }
.vc-chapter-rule {
  border-top: 2px solid #161922; padding-top: 10px; margin-bottom: 22px;
  font-size: 0.82rem; font-weight: 700; color: #312E81;
}
.vc-scrolly-grid {
  display: grid; grid-template-columns: minmax(0, 0.4fr) minmax(0, 0.6fr); gap: 40px; align-items: stretch;
}
.vc-chapter-title {
  margin: 0 0 10px; font-family: "Source Serif 4", Georgia, serif;
  font-size: clamp(1.55rem, 2.5vw, 2.15rem); line-height: 1.15; font-weight: 600;
}
.vc-chapter-summary { margin: 0 0 24px; font-size: 0.94rem; line-height: 1.55; color: #4E5768; }
.vc-narrative-col { display: flex; flex-direction: column; padding-bottom: 8vh; }
.vc-visual-col { position: relative; }
.vc-beat {
  padding: 26px 0; border-top: 1px solid #E2E8F0;
  opacity: 0.42; transition: opacity 220ms ease; cursor: pointer;
  min-height: 36vh; display: flex; flex-direction: column; justify-content: center;
}
.vc-beat.is-active { opacity: 1; }
.vc-beat-lead { margin: 0 0 6px; font-size: 1rem; font-weight: 700; line-height: 1.38; color: #161922; }
.vc-beat-body { margin: 0 0 10px; font-size: 0.94rem; line-height: 1.62; color: #2B3242; max-width: 56ch; }
.vc-beat-source-row { display: flex; }
.vc-quote-toggle {
  background: none; border: none; padding: 0; cursor: pointer; text-align: left;
  font-size: 0.78rem; font-weight: 600; color: #312E81; line-height: 1.45;
}
.vc-quote-toggle:hover { text-decoration: underline; }
.vc-inline-quotes {
  margin-top: 10px; padding: 12px 14px; background: #F2F4F7; border-left: 2.5px solid #312E81;
  display: flex; flex-direction: column; gap: 10px; font-size: 0.82rem;
}
.vc-quote-item blockquote { margin: 0 0 4px; color: #161922; line-height: 1.48; }
.vc-quote-item a { color: #312E81; font-weight: 600; text-decoration: underline; text-underline-offset: 2px; }
.vc-quote-meta { color: #4E5768; font-weight: 600; }

.vc-sticky-plate {
  position: sticky; top: 68px; background: #F2F4F7; padding: 20px 24px;
  border: 1px solid #CBD5E1;
  max-height: calc(100vh - 96px); overflow-y: auto;
}
.vc-degraded-note { margin: 0; font-size: 0.86rem; color: #4E5768; line-height: 1.5; }

/* Optional Client Evidence Comparison Callout */
.vc-client-callout {
  max-width: 1260px; margin: 24px auto 0; padding: 24px 28px;
  border-top: 1px solid #CBD5E1; background: #F2F4F7;
}
.vc-client-callout h2 { margin: 0 0 14px; font-family: "Source Serif 4", Georgia, serif; font-size: 1.25rem; font-weight: 600; }
.vc-client-callout h3 { margin: 0 0 8px; font-size: 0.86rem; font-weight: 700; color: #312E81; }
.vc-client-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 24px; }
.vc-client-callout ul { margin: 0; padding-left: 18px; font-size: 0.88rem; line-height: 1.55; color: #2B3242; }

/* Compact 2-Column Sources & Unresolved Gaps Ledger */
.vc-biblio {
  max-width: 1260px; margin: 40px auto 0; padding: 32px 28px 0;
  border-top: 2px solid #161922;
  display: grid; grid-template-columns: 1.35fr 0.85fr; gap: 40px;
}
.vc-biblio h2 { margin: 0 0 14px; font-family: "Source Serif 4", Georgia, serif; font-size: 1.35rem; font-weight: 600; }
.vc-source-ol {
  margin: 0; padding-left: 20px; columns: 2; column-gap: 24px;
  font-size: 0.82rem; line-height: 1.5;
}
.vc-source-ol li { break-inside: avoid; margin-bottom: 8px; }
.vc-source-ol a { color: #312E81; font-weight: 600; text-decoration: none; }
.vc-source-ol a:hover { text-decoration: underline; }
.vc-source-ol span { color: #4E5768; }
.vc-gap-ul { margin: 0; padding-left: 18px; display: flex; flex-direction: column; gap: 10px; font-size: 0.88rem; line-height: 1.55; color: #2B3242; }
.vc-empty-gaps { margin: 0; font-size: 0.88rem; color: #4E5768; }
.vc-footer { max-width: 1260px; margin: 36px auto 0; padding: 20px 28px 0; border-top: 1px solid #CBD5E1; }

@media (max-width: 959px) {
  .vc-brief-grid, .vc-biblio { grid-template-columns: 1fr; gap: 20px; }
  .vc-dim-strip { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .vc-dim-cell { border-right: none; border-bottom: 1px solid #E2E8F0; padding: 10px 0; }
  .vc-source-ol { columns: 1; }
  /* Mobile invariant: narrative text on top, interactive visual directly below */
  .vc-scrolly-grid { grid-template-columns: 1fr; gap: 20px; }
  .vc-narrative-col { padding-bottom: 0; }
  .vc-beat { min-height: 0; opacity: 1; }
  .vc-sticky-plate { position: static; max-height: none; overflow: visible; padding: 16px; }
}
`;
