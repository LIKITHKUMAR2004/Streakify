# HabitOS Architecture (Phase 14)

## Principles

- Offline-first: localStorage + IndexedDB queue keep core flows available without network.
- Modular services: each domain has a focused store and utility layer.
- Sync-ready: local operations are mirrored into an IndexedDB queue for future backend replay.
- Progressive enhancement: AI, notifications, and integrations degrade gracefully.

## Module map

- `web/src/store/useHabitStore.ts`: habits, tracking, gamification, social graph state
- `web/src/store/useLifeStore.ts`: mood, journal, focus timer state
- `web/src/store/useNotificationStore.ts`: reminder policies + browser notification delivery
- `web/src/store/useSyncStore.ts`: queue health, online/offline status, queue flush lifecycle
- `web/src/lib/offline/operationQueue.ts`: IndexedDB queue primitives
- `web/src/lib/future/intelligence.ts`: burnout/life-score/twin prediction heuristics
- `web/src/lib/integrations/`: export and connector adapter boundaries

## UI route domains

- `/dashboard`: habit ops, gamification, sync signal
- `/analytics`: heatmap + trends + predictive analytics
- `/coach`: contextual smart coaching interface
- `/social`: friends/follows/feed/challenge invitations
- `/life`: mood/journal/focus modules
- `/notifications`: adaptive reminder controls
- `/sync`: queue monitoring and flush controls
- `/integrations`: exports + adapter execution stubs
- `/future`: future-intelligence console

## Future backend migration path

1. Replace local store read/write with repository adapters.
2. Keep view layer unchanged; stores call repository interfaces.
3. Replay IndexedDB queue to cloud APIs through authenticated sync workers.
4. Preserve local-first behavior with conflict resolution strategy (last-write-wins + server timestamps).
