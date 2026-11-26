# Coding Standards

Enforced during `/code-review` along the **Standards** axis.
These standards capture repository architectural principles and judgment calls that automated linters cannot verify.

---

## 1. Module Depth & Interfaces

- **Deep Modules over Shallow Wrappers:** Modules must have a high ratio of internal behavior to interface complexity. Expose small, simple public interfaces that hide significant complexity (Ousterhout's rule).
- **The Interface is the Test Surface:** Tests must verify behavior against the public interface of a module or seam, not inspect private internals. If testing a unit requires exposing private methods, the seam is in the wrong place.
- **Single Source of Truth:** Do not duplicate domain schemas, transformation logic, or business rules across files.

---

## 2. Seams & Locality

- **Adapter Boundaries:** All external integrations (LLM APIs, search engines, job stores, email delivery, file systems) must sit behind domain adapters in `src/adapters/`.
- **Pure Domain Models:** Files in `src/domain/` must remain pure TypeScript definitions and Zod schemas. Never import external SDKs (LangChain, Exa, OpenRouter, nodemailer) into `src/domain/`.
- **Pure Computation Locality:** Colocate pure data transformations (Map-Reduce collation, passage re-indexing, scoring) in focused pure modules rather than inlining them inside stateful orchestrators or HTTP runners.

---

## 3. File Cohesion & Size Budgets

- **Budget:** Keep files cohesive and under 400 lines of code.
- **Decomposition:** When a file approaches 400 lines, extract cohesive sub-modules:
  - Separate prompt templates and LLM schema definitions from runtime orchestration.
  - Separate HTTP route handlers from domain service logic.
  - Separate UI rendering components from data-fetching or state-management logic.
- **No Catch-All Monoliths:** Avoid dumping unrelated helper functions into generalist files. Give each file a single, well-defined responsibility.

---

## 4. LLM & Prompt Discipline

- **Bounded Payloads:** Never send unbounded strings or arbitrary document collections to LLM endpoints. All document inputs must be pre-filtered, truncated, or batched before prompt injection.
- **Prompt Separation:** Prompts must not be constructed ad-hoc via inline string interpolation across business logic. Define structured prompt builders or templates alongside their validation schemas.
- **Observability:** LLM invocations, token counts, model identifiers, durations, and retry attempts must be recorded or emitted as structured events.

---

## 5. Failure Transparency

- **Observable Errors:** Never swallow unexpected errors or silently return fallback mock data in production code paths.
- **Structured Degradation:** When falling back to alternative providers or secondary models, log the primary failure reason and record the effective provider used.
