# Authorization and session metadata retention

## Clerk setup

Set `CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY`, and `DATABASE_URL`. Configure a Clerk webhook at `/api/webhooks/clerk` for `user.created`, `user.updated`, and `user.deleted`, then set its signing secret as `CLERK_WEBHOOK_SIGNING_SECRET`.

Clerk session tokens are verified by `clerkMiddleware()`. The application resolves the verified Clerk user ID to a PostgreSQL user record and reads the user's application role and permissions from PostgreSQL. New users receive the `Student` role. A verified primary email is required; the client cannot set a role. The authenticated-user path also provisions a user if a webhook has not arrived yet.

## Initial setup

Apply migrations and seed roles and permissions:

```sh
pnpm db:migrate
pnpm db:seed:authorization
```

After the intended initial administrator has signed in once, set `BOOTSTRAP_ADMIN_CLERK_USER_ID` in a developer-controlled shell and run the command below. The script refuses to run if an administrator already exists:

```sh
pnpm db:provision-initial-admin
```

The bootstrap operation is a local/server-side script only; there is no endpoint that accepts role changes from clients.

## Default permission matrix

| Role | Permissions |
|---|---|
| Student | `vqa:predict`, `profile:read:own`, `profile:update:own`, `sessions:read:own`, `reports:export:own` |
| Radiologist | Same current application permissions as Student |
| Admin | Student permissions plus `users:manage`, `roles:manage`, `admin:health` |

Role checks and permission checks are separate reusable middleware. New protected routes should use `requireAppUser` followed by `requirePermission(...)` or `requireRoles(...)`.

## Retention

`query_sessions` stores metadata only. The backend deletes rows whose `started_at` is more than 15 days old at startup and hourly while the process is running. A stopped backend cannot run cleanup until it starts again.
