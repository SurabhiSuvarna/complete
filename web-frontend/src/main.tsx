import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";
import { ethers } from "ethers";
(window as any).ethers = ethers;


createRoot(document.getElementById("root")!).render(<App />);
