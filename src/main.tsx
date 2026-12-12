/// <reference types="vite/client" />
import { StrictMode, Profiler } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import { motionTokens } from "./motion";
for (const [name, seconds] of Object.entries(motionTokens))
  document.documentElement.style.setProperty(
    `--motion-${name}`,
    `${seconds * 1000}ms`,
  );
import "./workspace.css";
import "./poster.css";
const profiling =
  import.meta.env.DEV && new URLSearchParams(location.search).has("profile");
const app = profiling ? (
  <Profiler
    id="OSLab"
    onRender={(_id, phase, actualDuration, baseDuration) => {
      window.dispatchEvent(
        new CustomEvent("oslab:commit", {
          detail: { phase, actualDuration, baseDuration },
        }),
      );
    }}
  >
    <App />
  </Profiler>
) : (
  <App />
);
createRoot(document.getElementById("root")!).render(
  <StrictMode>{app}</StrictMode>,
);
