import { Component, type ErrorInfo, type ReactNode } from "react";

import { initAnalytics, track } from "@/lib/analytics";
import { crashArea } from "@/lib/crash-area";
import { t } from "@/lib/i18n";
import { MascotAnime } from "./mascot-anime";

// React unmounts everything below a root that has no error boundary when a render or an effect throws (react.dev,
// "Catching rendering errors with an error boundary"), which left a page showing only the body's background.
export class PageBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state: { error: Error | null } = { error: null };

  static getDerivedStateFromError(error: unknown) {
    return { error: error instanceof Error ? error : new Error(String(error)) };
  }

  componentDidCatch(error: unknown, info: ErrorInfo) {
    console.error(error);
    void initAnalytics();
    // The area the failing component came from, from a fixed list (crash-area.ts); never the error's text.
    track("app_load", { stage: "error", component: crashArea(info.componentStack) });
  }

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div role="alert" className="flex min-h-screen items-center justify-center bg-app p-6 text-center text-ink">
        <div className="flex max-w-md flex-col items-center">
          <MascotAnime mascot="jules" state="sleep" size={72} />
          <h1 className="mt-4 text-[20px] font-semibold leading-6 tracking-[-0.01em]">{t("page.broken.title")}</h1>
          <p className="mt-2 text-[14px] leading-5 text-ink-secondary">{t("page.broken.body")}</p>
          <button type="button" className="ui-button ui-button-primary press-scale mt-5 min-h-12 rounded-full px-5" onClick={() => location.reload()}>
            {t("page.broken.reload")}
          </button>
        </div>
      </div>
    );
  }
}
