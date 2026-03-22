import { getApiUrl } from "@/lib/api";

export default function Home() {
  const healthUrl = getApiUrl("/health");

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-5xl flex-col justify-center px-6 py-16">
      <div className="space-y-8 rounded-3xl border border-slate-200 bg-white/85 p-8 shadow-lg shadow-slate-200/60 backdrop-blur sm:p-12">
        <div className="space-y-3">
          <p className="text-sm font-semibold uppercase tracking-[0.24em] text-sky-700">
            CMPT 353 Scaffold
          </p>
          <h1 className="text-4xl font-semibold tracking-tight text-slate-950 sm:text-5xl">
            Docker-first Next.js + Express + Prisma starter
          </h1>
          <p className="max-w-3xl text-base leading-7 text-slate-600 sm:text-lg">
            The repository is prepared for development only. Frontend, backend,
            PostgreSQL, Prisma schema, and seed placeholders are configured so
            feature implementation can start immediately.
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <section className="rounded-2xl border border-slate-200 bg-slate-50 p-5">
            <h2 className="text-lg font-semibold text-slate-900">Frontend</h2>
            <p className="mt-2 text-sm leading-6 text-slate-600">
              Next.js App Router, TypeScript, Tailwind CSS, Docker-ready dev
              server, and env-based API utility.
            </p>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-slate-50 p-5">
            <h2 className="text-lg font-semibold text-slate-900">Backend</h2>
            <p className="mt-2 text-sm leading-6 text-slate-600">
              Express, TypeScript, Prisma, PostgreSQL configuration, and a
              minimal health endpoint.
            </p>
          </section>
        </div>

        <div className="flex flex-col gap-3 text-sm text-slate-600">
          <p>
            Backend health endpoint:
            {" "}
            <code className="rounded bg-slate-900 px-2 py-1 text-slate-50">
              {healthUrl}
            </code>
          </p>
          <p>
            Next step: copy <code>.env.example</code> to <code>.env</code> at
            the repo root, then run <code>docker compose up --build</code>.
          </p>
        </div>
      </div>
    </main>
  );
}
