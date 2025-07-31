import { createRoot } from "react-dom/client";
import { LanguageProvider } from "@/hooks/use-language";
import App from "./App";
import "./index.css";

createRoot(document.getElementById("root")!).render(
  <LanguageProvider>
    <App />
  </LanguageProvider>
);
