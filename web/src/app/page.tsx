import { ArrowRight, Compass, Map, PenLine, Play, Sprout } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

import { type DemoFixture, DemoTour } from "@/app/demo/demo-tour";
import { auth } from "@/auth";
import { Stars } from "@/components/cozy/ui";
import fixture from "@/data/demo-fixture.json";
import { ART, CAMPUS_ART } from "@/lib/illustrations";

const FEATURES = [
  {
    title: "Discover Your Story",
    body: "Plant memories, hobbies and quirks in the Idea Garden, then let AI find surprising connections worth writing about.",
    art: ART.flowers,
    icon: Sprout,
    tone: "tone-rose",
    lead: true,
  },
  {
    title: "Write Better Essays",
    body: "A calm editor with autosave, versions, outlines and feedback that asks questions instead of rewriting you.",
    art: ART.books,
    icon: PenLine,
    tone: "tone-butter",
  },
  {
    title: "Explore Colleges",
    body: "Search 5,700+ colleges and research programs, labs and clubs with sources you can check.",
    art: CAMPUS_ART.brick,
    icon: Compass,
    tone: "tone-blue",
  },
  {
    title: "Track Your Journey",
    body: "Deadlines, checklists and progress for every school on one illustrated map.",
    art: CAMPUS_ART.dome,
    icon: Map,
    tone: "tone-sage",
  },
];

const STEPS = [
  ["Tell us about you", "Your grade, the schools on your mind, and what you want help with."],
  ["Find your story", "Brainstorm in the Idea Garden and turn a theme into an outline."],
  ["Write and research", "Draft essays beside sourced research about each college."],
  ["Apply with calm", "Watch deadlines and checklists fill in on your map."],
];

export default async function HomePage() {
  const session = await auth();
  // Signed-in students can still visit the landing page; its calls to action take them back to their dashboard.
  const signedIn = Boolean(session?.user?.email);
  const startHref = signedIn ? "/app" : "/signin";
  const startLabel = signedIn ? "Open my dashboard" : "Get started";

  return (
    <div className="landing">
      <header className="landing-nav">
        <Link className="brand-mark" href="/">
          CollegeAtlas<span className="sparkle">✦</span>
        </Link>
        <nav aria-label="Site">
          <a className="demo-nav-pill" href="#demo">
            <Play size={13} /> See it in action
          </a>
          <a href="#features">Features</a>
          <a href="#how-it-works">How it works</a>
          <Link className="cozy-button" href={startHref}>
            {startLabel}
          </Link>
        </nav>
      </header>

      <section className="landing-hero">
        <div className="landing-hero-sky">
          <Image alt="" fill priority sizes="100vw" src={ART.panorama.src} />
        </div>
        <Stars />
        <div className="landing-hero-copy">
          <h1>Your college journey, mapped out.</h1>
          <p>Discover your story, organize your applications, and find your path to college—all in one cozy place.</p>
          <div className="landing-ctas">
            <div className="demo-cta-wrap">
              <a className="cozy-button large demo-cta" href="#demo">
                <span className="demo-cta-play">
                  <Play fill="currentColor" size={14} />
                </span>
                See it in action
              </a>
              <span className="demo-cta-caption">1-minute demo, no sign-up</span>
            </div>
            <Link className="cozy-button secondary large" href={startHref}>
              {startLabel} <ArrowRight size={18} />
            </Link>
          </div>
          <span className="landing-fineprint">Free · No credit card · Built for students</span>
        </div>
        <div className="landing-desk">
          <Image alt="A cozy desk with books, a mug, a notebook and a laptop showing the CollegeAtlas map" height={ART.desk.height} priority src={ART.desk.src} width={ART.desk.width} />
        </div>
      </section>

      {/* LANDING_DEMO: the sample-student tour, embedded so visitors see the AI before signing in. */}
      <section aria-labelledby="demo-title" className="landing-section landing-demo" id="demo">
        <span className="landing-demo-kicker">Sample student · no sign-up</span>
        <h2 className="landing-section-title" id="demo-title">
          See it in action
        </h2>
        <p className="landing-section-sub">
          Follow a sample student from scattered ideas to essay feedback. These are saved sample results, so nothing you see here is sent to the AI.
        </p>
        <DemoTour fixture={fixture as DemoFixture} signedIn={signedIn} />
        <p className="landing-demo-more">
          <Link href="/demo">Open the full-page tour</Link>
        </p>
      </section>

      <section className="landing-section" id="features">
        <h2 className="landing-section-title">Everything you need, in one place.</h2>
        <div className="landing-features">
          {FEATURES.map((feature) => {
            const Icon = feature.icon;
            return (
              <article className={`landing-feature cozy-card interactive ${feature.lead ? "lead" : ""}`} key={feature.title}>
                <div className={`landing-feature-art ${feature.tone}`}>
                  <Image alt="" height={feature.art.height} src={feature.art.src} width={feature.art.width} />
                </div>
                <h3>
                  <Icon size={18} /> {feature.title}
                </h3>
                <p>{feature.body}</p>
              </article>
            );
          })}
        </div>
      </section>

      <section className="landing-section" id="how-it-works">
        <h2 className="landing-section-title">How it works</h2>
        <ol className="landing-steps">
          {STEPS.map(([title, body], index) => (
            <li className="cozy-card" key={title}>
              <span className="landing-step-number">{index + 1}</span>
              <strong>{title}</strong>
              <p>{body}</p>
            </li>
          ))}
        </ol>
        <div className="landing-final">
          <Image alt="" height={110} src={ART.flowers.src} width={94} />
          <Link className="cozy-button large" href={startHref}>
            {signedIn ? "Back to my dashboard" : "Start your journey"} <ArrowRight size={18} />
          </Link>
        </div>
      </section>

      <footer className="landing-footer">
        <span className="brand-mark">CollegeAtlas</span>
        <span className="muted">Made for students, one small step at a time.</span>
      </footer>
    </div>
  );
}
