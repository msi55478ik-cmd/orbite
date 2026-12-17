import { CopilotRuntime, createCopilotRuntimeHandler } from "@copilotkit/runtime/v2";
import { createCopilotNodeHandler } from "@copilotkit/runtime/v2/node";
import type { Connect } from "vite";
import { AGUI_AGENT_ID, AGUI_ENDPOINT_PATH, AGUI_PLAN_AGENT_ID, AGUI_STUDY_AGENT_ID, AGUI_TEAM_AGENT_ID } from "../../lib/agui-events";
import { MausbotApprovalsAgent } from "./mausbot-approvals-agent";
import { MausbotStateAgent } from "./mausbot-state-agent";

const nodeHandler = createCopilotNodeHandler(
  createCopilotRuntimeHandler({
    runtime: new CopilotRuntime({
      agents: {
        [AGUI_AGENT_ID]: new MausbotApprovalsAgent(),
        [AGUI_TEAM_AGENT_ID]: new MausbotStateAgent(AGUI_TEAM_AGENT_ID, "MausBot team state"),
        [AGUI_PLAN_AGENT_ID]: new MausbotStateAgent(AGUI_PLAN_AGENT_ID, "MausBot plan state"),
        [AGUI_STUDY_AGENT_ID]: new MausbotStateAgent(AGUI_STUDY_AGENT_ID, "MausBot study state"),
      },
      // Single-user dev fixture: threads are shared, no caller identity.
      threads: { access: "open" },
    }),
  }),
);

// Mounts the AG-UI runtime on the dev server only; the production build
// serves no CopilotKit endpoint, so the client falls back to the existing
// approval flow when it is absent.
export function copilotkitEndpoint(): { name: string; configureServer: (server: { middlewares: Connect.Server }) => void } {
  return {
    name: "copilotkit-endpoint",
    configureServer(server) {
      server.middlewares.use(AGUI_ENDPOINT_PATH, (req, res, next) => {
        void nodeHandler(req, res).catch(next);
      });
    },
  };
}
