<<<<<<< HEAD
This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
=======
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
>>>>>>> 2864269c2ce49626f5e7933f684dcecfe2842fd4
