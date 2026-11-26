## Agent skills

### Issue tracker

Issues and specs live as GitHub issues (`prsantiago/goodquestion`, via `gh` CLI).
Before creating, fetching, or updating tickets, read `docs/agents/issue-tracker.md`.

### Triage labels

Use the five canonical triage labels.
Before triaging an issue, read `docs/agents/triage-labels.md`.

### Domain docs

Single-context layout: root `GLOSSARY.md` and `docs/adr/`.
Before exploring the codebase, read `docs/agents/domain.md`.

### Coding standards & review

Enforced during `/code-review` along the Standards axis.
Before reviewing code changes or designing module interfaces, read `CODING_STANDARDS.md`.

### Architecture & seams

Deep modules bounded under 400 lines. Pure domain models in `src/domain/`, external integrations in `src/adapters/`.
Before refactoring or creating module seams, read `docs/adr/` and `CODING_STANDARDS.md`.
