import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App.jsx";
import css from "./index.css?inline";
import { captureInviteFromUrl } from "./multiplayer/invite.js";

// The stylesheet travels inside the JS bundle, so a stale cache or a failed CSS request can never leave the app unstyled.
const styleEl = document.createElement("style");
styleEl.textContent = css;
document.head.appendChild(styleEl);

captureInviteFromUrl();

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
