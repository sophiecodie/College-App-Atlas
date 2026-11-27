"use client";

import { ArrowLeft, ArrowRight, BookOpen, Check, ExternalLink, FlaskConical, MousePointerClick, PenLine, Play, RotateCcw, Sparkles, Sprout, Telescope } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { type PointerEvent as ReactPointerEvent, useEffect, useMemo, useRef, useState } from "react";

import { IDEA_CATEGORIES, type ThemePayload } from "@/lib/studio/ideas-shared";

type Idea = { id: string; category: string; title: string; detail: string; x: number; y: number };
type Exploration = { themeIndex: number; note: string; deeperQuestions: string[]; alternativeAngles: string[]; detailsToGather: string[] };
type Feedback = {
  overview: string;
  strengths: Array<{ observation: string; quote: string }>;
  questions: string[];
  specificityGaps: Array<{ quote: string; suggestion: string }>;
  structureNotes: string[];
  promptFit: string;
};
type Finding = {
  title: string;
  summary: string;
  relevance: string;
  evidence: string | null;
  source: { url: string; title: string; isOfficial: boolean } | null;
};

export type DemoFixture = {
  generatedAt: string;
  model: string;
  student: { name: string };
  ideas: Idea[];
  themes: ThemePayload[];
  exploration: Exploration | null;
  draft: { prompt: string; text: string };
  feedback: Feedback;
  research: { college: string; interests: string[]; section: string; findings: Finding[] };
};

const CATEGORY = Object.fromEntries(IDEA_CATEGORIES.map((category) => [category.id, category]));
const RATING_LABEL: Record<string, string> = { strong: "Strong", promising: "Promising", needs_more_detail: "Needs detail" };

const STEPS = [
  { id: "plant", label: "Plant ideas", icon: Sprout },
  { id: "discover", label: "Discover connections", icon: Sparkles },
  { id: "outline", label: "Shape an outline", icon: BookOpen },
  { id: "feedback", label: "Get feedback", icon: PenLine },
  { id: "research", label: "Research a college", icon: Telescope },
] as const;

