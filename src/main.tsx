import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import "./index.css";
import App from "./App";

delete (L.Icon.Default.prototype as { _getIconUrl?: unknown })._getIconUrl;

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
