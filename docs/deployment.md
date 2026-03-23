# Deployment Guide (Phase 15)

## Vercel (Frontend)

1. Import `web/` as a Vercel project.
2. Set environment variable:
   - `OPENAI_API_KEY` (optional but enables full AI coach quality)
3. Build command: `npm run build`
4. Output: Next.js default
5. Deploy.

## Firebase Hosting (Optional edge hosting path)

This repo includes optional Firebase scaffolding for teams that want Firebase Hosting + Functions.

1. Install Firebase CLI.
2. Authenticate with `firebase login`.
3. Set project with `firebase use <project-id>`.
4. Deploy hosting/functions as needed.

## Runtime security hardening in app

- Security headers configured in `web/next.config.ts`
- `poweredByHeader` disabled
- CSP baseline enabled

## Production checklist

- Enable HTTPS-only domains
- Rotate API keys regularly
- Set strong CSP nonce policy when moving to fully managed backend
- Add error monitoring (Sentry/Datadog) and analytics instrumentation
