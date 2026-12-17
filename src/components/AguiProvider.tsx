import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { CopilotKitProvider } from "@copilotkit/react-core/v2";
import { AGUI_ENDPOINT_PATH } from "@/lib/agui-events";

const AguiAvailableContext = createContext(false);

export function useAguiAvailable(): boolean {
  return useContext(AguiAvailableContext);
}

// The AG-UI runtime lives on the dev server only. When it answers, the
// approvals UI runs through it; when it does not, the existing approval
// flow renders unchanged and no CopilotKit code runs.
export function AguiProvider({ children }: { children: ReactNode }) {
  const [available, setAvailable] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 2000);
    fetch(`${AGUI_ENDPOINT_PATH}/info`, { signal: controller.signal })
      .then((res) => {
        if (res.ok) setAvailable(true);
      })
      .catch(() => undefined)
      .finally(() => window.clearTimeout(timer));
    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, []);
  if (!available) return <>{children}</>;
  return (
    <CopilotKitProvider runtimeUrl={AGUI_ENDPOINT_PATH} enableInspector={false}>
      <AguiAvailableContext.Provider value>{children}</AguiAvailableContext.Provider>
    </CopilotKitProvider>
  );
}
