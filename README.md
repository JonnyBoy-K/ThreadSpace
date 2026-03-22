# CMPT 353 Project Scaffold

Docker-first monorepo scaffold for a channel-based programming Q&A assignment. This repository sets up the development environment only. It does not implement the actual product features yet.

## What Is Included

- `frontend/`: Next.js, TypeScript, Tailwind CSS starter app
- `backend/`: Express, TypeScript, Prisma, PostgreSQL-ready API scaffold
- `backend/prisma/`: Prisma schema, initial migration, and seed placeholder
- `docs/`: report/setup stub
- `docker-compose.yml`: frontend, backend, and PostgreSQL services
- `.env.example`: root environment template

## What Is Intentionally Not Implemented

- Authentication flows
- Channel/post/reply CRUD
- Voting behavior
- Attachment upload behavior
- Search, moderation, or business logic
- Assignment pages beyond a minimal bootable starter screen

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
|   |-- src
|   |   |-- app
|   |   `-- lib
|   `-- Dockerfile
|-- .env.example
|-- docker-compose.yml
`-- README.md
```

## Prerequisites

- Docker Desktop with Compose support
- Node.js 20+ and npm 10+ if you want to run services outside Docker

## Environment Setup

1. Copy the root env template:

```bash
cp .env.example .env
```

2. Review and update any secrets in `.env`.

The scaffold expects these important variables:

- `DATABASE_URL`
- `POSTGRES_USER`
- `POSTGRES_PASSWORD`
- `POSTGRES_DB`
- `FRONTEND_PORT`
- `BACKEND_PORT`
- `NEXT_PUBLIC_API_BASE_URL`
- `JWT_SECRET`

## Run With Docker Compose

Start the full development stack:

```bash
docker compose up --build
```

Services:

- Frontend: `http://localhost:3000`
- Backend: `http://localhost:3001`
- Backend health check: `http://localhost:3001/health`
- PostgreSQL: `localhost:5432`

The compose setup mounts application code for local development and uses a persistent named volume for PostgreSQL data.

## Prisma Migrations

An initial Prisma migration is included under `backend/prisma/migrations/`.

Useful commands:

```bash
npm run prisma:generate
npm run prisma:migrate
```

From the backend workspace directly:

```bash
cd backend
npm run prisma:generate
npm run prisma:migrate
```

`prisma:migrate` runs `prisma migrate dev` and is intended for local development.

## Seed Support

The repository includes a Prisma seed script that inserts sample users, channels, posts, replies, votes, and attachments for development and assignment setup.

Run it with:

```bash
npm run prisma:seed
```

The seed data in `backend/prisma/seed.ts` is idempotent and uses fixed IDs so it can be re-run during development without creating duplicate rows.

## Local Development Without Docker

Frontend:

```bash
cd frontend
npm install
npm run dev
```

Backend:

```bash
cd backend
npm install
npm run prisma:generate
npm run dev
```

## Scaffold Status

Ready now:

- Next.js frontend bootstrapped for Docker/local dev
- Express backend with a minimal `/health` route
- Prisma schema covering users, channels, posts, replies, votes, and attachments
- Initial migration and seed placeholder
- Dockerfiles and `docker-compose.yml`
- Environment examples and docs stub

Left for implementation:

- feature routes and controllers
- auth/session/JWT flows
- validation, tests, uploads, and application UI
