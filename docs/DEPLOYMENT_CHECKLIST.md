# Production deployment checklist

## Ready before payment

- Neon PostgreSQL is populated and all Prisma migrations are applied.
- Existing car images are stored in Cloudinary.
- The production build, health check and GitHub Actions workflow are configured.
- `npm run deploy:prepare` validates production variables and applies database migrations before the app starts.
- `/api/health` verifies that both Next.js and PostgreSQL are ready.
- Admin login rate limiting and baseline security headers are enabled.

## Complete locally before creating a paid service

1. Update the following private values in `.env`:
   - `BOOKING_NOTIFICATION_TO` — the email that receives booking requests.
   - `ADMIN_PASSWORD` — at least 12 characters and not reused elsewhere.
   - `JWT_SECRET` — at least 32 random characters.
2. Change `sslmode=require` to `sslmode=verify-full` in both Neon URLs when convenient.
3. Run `npm run env:check`. It must finish successfully.
4. In Resend, verify the sender used by `BOOKING_NOTIFICATION_FROM`. Do not test real booking emails until `BOOKING_NOTIFICATION_TO` is correct.

Generate a JWT secret locally without sharing it:

```bash
openssl rand -base64 48
```

Paste the result only into `.env` and, later, the Railway Variables page.

## Railway setup after payment is approved

1. Create one Railway service from the existing GitHub repository. Do not add Railway PostgreSQL or a volume; Neon and Cloudinary already provide persistent storage.
2. Use a European region close to the Neon Frankfurt database.
3. Add the production variables from `.env.example` in Railway's Variables editor. Do not add `LOCAL_DATABASE_URL`.
4. Keep a single replica and start with 512 MB RAM. Increase resources only after observing real usage.
5. Configure the service commands:
   - Build: `npm run build`
   - Pre-deploy: `npm run deploy:prepare`
   - Start: `npm start`
   - Health-check path: `/api/health`
   - Health-check timeout: 300 seconds
   - Restart policy: on failure, maximum 3 retries
6. In Workspace Usage, set a compute email alert and hard limit before enabling public traffic. Reaching the hard limit takes workloads offline, so leave enough room for normal operation.
7. Deploy.

Railway's old `railway.json` Config as Code format is unavailable to new services. After the Railway project exists, its current Infrastructure as Code file can be generated with `railway config init` and committed separately if desired.

## Verify immediately after deployment

- `/api/health` returns HTTP 200 with `{ "status": "ok" }`.
- Russian and English home/catalog/about pages open.
- All car images load from Cloudinary.
- Admin login works, including logout and session expiration.
- Create one short test booking and confirm it appears in the admin panel and reaches the configured email.
- Edit a test car image, then delete it, confirming Cloudinary cleanup works.
- Review Railway memory, CPU and outbound traffic after the smoke test.

## Deferred until a domain is selected

- Attach the custom domain and configure DNS/Cloudflare.
- Add the final canonical URL, sitemap, robots metadata and social preview URLs.
- Verify the Resend sending domain with its DNS records.
- Run Lighthouse against the public HTTPS address.
