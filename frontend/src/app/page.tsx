import Link from "next/link";

export default function Home() {
  return (
    <main className="mx-auto flex box-border min-h-[calc(100vh-5rem)] w-full max-w-6xl flex-col px-6 py-10">
      <div className="space-y-8 rounded-3xl border border-slate-200 bg-white/85 p-8 shadow-lg shadow-slate-200/60 backdrop-blur sm:p-12">
        <div className="space-y-3">
          <p className="text-sm font-semibold uppercase tracking-[0.24em] text-violet-700">
            ThreadSpace
          </p>
          <h1 className="text-4xl font-semibold tracking-tight text-slate-950 sm:text-5xl">
            A discussion platform built for organized conversations, threaded replies, and shared images.
          </h1>
          <p className="max-w-3xl text-base leading-7 text-slate-600 sm:text-lg">
            ThreadSpace is designed to help users group conversations into channels,
            start discussion posts, respond directly to ideas, and keep context clear
            with threaded replies. It aims to make class, team, or community discussions
            easier to follow than a single long comment feed.
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <section className="rounded-2xl border border-slate-300 bg-slate-50 p-5">
            <h2 className="text-lg font-semibold text-slate-900">What You Can Do</h2>
            <p className="mt-2 text-sm leading-6 text-slate-600">
              Browse channels, create your own discussion spaces, publish posts,
              reply to both posts and other replies, and share images when
              visuals help explain an idea better than text alone.
            </p>
          </section>

          <section className="rounded-2xl border border-slate-300 bg-slate-50 p-5">
            <h2 className="text-lg font-semibold text-slate-900">Why It Helps</h2>
            <p className="mt-2 text-sm leading-6 text-slate-600">
              Instead of flattening every response into one stream, ThreadSpace
              keeps conversations structured. That makes it easier for users to
              revisit ideas, follow side discussions, and understand how a
              conversation developed over time.
            </p>
          </section>
        </div>

        <div className="grid gap-4 md:grid-cols-[1.35fr_0.9fr]">
          <Link
            href="/channels"
            className="rounded-2xl border border-slate-300 bg-white/70 p-5 transition-colors hover:bg-slate-100"
          >
            <h2 className="text-lg font-semibold text-slate-900">Get Started</h2>
            <p className="mt-2 text-sm leading-6 text-slate-600">
              Begin by exploring existing channels to see what conversations are
              already happening. When you are ready, log in or create an account to create a channel, start a post,
              and build out the discussion with replies and supporting images.
            </p>
          </Link>

          <section className="rounded-2xl border border-slate-300 bg-slate-50 p-5">
            <h2 className="text-lg font-semibold text-slate-900">Why People Use It</h2>
            <p className="mt-2 text-sm leading-6 text-slate-600">
              ThreadSpace gives conversations a home. Channels separate topics,
              replies preserve context, and images make it easier to clarify
              questions, examples, and ideas without losing the flow of discussion.
            </p>
          </section>
        </div>
      </div>
    </main>
  );
}
