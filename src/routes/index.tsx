import { createFileRoute, Link } from "@tanstack/react-router";
import { lazy, Suspense, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Wordmark } from "@/components/tiviya/Wordmark";
import { AppIcon } from "@/components/tiviya/AppIcon";
import { Button } from "@/components/ui/button";

const TiViyaApp = lazy(() => import("@/components/tiviya/TiViyaApp"));

const TITLE = "TiViya — Track, rate and discover TV series";
const DESC =
  "TiViya is a free TV series tracker: log what you watch, rate shows and actors out of 10, explore the NYT 100 best shows and get AI recommendations.";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESC },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESC },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "https://tiviya.lovable.app/" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: "https://tiviya.lovable.app/" }],
  }),
  component: IndexPage,
});

function IndexPage() {
  const [state, setState] = useState<"loading" | "in" | "out">("loading");
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setState(data.session ? "in" : "out"));
  }, []);
  if (state === "in")
    return (
      <Suspense fallback={<div className="min-h-screen bg-background" />}>
        <TiViyaApp />
      </Suspense>
    );
  return <Landing />;
}

const FEATURES = [
  { icon: "📺", title: "Track every series", text: "Watching, watched, watchlist — with seasons and the years you watched them." },
  { icon: "⭐", title: "Rate out of 10", text: "Rate shows, and rate actors for each performance. Your favorite actors appear automatically." },
  { icon: "🏆", title: "The best lists", text: "100 Greatest Shows, the NYT 100 Best of the 21st Century, top sitcoms and crime." },
  { icon: "✨", title: "AI recommendations", text: "Ask the AI what to watch next, based on what you love." },
  { icon: "🌍", title: "Made for your country", text: "Local top series and where to stream them, wherever you are." },
  { icon: "💬", title: "Real reviews", text: "Read real reviews and keep your own watch journal." },
];

function Landing() {
  return (
    <main className="min-h-screen bg-background text-foreground">
      <section className="mx-auto max-w-3xl px-6 pt-20 pb-14 text-center">
        <AppIcon className="mx-auto mb-6 h-20 w-20" />
        <h1 className="text-6xl sm:text-7xl"><Wordmark /></h1>
        <p className="mt-6 text-2xl sm:text-3xl font-semibold tracking-tight">
          Your TV life, in one place.
        </p>
        <p className="mt-4 text-muted-foreground max-w-xl mx-auto">
          Track what you watch, rate shows and actors, and discover your next favorite series.
        </p>
        <div className="mt-8 flex flex-col sm:flex-row gap-3 justify-center">
          <Button asChild size="lg" className="h-12 px-8"><Link to="/auth">Join free</Link></Button>
          <Button asChild size="lg" variant="secondary" className="h-12 px-8"><Link to="/auth">Sign in</Link></Button>
        </div>
      </section>
      <section className="mx-auto max-w-4xl px-6 pb-20 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {FEATURES.map((f) => (
          <div key={f.title} className="rounded-2xl border border-border bg-card p-5">
            <div className="text-2xl" aria-hidden="true">{f.icon}</div>
            <h2 className="mt-3 font-semibold">{f.title}</h2>
            <p className="mt-1 text-sm text-muted-foreground">{f.text}</p>
          </div>
        ))}
      </section>
      <footer className="pb-10 text-center text-sm text-muted-foreground">
        <Link to="/auth" className="underline underline-offset-4">Create your free account</Link>
      </footer>
    </main>
  );
}
