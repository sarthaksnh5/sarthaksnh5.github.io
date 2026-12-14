import "@fontsource/inter/400.css";
import "@fontsource/inter/600.css";
import "@fontsource/caveat/600.css";
import "./styles.css";
import { createRoot } from "react-dom/client";
import { App } from "./App";

const el = document.getElementById("root")!;
el.innerHTML = ""; // the pre-rendered Classic markup is for search engines and no-JS visitors
createRoot(el).render(<App />);
