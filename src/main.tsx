import { restoreHousehold } from "./household";
import { WebStatus } from "./WebStatus";
import { SessionGate } from "./SessionGate";
import { createRoot } from "react-dom/client";
import { Component, type ReactNode } from "react";
import App from "./App";
import "./style.css";
class AppBoundary extends Component<{ children: ReactNode }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? (
      <main className="p-8">
        A felület betöltése nem sikerült.{" "}
        <button
          className="cursor-pointer text-teal-300 underline"
          onClick={() => location.reload()}
        >
          Újratöltés
        </button>
      </main>
    ) : (
      this.props.children
    );
  }
}
void restoreHousehold().then(() =>
  createRoot(document.getElementById("root")!).render(
    <AppBoundary>
      <WebStatus />
      <SessionGate>
        <App />
      </SessionGate>
    </AppBoundary>,
  ),
);
