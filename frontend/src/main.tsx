import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import { desktopHost } from "./lib/desktop";
import { WindowTitleBar } from "./components/WindowTitleBar";
import "./index.css";

document.addEventListener("keydown", (event) => {
  if (!(event.ctrlKey || event.metaKey) || event.key.toLowerCase() !== "a") return;
  const el = event.target;
  if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement ||
      (el instanceof HTMLElement && el.isContentEditable)) return;
  event.preventDefault();
}, true);

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    {desktopHost && <WindowTitleBar />}
    <App />
  </React.StrictMode>,
);
