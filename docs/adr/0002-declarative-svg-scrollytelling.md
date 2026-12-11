# ADR 0002: Custom React + SVG Visual-Journalism Blocks with Client-Hydrated Scrollytelling

Status: Accepted. Date: 2026-12-10.
Supersedes: Section 3 of [ADR 0001](0001-mvp-architecture.md).

## Decision

Render each GoodQuestion story (`/r/:id`) as a client-hydrated React experience backed by a closed catalog of six bespoke React + SVG declarative visual-journalism blocks (`magnitude_comparison`, `waffle_share`, `trend_trajectory`, `gap_bridge`, `tension_split`, `comparative_matrix`) driven by narrative scroll beats.

## Context & Trade-offs

- **Rejected: Third-party dashboard chart libraries (Recharts, Chart.js, ECharts).** They optimize for generic BI dashboards rather than editorial visual storytelling, resist beat-driven highlight choreography, bloat the client bundle, and degrade poorly under `@media print`.
- **Rejected: LLM-generated arbitrary HTML/CSS/SVG.** Unreliable grounding, fragile responsiveness, broken print fidelity, and unpredictable security/validation boundaries.
- **Accepted trade-off:** Building and maintaining six purpose-built SVG components (optionally using lightweight math helpers only) requires upfront component engineering, in exchange for deterministic single-unit schema validation, smooth scroll-beat spotlighting, interactive provenance tooltips, and crisp print/PDF output.
