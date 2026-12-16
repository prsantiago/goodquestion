import { hydrateRoot } from "react-dom/client";
import type { ResearchAnswer } from "../orchestrator/research-answer.js";
import { LandingPage } from "./pages.js";
import { StoryPage } from "./story-page.js";

const rootEl = document.getElementById("root")!;
const payloadEl = document.getElementById("gq-story-data");

if (payloadEl?.textContent) {
  const result = JSON.parse(payloadEl.textContent) as ResearchAnswer;
  hydrateRoot(rootEl, <StoryPage result={result} />);
} else {
  hydrateRoot(rootEl, <LandingPage />);
}
