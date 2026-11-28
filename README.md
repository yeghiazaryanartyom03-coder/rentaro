# Rentaro

Car rental website built with Next.js, PostgreSQL and Prisma.

## Development

Copy the environment template, configure PostgreSQL, and apply migrations:

```bash
cp .env.example .env
npx prisma migrate deploy
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). In development, car images are stored in `public/cars` when Cloudinary credentials are absent.

## Production

Production requires the following services and variables:

- PostgreSQL runtime: pooled `DATABASE_URL`
- PostgreSQL migrations: direct `DIRECT_URL`
- Cloudinary: `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`
- Resend: `RESEND_API_KEY`, `BOOKING_NOTIFICATION_FROM`, `BOOKING_NOTIFICATION_TO`
- Admin authentication: `ADMIN_LOGIN`, `ADMIN_PASSWORD`, `JWT_SECRET`, `AUTH_COOKIE_NAME`

Before starting a production deployment, run:

```bash
npm run env:check
npx prisma migrate deploy
npm run build
npm start
```

Uploaded images are stored in Cloudinary in production. The application intentionally rejects production uploads when Cloudinary is not configured so files are never written to an ephemeral deployment filesystem.

### Railway

Configure Railway to run `npm run deploy:prepare` before each deployment, `npm start` as the start command, and `/api/health` as the health-check path. Do not deploy until all variables from `.env.example` have been added to the Railway service.

Follow [the production deployment checklist](docs/DEPLOYMENT_CHECKLIST.md) before creating the paid Railway service.

## Checks

GitHub Actions runs the same checks on every push to `main` and on pull requests using Node.js 22.

```bash
npm test
npm run lint
npm run typecheck
npm run build
```
