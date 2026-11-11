import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { ExternalLink, Play, X } from "lucide-react";
import { PageHeader, Reveal, Section } from "@/components/club/Bits";
import { Button } from "@/components/ui/button";
import { PROJECTS, type Project } from "@/lib/projects-data";
import { pageMeta } from "@/lib/seo";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/projects")({
  head: () => pageMeta("Team Projects", "Websites made by our Math Blog Club team — watch a preview and open each one."),
  component: Projects,
});

function PreviewVideo({ p }: { p: Project }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || document.documentElement.dataset["mode"] === "study") {
      v.pause();
      return;
    }
    const io = new IntersectionObserver(([e]) => (e?.isIntersecting ? v.play().catch(() => {}) : v.pause()), { threshold: 0.3 });
    io.observe(v);
    return () => io.disconnect();
  }, []);
  if (failed) return <img src={p.poster} alt={`Screenshot of ${p.title}`} className="aspect-[16/10] w-full object-cover object-top" loading="lazy" />;
  return (
    <video
      ref={ref}
      src={p.video}
      poster={p.poster}
      muted
      loop
      playsInline
      preload="metadata"
      onError={() => setFailed(true)}
      aria-label={`Moving preview of ${p.title}`}
      className="aspect-[16/10] w-full bg-muted object-cover object-top"
    />
  );
}

function Projects() {
  const [playing, setPlaying] = useState<Project | null>(null);
  const featured = PROJECTS.find((p) => p.featured)!;
  const rest = PROJECTS.filter((p) => !p.featured);
  return (
    <>
      <PageHeader eyebrow="🚀 Team Projects" emoji="💻" title="Websites made by our team" intro="Real websites built by our club members with AI and lots of planning. Watch the preview, then open one and play!" />
      <Section>
        <Reveal>
          <article className="mx-auto mb-12 grid max-w-6xl overflow-hidden rounded-3xl border bg-card shadow-lift lg:grid-cols-2">
            <PreviewVideo p={featured} />
            <div className="flex flex-col justify-center gap-4 p-6 sm:p-8">
              <span className="w-fit rounded-full bg-fun-pink/15 px-3 py-1 text-sm font-bold text-fun-pink">⭐ Featured project</span>
              <h2 className="font-display text-2xl font-bold sm:text-3xl">{featured.emoji} {featured.title}</h2>
              <p className="text-muted-foreground">{featured.blurb}</p>
              {featured.credit && <p className="font-semibold">👩‍🏫 {featured.credit}</p>}
              <Tags tags={featured.tags} />
              <Button asChild size="lg" className="w-fit">
                <a href={featured.href} target="_blank" rel="noopener noreferrer">Open website <ExternalLink /></a>
              </Button>
            </div>
          </article>
        </Reveal>
        <div className="mx-auto grid max-w-6xl gap-8 sm:grid-cols-2 lg:grid-cols-3">
          {rest.map((p, i) => (
            <Reveal key={p.id} delay={Math.min(i, 5) * 80}>
              <article className="group flex h-full flex-col overflow-hidden rounded-3xl border bg-card shadow-sm transition hover:-translate-y-1 hover:shadow-lift">
                <div className="relative overflow-hidden">
                  <PreviewVideo p={p} />
                  <span className={cn("absolute left-3 top-3 rounded-full px-3 py-1 text-xs font-bold shadow", p.kind === "live" ? "bg-fun-green text-primary-foreground" : "bg-fun-amber text-foreground")}>
                    {p.kind === "live" ? "🌐 Live website" : "✋ Handmade page"}
                  </span>
                </div>
                <div className="flex flex-1 flex-col gap-3 p-5">
                  <h3 className="font-display text-xl font-bold">{p.emoji} {p.title}</h3>
                  <p className="flex-1 text-muted-foreground">{p.blurb}</p>
                  <Tags tags={p.tags} />
                  {p.kind === "live" ? (
                    <Button asChild className="w-fit">
                      <a href={p.href} target="_blank" rel="noopener noreferrer">Open website <ExternalLink /></a>
                    </Button>
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      <Button onClick={() => setPlaying(p)}><Play /> Play it here</Button>
                      <Button asChild variant="outline"><a href={p.href} target="_blank" rel="noopener noreferrer">New tab <ExternalLink /></a></Button>
                    </div>
                  )}
                </div>
              </article>
            </Reveal>
          ))}
        </div>
      </Section>
      {playing && <Player p={playing} onClose={() => setPlaying(null)} />}
    </>
  );
}

function Tags({ tags }: { tags: string[] }) {
  return (
    <ul className="flex flex-wrap gap-2">
      {tags.map((t) => <li key={t} className="rounded-full bg-muted px-3 py-1 text-sm font-semibold">{t}</li>)}
    </ul>
  );
}

function Player({ p, onClose }: { p: Project; onClose: () => void }) {
  const closeRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => { window.removeEventListener("keydown", onKey); prev?.focus(); };
  }, [onClose]);
  return (
    <div role="dialog" aria-modal="true" aria-label={p.title} className="fixed inset-0 z-[80] flex flex-col bg-foreground/80 p-2 sm:p-6">
      <div className="mx-auto flex h-full w-full max-w-6xl flex-col overflow-hidden rounded-3xl bg-card shadow-lift">
        <div className="flex items-center justify-between gap-3 border-b px-4 py-2">
          <p className="font-display text-lg font-bold">{p.emoji} {p.title}</p>
          <Button ref={closeRef} variant="ghost" size="icon" onClick={onClose} aria-label="Close project"><X /></Button>
        </div>
        <iframe src={p.href} title={p.title} sandbox="allow-scripts allow-modals allow-popups" className="h-full w-full flex-1 bg-card" />
      </div>
    </div>
  );
}
