# ThreadSpace

ThreadSpace is a channel-based discussion app for organizing conversations into channels, posts, and threaded replies with optional image attachments.

## Part 1 Status

Implemented:

- Landing page that explains the tool
- Channel list page
- Channel creation flow
- Single channel page with post list
- Post creation flow
- Single post page with nested replies
- Reply-to-post and reply-to-reply flow
- Optional image uploads for posts and replies
- PostgreSQL persistence through Prisma
- Docker Compose startup for app + database
- Prisma schema, migration, and seed data

Authentication is not implemented yet, so create/reply actions are currently hidden behind temporary logged-out checks in the frontend.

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

1. Copy the environment file:

```bash
cp .env.example .env
```

2. Start the full stack:

```bash
docker compose up --build
```

3. Open the app:

- Frontend: `http://localhost:3000`
- Backend API: `http://localhost:3001`

## Docker Compose Behavior

When the backend container starts, it will automatically:

1. install backend dependencies
2. generate the Prisma client
3. apply Prisma migrations
4. run the Prisma seed script
5. start the backend dev server

The seed script is idempotent, so it can be run repeatedly without duplicating the seeded records.

## Seeded Data

The seed includes sample:

- users
- channels
- posts
- replies
- votes
- attachments

This means a fresh Docker Compose startup on a new device will provision the database and load development data automatically.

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
- `JWT_SECRET`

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
