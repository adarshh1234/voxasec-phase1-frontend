# VOXASEC Frontend — Runtime Behaviour Firewall & AI Code Analyzer

VOXASEC is the frontend console for inspecting AI-generated code (Cursor, Claude, ChatGPT, Antigravity, Copilot, Gemini, Devin, or Unknown) for security vulnerabilities, hardcoded secrets, hallucinated packages, insecure configurations, and logic bugs.

This milestone implements the complete **frontend** with a centralized, typed mock API layer (`lib/api/client.ts`) ready to swap to the Node.js + MongoDB + BullMQ backend.

## Tech Stack

- **Framework**: Next.js 15 (App Router) + TypeScript (strict)
- **Styling**: Tailwind CSS v4 + dark-only VoxaSec design tokens (`#0A0A0A` / `#F43F3A`)
- **Code & Diff**: `@monaco-editor/react` (`Editor` + `DiffEditor`)
- **State & Data**: TanStack Query, Zustand, React Hook Form + Zod
- **Charts & Motion**: Recharts, Framer Motion, `lucide-react`
- **Testing**: Vitest + React Testing Library, Playwright

## Run Commands

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Typecheck & production build
npm run typecheck
npm run build

# Run unit tests (Vitest + RTL)
npm test

# Run E2E smoke test (Playwright)
npx playwright install chromium
npm run test:e2e
```

## Project Structure

```text
app/
  page.tsx                        # Landing page
  login/page.tsx                  # Mock login with Zod validation
  signup/page.tsx                 # Mock signup with Zod validation
  console/
    layout.tsx                    # ConsoleShell wrapper
    dashboard/page.tsx            # KPIs, Recharts telemetry, recent scans
    analyzer/page.tsx             # AI Code Analyzer (input -> progress -> results)
    scans/page.tsx                # Scan history with search/filter/pagination
    scans/[id]/page.tsx           # Saved scan results view
    policies/page.tsx             # Coming soon placeholder
    integrations/page.tsx         # Coming soon placeholder
    settings/page.tsx             # Profile, org, masked API keys, data policy
components/
  ui/                             # Reusable dark-themed UI primitives
  layout/                         # Logo & ConsoleShell (sidebar + topbar)
  analyzer/                       # CodeEditor, DiffViewer, AnalyzerInputPanel,
                                  # ScanResultsView, FindingDrawer, PackageResultsTable
  dashboard/                      # DashboardCharts (Recharts)
lib/
  api/client.ts                   # Single centralized API client (mock/real switch)
  schemas/                        # Zod schemas (Finding, Scan, Auth, ApiError)
  utils/                          # Languages (30+), sanitize, export (JSON/MD/SARIF)
mocks/
  seedScans.ts                    # Seeded multi-language demo scans + sample AI code
  analyzerEngine.ts               # Client-side mock deterministic + AI analyzer
store/useAppStore.ts              # Zustand UI & session state
types/index.ts                    # Shared TypeScript types inferred from Zod
tests/
  unit/                           # Vitest + React Testing Library tests
  e2e/                            # Playwright smoke test
```

## Swapping the Mock API for the Real Node/Mongo Backend

All network calls are isolated in `lib/api/client.ts` behind typed contracts matching:

- `POST /api/v1/scans`
- `GET /api/v1/scans`
- `GET /api/v1/scans/:id`
- `PATCH /api/v1/findings/:id`
- `POST /api/v1/auth/login`
- `POST /api/v1/auth/signup`
- `GET /api/v1/dashboard/stats`

To connect the real backend:
1. Copy `.env.example` to `.env.local`.
2. Set `NEXT_PUBLIC_USE_MOCK_API=false`.
3. Set `NEXT_PUBLIC_API_BASE_URL=http://localhost:4000` (your Fastify/Express server URL).

No UI components need to be modified.
