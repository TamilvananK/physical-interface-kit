import { createRoot } from "react-dom/client";
import { App } from "./App.tsx";

// Leave installation to the browser menu or address-bar icon.
window.addEventListener("beforeinstallprompt", (event) => event.preventDefault());
createRoot(document.getElementById("root")!).render(<App />);
