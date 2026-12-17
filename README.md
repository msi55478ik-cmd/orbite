# Orbite — AI agents that live on your phone

**Orbite** is an open-source Android super-app that runs a whole team of AI agents **entirely on your phone** — no cloud server, no subscription, no second computer. The agent server runs on-device (proot + Node.js inside the Android shell), the interface is mobile-first, and everything works standalone on an affordable phone.

Built and maintained by **Sam Abou** in Abidjan, Côte d'Ivoire. Orbite is a fork and mobile reimagining of [OpenMausBot](https://github.com/milind-soni/OpenMausBot) by Milind Soni (Apache 2.0), redesigned from the ground up for phones: thumb-first navigation, bottom sheets, native gestures, and a design language inspired by Apple's Liquid Glass and the best mobile agent apps.

## Screenshots

| Sidebar | Chat (dark) | Approvals |
|---|---|---|
| ![Sidebar](docs/screenshots/sidebar-light.png) | ![Chat](docs/screenshots/chat-dark.png) | ![Approval](docs/screenshots/approval-light.png) |

| Settings | Study quiz | Mascots |
|---|---|---|
| ![Settings](docs/screenshots/settings-dark.png) | ![Study quiz](docs/screenshots/study-quiz-light.png) | ![Mascots](docs/screenshots/mascots-light.png) |

## What Orbite does

- **A team of agents on your phone.** Eight agents, each with its own personality, color, and animated mascot (Jules the planet, and seven moons orbiting him). Chat with one, or let the team coordinate.
- **The server lives in the phone.** A native Android shell embeds the bot server (proot + Node). Pair once, and the app runs alone — your data never needs a server elsewhere.
- **Your messages wear the agent's color.** User bubbles take the current agent's HCT color, iMessage-style: flat fill, grouped bubbles, reactions, reply threads.
- **Approvals in the conversation.** When an agent wants to sign in, pay, or send something, an approval card appears inline in the chat. One tap decides; everything is journaled.
- **Live agent cards.** Each agent has a living card in the sidebar: resting state, current task, progress — tap to open its detail.
- **A study section that teaches, never answers.** A tutor and a separate examiner for high-school science (Terminale D curriculum, 66 chapters): the tutor guides with questions, the examiner tests what was taught. The never-give-the-answer rule is enforced in code and covered by tests (251/251).
- **Open protocols.** MCP, A2A, AG-UI, A2UI and friends — agents can call tools, hand work to each other, and render rich interfaces.
- **Premium mobile design.** Liquid Glass surfaces for floating chrome, concentric corner radii, 48dp touch targets measured in the test gauntlet, light and dark themes, full French localization in progress.

## Architecture

```
┌─────────────────────────────────────────────┐
│  Android shell (native, arm64)              │
│  ┌───────────────────────────────────────┐  │
│  │  Orbite interface (React, mobile-    │  │
│  │  first 360×800)                       │  │
│  └──────────────┬────────────────────────┘  │
│                 │ loopback                  │
│  ┌──────────────▼────────────────────────┐  │
│  │  Bot server (Node.js under proot)     │  │
│  │  agents · tools · approvals · study   │  │
│  └───────────────────────────────────────┘  │
└─────────────────────────────────────────────┘
```

- `src/` — the mobile-first interface (React + TypeScript)
- `server/` — the agent server (bots, tools, approvals, study engine)
- `shared/` — shared contracts between interface and server
- `packages/` — protocol and utility packages
- `docs/` — design and architecture notes

## Getting started

Requirements: Node.js ≥ 24 and pnpm.

```bash
pnpm install
pnpm dev        # start the development interface
```

To build the production interface:

```bash
NODE_OPTIONS=--max-old-space-size=4608 ./node_modules/.bin/vite build
```

The Android APK packages the built interface with the embedded server; see `docs/` for the packaging notes.

## Why this project exists

Agent technology usually assumes a cloud subscription, a powerful laptop, and a credit card. Orbite assumes a phone. It is built for students and builders who have an Android phone and nothing else — a full multi-agent system, with a tutor for exam preparation, that runs standalone on hardware that costs less than a month of cloud bills. If agents are the future of computing, they should fit in everyone's pocket.

## Contributing

Issues and pull requests are welcome. Please keep the mobile-first rules: 360×800 first, 48dp minimum touch targets, bottom sheets edge-to-edge, one primary action per screen, and every screen verified by manipulation — not just screenshots.

## Attribution

Orbite is based on **OpenMausBot** © 2026 Milind Soni and OpenMausBot contributors, used under the Apache License 2.0. See [NOTICE](NOTICE) for full attributions, including T3 Code (MIT) components.

## License

Apache License 2.0 — see [LICENSE](LICENSE).