export function DemoTour({ fixture, signedIn }: { fixture: DemoFixture; signedIn: boolean }) {
  const [step, setStep] = useState(0);
  const [themeIndex, setThemeIndex] = useState(0);
  const [positions, setPositions] = useState(() => Object.fromEntries(fixture.ideas.map((idea) => [idea.id, { x: idea.x, y: idea.y }])));

  // Narrow screens: the desktop layout overlaps, so arrange cards in two columns instead.
  useEffect(() => {
    if (!window.matchMedia("(max-width: 640px)").matches) return;
    const rows = Math.ceil(fixture.ideas.length / 2);
    setPositions(
      Object.fromEntries(
        fixture.ideas.map((idea, index) => {
          const lastAlone = index === fixture.ideas.length - 1 && fixture.ideas.length % 2 === 1;
          return [idea.id, { x: lastAlone ? 50 : index % 2 === 0 ? 27 : 73, y: 11 + Math.floor(index / 2) * (78 / Math.max(1, rows - 1)) }];
        }),
      ),
    );
  }, [fixture.ideas]);
  const generated = new Date(fixture.generatedAt).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
  const startHref = signedIn ? "/essays?section=garden" : "/signin";

  const tourRef = useRef<HTMLDivElement>(null);
  // Two views: the recorded video reel (default) and the click-through tour.
  const [view, setView] = useState<"reel" | "explore">("reel");
  // ?record=1 shows only the click-through tour, for filming the demo reel (scripts/demo-reel/record.mjs).
  const [recording, setRecording] = useState(false);
  useEffect(() => {
    if (!new URLSearchParams(window.location.search).has("record")) return;
    setRecording(true);
    setView("explore");
  }, []);

  /** Tabs switch in place. Back/Next (at the bottom) only scroll if the tour's top is off screen, and only to the tour, never the page top. */
  function go(next: number, { fromTabs = false } = {}) {
    setStep(Math.max(0, Math.min(STEPS.length - 1, next)));
    if (fromTabs) return;
    const top = tourRef.current?.getBoundingClientRect().top ?? 0;
    if (top < 0) tourRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  return (
    <div className="demo" ref={tourRef} style={{ scrollMarginTop: 16 }}>
      {!recording ? (
        <div className="demo-view-bar">
          <div aria-label="How do you want to see it?" className="demo-views" role="tablist">
            <button aria-selected={view === "reel"} className={`demo-view ${view === "reel" ? "active" : ""}`} onClick={() => setView("reel")} role="tab" type="button">
              <Play size={15} /> Demo reel
            </button>
            <button
              aria-selected={view === "explore"}
              className={`demo-view ${view === "explore" ? "active" : ""}`}
              onClick={() => setView("explore")}
              role="tab"
              type="button"
            >
              <MousePointerClick size={15} /> Click through it
            </button>
          </div>
          {signedIn ? (
            <Link className="cozy-button demo-try" href={startHref}>
              <Sparkles size={15} /> Try it yourself
            </Link>
          ) : (
            <form action="/api/guest" method="post">
              <button className="cozy-button demo-try" type="submit">
                <Sparkles size={15} /> Try it yourself, free
              </button>
            </form>
          )}
        </div>
      ) : null}
      {view === "reel" ? (
        <div className="demo-video" role="tabpanel">
          <video controls playsInline poster="/demo/demo-reel-poster.jpg" preload="none" src="/demo/demo-reel.mp4">
            Your browser can&apos;t play this video. Try &quot;Click through it&quot; instead.
          </video>
          <p className="muted">
            A one-minute tour of {fixture.student.name}&apos;s ideas becoming an essay. Rather go at your own pace?{" "}
            <button className="subtle-link" onClick={() => setView("explore")} type="button">
              Click through it
            </button>
          </p>
        </div>
      ) : (
        <>
        <nav aria-label="Demo steps" className="demo-steps">
          {STEPS.map((item, index) => {
            const Icon = item.icon;
            return (
              <button
                aria-current={step === index ? "step" : undefined}
                className={`demo-step ${step === index ? "active" : ""} ${index < step ? "done" : ""}`}
                key={item.id}
                onClick={() => go(index, { fromTabs: true })}
                type="button"
              >
                <span className="demo-step-dot">{index < step ? <Check size={13} /> : <Icon size={14} />}</span>
                <span className="demo-step-label">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <AnimatePresence initial={false} mode="wait">
          <motion.section
            animate={{ opacity: 1, y: 0 }}
            className="demo-chapter"
            exit={{ opacity: 0, y: -8 }}
            initial={{ opacity: 0, y: 8 }}
            key={step}
            transition={{ duration: 0.25 }}
          >
            {step === 0 ? <PlantStep fixture={fixture} positions={positions} setPositions={setPositions} /> : null}
            {step === 1 ? (
              <DiscoverStep fixture={fixture} positions={positions} setPositions={setPositions} setThemeIndex={setThemeIndex} themeIndex={themeIndex} />
            ) : null}
            {step === 2 ? <OutlineStep fixture={fixture} setThemeIndex={setThemeIndex} themeIndex={themeIndex} /> : null}
            {step === 3 ? <FeedbackStep fixture={fixture} /> : null}
            {step === 4 ? <ResearchStep fixture={fixture} /> : null}
          </motion.section>
        </AnimatePresence>

        <div className="demo-nav">
          <button className="cozy-button secondary" disabled={step === 0} onClick={() => go(step - 1)} type="button">
            <ArrowLeft size={16} /> Back
          </button>
          <span className="muted demo-nav-count">
            Step {step + 1} of {STEPS.length}
          </span>
          {step < STEPS.length - 1 ? (
            <button className="cozy-button" onClick={() => go(step + 1)} type="button">
              Next: {STEPS[step + 1]!.label} <ArrowRight size={16} />
            </button>
          ) : (
            <Link className="cozy-button" href={startHref}>
              Try it with your own ideas <ArrowRight size={16} />
            </Link>
          )}
        </div>

        <p className="demo-honesty muted">
          These are real results CollegeAtlas&apos;s AI produced for {fixture.student.name}, a sample student, on {generated}. With your own ideas, results are
          generated fresh.
        </p>
        </>
      )}
    </div>
  );
}

// ----------------------------------------------------------------------------- Shared canvas

type Positions = Record<string, { x: number; y: number }>;

function IdeaCanvas({
  ideas,
  positions,
  setPositions,
  visibleCount,
  highlight,
  lines,
  pulsing,
}: {
  ideas: Idea[];
  positions: Positions;
  setPositions: (update: (current: Positions) => Positions) => void;
  visibleCount: number;
  highlight: Set<string> | null;
  lines: Array<[string, string]>;
  pulsing?: boolean;
}) {
  const stageRef = useRef<HTMLDivElement>(null);
  const drag = useRef<{ id: string; pointerId: number } | null>(null);

  function onPointerDown(event: ReactPointerEvent, id: string) {
    drag.current = { id, pointerId: event.pointerId };
    (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
  }

  function onPointerMove(event: ReactPointerEvent) {
    if (!drag.current || !stageRef.current) return;
    const rect = stageRef.current.getBoundingClientRect();
    const x = Math.max(9, Math.min(91, ((event.clientX - rect.left) / rect.width) * 100));
    const y = Math.max(9, Math.min(91, ((event.clientY - rect.top) / rect.height) * 100));
    const id = drag.current.id;
    setPositions((current) => ({ ...current, [id]: { x, y } }));
  }

  return (
    <div className="demo-canvas" onPointerMove={onPointerMove} onPointerUp={() => (drag.current = null)} ref={stageRef}>
      <svg aria-hidden="true" className="demo-lines" preserveAspectRatio="none" viewBox="0 0 100 100">
        {lines.map(([from, to], index) => {
          const a = positions[from];
          const b = positions[to];
          if (!a || !b) return null;
          return (
            <motion.line
              animate={{ pathLength: 1, opacity: 1 }}
              initial={{ pathLength: 0, opacity: 0 }}
              key={`${from}-${to}`}
              stroke="var(--accent)"
              strokeDasharray="1 0"
              strokeLinecap="round"
              strokeWidth="2.5"
              transition={{ duration: 0.6, delay: index * 0.25 }}
              vectorEffect="non-scaling-stroke"
              x1={a.x}
              x2={b.x}
              y1={a.y}
              y2={b.y}
            />
          );
        })}
      </svg>
      {ideas.slice(0, visibleCount).map((idea) => {
        const position = positions[idea.id]!;
        const category = CATEGORY[idea.category];
        const dim = highlight && !highlight.has(idea.id);
        return (
          <div className="demo-node-anchor" key={idea.id} style={{ left: `${position.x}%`, top: `${position.y}%` }}>
            <motion.div
              animate={{ opacity: dim ? 0.35 : 1, scale: highlight?.has(idea.id) ? 1.04 : 1 }}
              className={`demo-node ${pulsing ? "pulsing" : ""} ${highlight?.has(idea.id) ? "lit" : ""}`}
              initial={{ opacity: 0, scale: 0.6 }}
              onPointerDown={(event) => onPointerDown(event, idea.id)}
              style={{ background: category?.tint ?? "#fff" }}
              transition={{ type: "spring", stiffness: 300, damping: 22 }}
            >
              <span className="demo-node-category">{category?.label ?? idea.category}</span>
              <strong>{idea.title}</strong>
              <span className="demo-node-detail">{idea.detail}</span>
            </motion.div>
          </div>
        );
      })}
    </div>
  );
}

function StepIntro({ kicker, title, children }: { kicker: string; title: string; children: React.ReactNode }) {
  return (
    <header className="demo-intro">
      <span className="eyebrow">{kicker}</span>
      <h2>{title}</h2>
      <div className="demo-intro-copy">{children}</div>
    </header>
  );
}

// ----------------------------------------------------------------------------- 1. Plant

function PlantStep({ fixture, positions, setPositions }: { fixture: DemoFixture; positions: Positions; setPositions: (update: (current: Positions) => Positions) => void }) {
  const [planted, setPlanted] = useState(0);
  const [typed, setTyped] = useState("");
  const [run, setRun] = useState(0);

  useEffect(() => {
    setPlanted(0);
    setTyped("");
    let cancelled = false;
    const timers: number[] = [];
    let at = 300;
    fixture.ideas.forEach((idea, index) => {
      for (let char = 1; char <= idea.title.length; char += 1) {
        timers.push(window.setTimeout(() => !cancelled && setTyped(idea.title.slice(0, char)), at));
        at += 22;
      }
      at += 250;
      timers.push(window.setTimeout(() => {
        if (cancelled) return;
        setPlanted(index + 1);
        setTyped("");
      }, at));
      at += 200;
    });
    return () => {
      cancelled = true;
      timers.forEach((timer) => window.clearTimeout(timer));
    };
  }, [fixture.ideas, run]);

  const current = fixture.ideas[Math.min(planted, fixture.ideas.length - 1)]!;
  const done = planted >= fixture.ideas.length;

  return (
    <div className="demo-split">
      <StepIntro kicker="Idea Garden" title="Plant small, true details">
        <p>
          Meet {fixture.student.name}. Instead of starting with an essay, {fixture.student.name} plants quick idea cards: a hobby, a family ritual, an
          object, a contradiction. They don&apos;t need to connect yet.
        </p>
        <p className="muted">Concrete details (“11 bikes”, “three minutes fast”) give the AI something real to work with. Try dragging a card.</p>
        <button className="subtle-link" onClick={() => setRun((value) => value + 1)} type="button">
          <RotateCcw size={13} /> Replay
        </button>
      </StepIntro>
      <div className="demo-stage">
        <div aria-hidden="true" className="demo-toolbar">
          <span className="demo-toolbar-field small">{done ? "Choose a type" : CATEGORY[current.category]?.label}</span>
          <span className="demo-toolbar-field grow">
            {done ? <span className="muted">Short name for an idea…</span> : typed}
            {!done ? <span className="demo-caret" /> : null}
          </span>
          <span className="demo-toolbar-button">Plant idea</span>
        </div>
        <IdeaCanvas highlight={null} ideas={fixture.ideas} lines={[]} positions={positions} setPositions={setPositions} visibleCount={planted} />
        <p className="demo-caption muted">
          {done ? `${fixture.ideas.length} ideas planted. Next, let the AI look for connections.` : `Planting idea ${planted + 1} of ${fixture.ideas.length}…`}
        </p>
      </div>
    </div>
  );
}

// ----------------------------------------------------------------------------- 2. Discover

function themeLines(theme: ThemePayload): Array<[string, string]> {
  const ids = theme.connectedCardIds;
  return ids.slice(1).map((id, index) => [ids[index]!, id]);
}

function DiscoverStep({
  fixture,
  positions,
  setPositions,
  themeIndex,
  setThemeIndex,
}: {
  fixture: DemoFixture;
  positions: Positions;
  setPositions: (update: (current: Positions) => Positions) => void;
  themeIndex: number;
  setThemeIndex: (index: number) => void;
}) {
  const [state, setState] = useState<"idle" | "thinking" | "done">("idle");
  const [exploreOpen, setExploreOpen] = useState(false);
  const theme = fixture.themes[themeIndex]!;

  function discover() {
    setState("thinking");
    setExploreOpen(false);
    window.setTimeout(() => setState("done"), 1800);
  }

  return (
    <div className="demo-split">
      <StepIntro kicker="Discover Connections" title="Find the story hiding between ideas">
        <p>
          With one click, the AI reads only these cards and looks for surprising links between ideas that seem unrelated. It never invents memories:
          every theme has to cite at least two of {fixture.student.name}&apos;s own cards.
        </p>
        <p className="muted">Each theme comes with an explanation, a possible structure, opening scenes and questions that push for specifics.</p>
        {state !== "done" ? (
          <button className="cozy-button" disabled={state === "thinking"} onClick={discover} type="button">
            {state === "thinking" ? `Reading ${fixture.ideas.length} ideas…` : "Discover Connections ✨"}
          </button>
        ) : (
          <button className="subtle-link" onClick={() => setState("idle")} type="button">
            <RotateCcw size={13} /> Run it again
          </button>
        )}
      </StepIntro>

      <div className="demo-stage">
        <IdeaCanvas
          highlight={state === "done" ? new Set(theme.connectedCardIds) : null}
          ideas={fixture.ideas}
          lines={state === "done" ? themeLines(theme) : []}
          positions={positions}
          pulsing={state === "thinking"}
          setPositions={setPositions}
          visibleCount={fixture.ideas.length}
        />
        <AnimatePresence>
          {state === "done" ? (
            <motion.div animate={{ opacity: 1, y: 0 }} className="demo-themes" initial={{ opacity: 0, y: 12 }}>
              <div className="demo-theme-tabs" role="tablist">
                {fixture.themes.map((item, index) => (
                  <button
                    aria-selected={themeIndex === index}
                    className={`demo-theme-tab ${themeIndex === index ? "active" : ""}`}
                    key={item.title}
                    onClick={() => {
                      setThemeIndex(index);
                      setExploreOpen(false);
                    }}
                    role="tab"
                    type="button"
                  >
                    {item.title}
                  </button>
                ))}
              </div>
              <motion.article animate={{ opacity: 1 }} className="demo-theme-card" initial={{ opacity: 0 }} key={themeIndex}>
                <div className="demo-ratings">
                  {(Object.entries(theme.ratings) as Array<[string, string]>).map(([key, value]) => (
                    <span className={`rating-chip ${value}`} key={key}>
                      {key === "narrativePotential" ? "Narrative" : key[0]!.toUpperCase() + key.slice(1)}: {RATING_LABEL[value] ?? value}
                    </span>
                  ))}
                </div>
                <p>
                  <strong>The connection. </strong>
                  {theme.connection}
                </p>
                <p className="muted">
                  <strong>Why it could matter. </strong>
                  {theme.whyMeaningful}
                </p>
                <div className="demo-question">
                  <span className="eyebrow">A question to answer</span>
                  <p>{theme.reflectiveQuestions[0]}</p>
                </div>
                {fixture.exploration && fixture.exploration.themeIndex === themeIndex ? (
                  <div className="demo-explore">
                    <button aria-expanded={exploreOpen} className="cozy-button secondary small" onClick={() => setExploreOpen((value) => !value)} type="button">
                      {exploreOpen ? "Hide" : "Explore further"}
                    </button>
                    {exploreOpen ? (
                      <motion.div animate={{ opacity: 1, height: "auto" }} className="demo-explore-body" initial={{ opacity: 0, height: 0 }}>
                        <p className="muted">
                          {fixture.student.name} added: “{fixture.exploration.note}”
                        </p>
                        <ul>
                          {fixture.exploration.deeperQuestions.slice(0, 3).map((question) => (
                            <li key={question}>{question}</li>
                          ))}
                        </ul>
                      </motion.div>
                    ) : null}
                  </div>
                ) : null}
              </motion.article>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </div>
    </div>
  );
}

// ----------------------------------------------------------------------------- 3. Outline

function OutlineStep({ fixture, themeIndex, setThemeIndex }: { fixture: DemoFixture; themeIndex: number; setThemeIndex: (index: number) => void }) {
  const theme = fixture.themes[themeIndex]!;
  const beats = [{ heading: "Opening scene", notes: theme.openingScenes[0] ?? "" }, ...theme.structure.map((heading) => ({ heading, notes: "" }))];
  const titleFor = (id: string) => fixture.ideas.find((idea) => idea.id === id)?.title ?? id;

  return (
    <div className="demo-split">
      <StepIntro kicker="Personal Statement" title="Turn a theme into an outline">
        <p>
          Pressing <strong>Create outline</strong> on a theme saves it as an editable outline next to the Personal Statement editor: an opening scene,
          then one beat per step of the story.
        </p>
        <p className="muted">Every beat is a prompt for {fixture.student.name} to fill in. The AI suggests the shape; the writing stays theirs.</p>
        <label className="field-label" htmlFor="demo-theme-pick">
          Theme
        </label>
        <select className="field" id="demo-theme-pick" onChange={(event) => setThemeIndex(Number(event.target.value))} value={themeIndex}>
          {fixture.themes.map((item, index) => (
            <option key={item.title} value={index}>
              {item.title}
            </option>
          ))}
        </select>
      </StepIntro>
      <div className="demo-stage">
        <div className="demo-outline panel">
          <span className="eyebrow">Outline</span>
          <h3>{theme.title}</h3>
          <p className="muted demo-outline-from">Built from: {theme.connectedCardIds.map(titleFor).join(" · ")}</p>
          <ol>
            {beats.map((beat, index) => (
              <motion.li animate={{ opacity: 1, x: 0 }} initial={{ opacity: 0, x: -10 }} key={`${themeIndex}-${index}`} transition={{ delay: index * 0.08 }}>
                <strong>{beat.heading}</strong>
                {beat.notes ? <span className="muted">{beat.notes}</span> : <span className="demo-beat-blank">Your notes for this beat…</span>}
              </motion.li>
            ))}
          </ol>
          {theme.missingDetails.length > 0 ? (
            <p className="demo-outline-missing">
              <strong>Details to gather first: </strong>
              {theme.missingDetails.join("; ")}
            </p>
          ) : null}
        </div>
      </div>
    </div>
  );
}

// ----------------------------------------------------------------------------- 4. Feedback

type Mark = { start: number; end: number; kind: "strength" | "gap"; index: number };

function findMarks(text: string, feedback: Feedback): Mark[] {
  const marks: Mark[] = [];
  const add = (quote: string, kind: Mark["kind"], index: number) => {
    const start = quote ? text.indexOf(quote.replace(/[‘’]/g, "'")) : -1;
    if (start >= 0 && !marks.some((mark) => start < mark.end && start + quote.length > mark.start)) {
      marks.push({ start, end: start + quote.length, kind, index });
    }
  };
  feedback.strengths.forEach((item, index) => add(item.quote, "strength", index));
  feedback.specificityGaps.forEach((item, index) => add(item.quote, "gap", index));
  return marks.sort((a, b) => a.start - b.start);
}

function FeedbackStep({ fixture }: { fixture: DemoFixture }) {
  const { draft, feedback } = fixture;
  const marks = useMemo(() => findMarks(draft.text, feedback), [draft.text, feedback]);
  const [active, setActive] = useState<string | null>(null);

  const pieces: React.ReactNode[] = [];
  let cursor = 0;
  for (const mark of marks) {
    if (mark.start > cursor) pieces.push(draft.text.slice(cursor, mark.start));
    const key = `${mark.kind}-${mark.index}`;
    pieces.push(
      <mark className={`demo-mark ${mark.kind} ${active === key ? "active" : ""}`} key={key} onMouseEnter={() => setActive(key)} onMouseLeave={() => setActive(null)}>
        {draft.text.slice(mark.start, mark.end)}
      </mark>,
    );
    cursor = mark.end;
  }
  pieces.push(draft.text.slice(cursor));

  return (
    <div className="demo-split wide-stage">
      <StepIntro kicker="AI feedback" title="Feedback that asks, never rewrites">
        <p>
          When {fixture.student.name} asks for feedback, the AI points to exact sentences: what&apos;s working, and where a concrete detail would help.
          It asks questions instead of writing new sentences.
        </p>
        <p className="muted">
          <span className="demo-key strength" /> working well · <span className="demo-key gap" /> could use a specific detail. Hover to match notes
          to the draft.
        </p>
      </StepIntro>
      <div className="demo-stage demo-feedback">
        <div className="demo-draft panel">
          <span className="eyebrow">Draft · {draft.prompt}</span>
          <div className="demo-draft-text">{pieces}</div>
        </div>
        <div className="demo-notes panel">
          <p>{feedback.overview}</p>
          <strong className="demo-notes-head">What&apos;s working</strong>
          <ul>
            {feedback.strengths.map((item, index) => (
              <li className={active === `strength-${index}` ? "active" : ""} key={item.quote} onMouseEnter={() => setActive(`strength-${index}`)} onMouseLeave={() => setActive(null)}>
                <q>{item.quote}</q> {item.observation}
              </li>
            ))}
          </ul>
          <strong className="demo-notes-head">Where a detail would help</strong>
          <ul>
            {feedback.specificityGaps.map((item, index) => (
              <li className={active === `gap-${index}` ? "active" : ""} key={item.quote} onMouseEnter={() => setActive(`gap-${index}`)} onMouseLeave={() => setActive(null)}>
                <q>{item.quote}</q> {item.suggestion}
              </li>
            ))}
          </ul>
          <strong className="demo-notes-head">Questions to think about</strong>
          <ul>
            {feedback.questions.slice(0, 4).map((question) => (
              <li key={question}>{question}</li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}

// ----------------------------------------------------------------------------- 5. Research

function ResearchStep({ fixture }: { fixture: DemoFixture }) {
  const { research } = fixture;
  const [state, setState] = useState<"idle" | "searching" | "done">("idle");
  const [open, setOpen] = useState<number | null>(null);
  const domains = [...new Set(research.findings.map((finding) => (finding.source ? new URL(finding.source.url).hostname : "")).filter(Boolean))];

  function run() {
    setState("searching");
    window.setTimeout(() => setState("done"), 1800);
  }


  return (
    <div className="demo-split">
      <StepIntro kicker="AI Research" title="Research with sources you can check">
        <p>
          {fixture.student.name} picks a college and a few interests. The AI searches only the college&apos;s official website, reads the pages, and
          keeps a finding only if its supporting quote appears word for word on the page it cites.
        </p>
        <div className="demo-chips">
          <span className="chip">{research.college}</span>
          {research.interests.map((interest) => (
            <span className="chip" key={interest}>
              {interest}
            </span>
          ))}
          <span className="chip">{research.section}</span>
        </div>
        {state !== "done" ? (
          <button className="cozy-button" disabled={state === "searching"} onClick={run} type="button">
            {state === "searching" ? "Searching official pages…" : "Research"}
          </button>
        ) : (
          <button className="subtle-link" onClick={() => setState("idle")} type="button">
            <RotateCcw size={13} /> Run it again
          </button>
        )}
      </StepIntro>
      <div className="demo-stage">
        {state === "searching" ? (
          <div className="demo-searching">
            {domains.map((domain, index) => (
              <motion.span animate={{ opacity: [0.3, 1, 0.3] }} className="chip" key={domain} transition={{ duration: 1.2, repeat: Infinity, delay: index * 0.2 }}>
                <FlaskConical size={12} /> {domain}
              </motion.span>
            ))}
          </div>
        ) : null}
        {state === "done" && research.findings.length === 0 ? (
          <p className="demo-caption muted">This sample has no saved research yet. Rerun the demo generator with --only-research to fill it in.</p>
        ) : null}
        {state === "done" && research.findings.length > 0 ? (
          <div className="demo-findings">
            {research.findings.map((finding, index) => (
              <motion.article animate={{ opacity: 1, y: 0 }} className="demo-finding" initial={{ opacity: 0, y: 10 }} key={finding.title} transition={{ delay: index * 0.1 }}>
                <div className="demo-finding-top">
                  <strong>{finding.title}</strong>
                  <span className="ca-badge">
                    <Check size={11} /> Quote found
                  </span>
                </div>
                <p className={open === index ? "" : "demo-clamp"}>{finding.summary}</p>
                {open === index && finding.evidence ? <blockquote className="finding-evidence">“{finding.evidence.replace(/\s+/g, " ")}”</blockquote> : null}
                <div className="demo-finding-foot">
                  {finding.source ? (
                    <a href={finding.source.url} rel="noreferrer" target="_blank">
                      {new URL(finding.source.url).hostname} <ExternalLink size={11} />
                    </a>
                  ) : null}
                  <button className="subtle-link" onClick={() => setOpen(open === index ? null : index)} type="button">
                    {open === index ? "Less" : "Show quote"}
                  </button>
                </div>
              </motion.article>
            ))}
          </div>
        ) : null}
        {state === "idle" ? <p className="demo-caption muted">Press Research to see what the AI found on {research.college}&apos;s official pages.</p> : null}
      </div>
    </div>
  );
}
