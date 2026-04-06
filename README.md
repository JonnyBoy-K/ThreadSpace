# ThreadSpace

ThreadSpace is a channel-based discussion app for organizing conversations into channels, posts, and threaded replies with optional image attachments.

## Current Features

Implemented:

- Landing page that explains the tool
- Channel list page
- Channel creation flow
- Single channel page with post list
- Post creation flow
- Single post page with nested replies
- Reply-to-post and reply-to-reply flow
- Optional image uploads for posts and replies
- Voting on posts and replies
- Search page with multiple query types and load-more pagination
- Sign up, sign in, and sign out
- Admin-only delete controls for users, channels, posts, and replies
- PostgreSQL persistence through Prisma
- Docker Compose startup for app + database
- Prisma schema, migrations, and seed data

## Tech Stack

- Frontend: Next.js, TypeScript, Tailwind CSS
- Backend: Express, TypeScript
- Database: PostgreSQL
- ORM: Prisma
- Container orchestration: Docker Compose

## Ports

- Frontend: `http://localhost:3000`
- Backend: `http://localhost:3001`
- Backend health endpoint: `http://localhost:3001/health`
- PostgreSQL: `localhost:5432`

## Run Steps

1. Copy the root environment file:

```bash
cp .env.example .env
```

2. Start the full stack with Docker Compose:

```bash
docker compose up --build
```

3. Open the app:

- Frontend: `http://localhost:3000`
- Backend API: `http://localhost:3001`

4. Seed data is applied automatically when the backend container starts.

## Admin Credentials

The seeded admin account is:

- Username: `admin`
- Password: `admin123`

Additional seeded member accounts for testing:

- `alice` / `alice123`
- `bob` / `bob123`
- `cara` / `cara123`
- `dave` / `dave123`

## Docker Compose Behavior

When the backend container starts, it will automatically:

1. install backend dependencies
2. generate the Prisma client
3. apply Prisma migrations
4. run the Prisma seed script
5. start the backend dev server

The seed script is idempotent, so it can be run repeatedly without duplicating the seeded records.

## Migrations and Seed

- Prisma schema: [backend/prisma/schema.prisma]
- Migration files: `backend/prisma/migrations`
- Seed script: [backend/prisma/seed.ts]

Docker Compose applies migrations with `prisma migrate deploy` and then runs `prisma db seed` automatically when the backend service starts.

## Seeded Data

The seed includes sample:

- users
- channels
- posts
- replies
- votes
- attachments

This means a fresh Docker Compose startup on a new device will provision the database and load development data automatically.

## Scripts

Root workspace scripts:

- `npm run dev:frontend`
- `npm run dev:backend`
- `npm run build`
- `npm run lint`
- `npm run prisma:generate`
- `npm run prisma:migrate`
- `npm run prisma:seed`

Frontend scripts:

- `npm --workspace frontend run dev`
- `npm --workspace frontend run build`
- `npm --workspace frontend run start`
- `npm --workspace frontend run lint`

Backend scripts:

- `npm --workspace backend run dev`
- `npm --workspace backend run build`
- `npm --workspace backend run start`
- `npm --workspace backend run prisma:generate`
- `npm --workspace backend run prisma:migrate`
- `npm --workspace backend run prisma:seed`

## Authentication Note

Authentication in this project is implemented for demo/course-project use rather than production deployment.

- credentials are verified by the backend
- passwords are hashed with Argon2 before storage
- signed-in user state is then persisted in the frontend using local storage
- the app does not currently use a production-grade server-side session or token-based auth flow

Because of that, this repository should be treated as a demo implementation rather than a production-ready authentication system.

## Project Structure

```text
.
|-- backend
|   |-- prisma
|   |   |-- migrations
|   |   |-- schema.prisma
|   |   `-- seed.ts
|   |-- src
|   |   |-- config
|   |   |-- controllers
|   |   |-- lib
|   |   |-- middleware
|   |   `-- routes
|   `-- Dockerfile
|-- docs
|-- frontend
|   |-- components
|   |-- public
|   `-- src
|-- .env.example
|-- docker-compose.yml
`-- README.md
```

## Environment Variables

The root `.env` should define:

- `POSTGRES_USER`
- `POSTGRES_PASSWORD`
- `POSTGRES_DB`
- `DATABASE_URL`
- `FRONTEND_PORT`
- `BACKEND_PORT`
- `NEXT_PUBLIC_API_BASE_URL`

Additional example env files are included for local service-only runs:

- `frontend/.env.example`
- `backend/.env.example`

## Notes

- The database uses a persistent Docker volume.
- If you want a fully clean seeded reset, remove containers and volumes, then run `docker compose up --build` again.

## Part 4 Search

ThreadSpace includes a dedicated search page at `/search` and a backend search API at `/api/search`.

### Supported Query Types

- `substring`: searches matching text across posts and replies
- `author`: searches for content by a matching username or display name
- `most-posts`: returns users with the highest post counts
- `least-posts`: returns users with the lowest post counts, limited to users with at least one post
- `ranked-content`: returns the highest- or lowest-ranked posts and replies by vote score

### Searched Fields

- `substring`
  - `Post.title`
  - `Post.body`
  - `Reply.body`
- `author`
  - `User.username`
  - `User.displayName`
- `most-posts` / `least-posts`
  - `Post.authorId` grouped by `User`
- `ranked-content`
  - aggregated `Vote.value` on posts and replies

### Ranking Formula

- `substring`
  - title match = 3 points
  - post body or reply body match = 1 point
  - ties are broken by newest content first
- `author`
  - newest content first
- `most-posts`
  - highest post count first
- `least-posts`
  - lowest post count first
- `ranked-content`
  - ordered by net vote score
  - ties are broken by higher vote count, then newest content first
  - only content with at least one vote is included

### Search Result Context

Search results include context snippets and route users back to the underlying content:

- post results link to the post thread
- reply results link to the parent post thread
- user post-count results link to that user's latest post

### Search Indexes

Search-specific indexes are added in `backend/prisma/migrations/0002_search_indexes/migration.sql`:

- trigram GIN indexes for:
  - `User.displayName`
  - `User.username`
  - `Post.title`
  - `Post.body`
  - `Reply.body`
- a composite vote index on:
  - `Vote(targetType, targetId, value)`

These improve substring matching and vote-based ranking queries in PostgreSQL.
