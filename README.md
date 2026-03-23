# HabitOS - Next-Generation Habit Intelligence Platform

HabitOS is an offline-first, AI-assisted life optimization platform built with a production-oriented Next.js architecture.

## Monorepo structure

- `web/`: Next.js App Router app (TypeScript, Tailwind, Framer Motion, Zustand, Recharts)
- `functions/`: optional Firebase Cloud Functions scaffold (future online backend mode)
- `firebase/`: optional Firebase security/deployment templates
- `docs/`: architecture and deployment guides

## Implemented phases (end-to-end in local-first mode)

- Phase 1-2: Habit CRUD, flexible tracking, streaks, completion metrics, missed detection
- Phase 3: Heatmap, weekly/monthly trends, category analytics, weak-day prediction
- Phase 4: Smart coach with behavior-aware context + resilient fallback mode
- Phase 5: XP, levels, badges, challenges, reward shop, avatar evolution
- Phase 6: Social simulation (friends, follows, feed, invitations, leaderboards)
- Phase 7: Mood tracker, journal, focus timer with saved stats
- Phase 8: Browser notifications with adaptive reminder timing
- Phase 9: UX polish, drag-drop habit reordering, theme presets, micro-interactions
- Phase 10: IndexedDB offline sync queue + sync state UI
- Phase 11: CSV export, printable report export, integration adapter stubs
- Phase 12: Burnout risk, life score, adaptive difficulty, digital-twin forecast, voice-log prototype
- Phase 13: Security headers and runtime hardening in Next.js config
- Phase 14: Modular architecture documentation and service boundaries
- Phase 15: Deployment templates for Vercel + Firebase Hosting

## Run the app

1. `cd web`
2. Copy `.env.example` to `.env.local`
3. Add `OPENAI_API_KEY` (optional but recommended for full coach responses)
4. `npm install`
5. `npm run dev`
