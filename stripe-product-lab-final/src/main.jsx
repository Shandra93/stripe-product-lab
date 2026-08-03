import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import { DemoCustomerProvider } from "./context/DemoCustomerContext";
import "./styles.css";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <DemoCustomerProvider>
      <App />
    </DemoCustomerProvider>
  </StrictMode>,
);
