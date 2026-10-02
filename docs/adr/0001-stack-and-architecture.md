# ADR 0001: Architecture, Stack, and Pipeline Seams for GoodQuestion MVP

## Status
Accepted

Actualización 2026-10-02: la decisión 4 de presentación queda sustituida por
[ADR 0002](0002-visual-story-generation-and-rendered-review.md), concretada
con React/shadcn en Q16. La decisión 2 de orquestación queda sustituida por
[ADR 0003](0003-langgraph-real-pipeline.md), confirmado en Q16–Q17. Las
decisiones inferiores conservan la arquitectura histórica, no la vigente.

## Context
GoodQuestion is an autonomous system that converts a raw, multi-paragraph user submission (question, context, audience, geographical scope, pasted CSV/tables) into an interactive, scroll-driven web presentation backed by verified web research.
The spec (.scratch/goodquestion-mvp/spec.md) requires:
- Single text input with no user clarification loops.
- Multi-stage agent coordination: Planning -> Research -> Storytelling & Storyboard -> Visual Build -> Double Check -> Async Delivery.
- Double Check scoped to narrative and design, without re-opening research or an editorial iteration cap.
- Publication at unguessable URLs with noindex directives, and email delivery to a fixed recipient configured via environment variables.
- Hermetic testability with high-leverage seams.

## Decisions

1. **Language & Runtime**: TypeScript (Node.js v24 LTS).
   - TypeScript guarantees structural integrity across complex domain models (`EvidenceBase`, `Figure`, `SceneDefinition`, `RevisionRequest`).
   - Node 24 provides native ESM, native `crypto`, native `fetch`, and native `node:sqlite`.

2. **Pipeline Architecture as Pure Deep Modules**:
   - Rather than using heavyweight frameworks (LangChain, CrewAI), the core pipeline is built as typed TypeScript classes with injected dependencies (adapters).
   - Ingestion: `InputParser`
   - Planning: `PlanningAgent`
   - Research: `ResearchAgent` consuming `SearchTool` and `PageFetcher`
   - Storytelling: `StorytellingAgent` yielding `Storyboard`
   - Design & Build: `StoryBuilder` yielding `BuiltStoryArtifact`
   - Double Check: `DoubleCheckAgent` reviewing and returning `DoubleCheckReport` / driving repair
   - Server & Delivery: `StoryJobRunner`, `EmailTransport`

3. **Adapter Seams for External I/O**:
   - Web Search & Scraping: `MockSearchTool` / `MockPageFetcher` for fast, deterministic unit & integration tests, and live implementations for production.
   - LLM: `ModelAdapter` interface with deterministic mock adapters for zero-cost, hermetic testing.
   - Email: `MockEmailTransport` capturing dispatches in memory for assertions, alongside SMTP/API transport.

4. **Client Presentation**:
   - Native HTML5, modern CSS sticky scrollytelling, and vanilla JavaScript scroll observers.
   - Zero heavyweight client framework overhead; immediate load, 60fps scrolling, fully accessible citations.

5. **Security & Privacy**:
   - Story identifiers are generated using cryptographically random strings (>= 128-bit entropy).
   - Stories are served with `X-Robots-Tag: noindex, nofollow` and `<meta name="robots" content="noindex, nofollow">`.
   - No public directory or listing endpoint exists.

## Consequences
- The system is easily tested offline without burning API credits or suffering network flakiness.
- High velocity and strict contract enforcement at each stage of the pipeline.
- Production readiness can be verified on both synthetic and live web data.
