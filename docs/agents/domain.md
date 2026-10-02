# Domain Docs

This repo uses a single-context domain layout.

## Before exploring the codebase

- Read `GLOSSARY.md` at the repo root.
- Read ADRs in `docs/adr/` that touch the area you are about to work in.

If these files or directories do not exist, proceed silently.
The domain-modeling skill creates them lazily when terms or decisions
get resolved.

## File structure

- `GLOSSARY.md`: shared domain vocabulary.
- `docs/adr/`: architecture decision records, numbered as
  `0001-<decision-slug>.md`.

## Use the glossary's vocabulary

When naming a domain concept in an issue, proposal, hypothesis, or test,
use the term defined in `GLOSSARY.md`.

If a needed concept is absent, reconsider whether it belongs to the
domain. Record genuine vocabulary gaps for domain-modeling.

## Flag ADR conflicts

If a proposal contradicts an existing ADR, identify that ADR explicitly
and explain why the decision should be reopened.
