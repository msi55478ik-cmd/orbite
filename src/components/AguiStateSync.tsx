import { useEffect, useRef } from "react";
import { useAgent, useAgentContext } from "@copilotkit/react-core/v2";
import { recordAgUiEvent, type AgUiEvent, type AgUiStateKind } from "@/lib/agui-events";

// Mirrors one tab's live state through the AG-UI runtime, on the same
// pattern as the approvals tab: one run per state change, every event
// recorded, resumed by runAgent when a run ever pauses — never by
// useHumanInTheLoop, which cannot resume a finished run.
export function AguiStateSync({ runtimeAgentId, kind, snapshot, description }: {
  runtimeAgentId: string;
  kind: AgUiStateKind;
  snapshot: unknown;
  description: string;
}) {
  const { agent, isReady } = useAgent({ agentId: `${runtimeAgentId}-tab`, runtimeAgentId, threadId: runtimeAgentId });
  // @copilotkit/react-core 1.91.0 (v2): useCopilotReadable is a v1 export;
  // the v2 bundle exposes the same hook as useAgentContext.
  useAgentContext({ description, value: snapshot });
  const sentRef = useRef<string | null>(null);
  const key = JSON.stringify({ kind, snapshot });

  useEffect(() => {
    const { unsubscribe } = agent.subscribe({
      onEvent: ({ event }) => {
        recordAgUiEvent(event as unknown as AgUiEvent);
      },
    });
    return unsubscribe;
  }, [agent]);

  useEffect(() => {
    if (!isReady || agent.isRunning) return;
    if (sentRef.current === key) return;
    sentRef.current = key;
    void agent.runAgent({ forwardedProps: { state: { kind, snapshot } } });
  }, [isReady, agent, agent.isRunning, key, kind, snapshot]);

  return null;
}
