import { hydrateRoot } from "react-dom/client";
import { LandingPage } from "./pages.js";
hydrateRoot(document.getElementById("root")!, <LandingPage />);
