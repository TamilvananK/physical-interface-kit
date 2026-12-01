import { createRoot } from "react-dom/client";
import { App } from "./App.tsx";
import { registerShell } from "./offline/shell.ts";
registerShell();
createRoot(document.getElementById("root")!).render(<App />);
