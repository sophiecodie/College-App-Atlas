/**
 * Runs the real AI features once on a sample student and saves the results for the public /demo page,
 * so visitors see genuine output instantly without spending AI credits per view.
 *
 *   set -a; . ./.env.local; set +a; npx tsx scripts/generate-demo-fixture.ts
 *
 * Uses a throwaway in-memory database; nothing touches real data. Costs a few cents per run.
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

import { connectDatabase } from "../src/db/connect";
import { runMigrations } from "../src/db/migrator";
import { aiProvider } from "../src/lib/ai/client";
import { claudeConfig } from "../src/lib/ai/claude";
import { PoliteFetcher } from "../src/lib/ingest/fetcher";
import { listFindings, researchSection } from "../src/lib/research/findings";
import { webSearch } from "../src/lib/research/search";
import { createIdeaCard, discoverConnections, exploreTheme, type ThemePayload } from "../src/lib/studio/ideas";
import { getEssayFeedback } from "../src/lib/studio/writing";

const OUT = path.join(process.cwd(), "src", "data", "demo-fixture.json");

// Sam, a sample student. Positions are percentages of the demo canvas.
const IDEAS = [
  { category: "activity", title: "Volunteering at the botanical garden", detail: "Saturday mornings in the propagation greenhouse, rooting cuttings from a 90-year-old fig tree before it gets pruned back.", x: 18, y: 22 },
  { category: "family", title: "Cooking my obāchan's New Year meal", detail: "Every December I cook osechi from her handwritten cards. The black beans take two days, and next to 'simmer' she only wrote 'until they look right.'", x: 50, y: 14 },
  { category: "interest", title: "Engineering a go-kart from a lawnmower engine", detail: "I rebuilt a 6.5 hp engine, machined my own sprocket adapter and tuned the gear ratio until it hit 31 mph in the school parking lot.", x: 82, y: 24 },
  { category: "object_place", title: "Our gold-seamed donabe", detail: "Our clay rice pot cracked when I was fifteen. My grandmother and I repaired it with kintsugi lacquer and gold instead of replacing it.", x: 22, y: 62 },
  { category: "trait", title: "I can hear when something is almost right", detail: "I can tell a carburetor is running lean, or that dashi is ready, a few seconds before any gauge or timer would.", x: 52, y: 52 },
  { category: "memory", title: "The night the greenhouse heater failed", detail: "During a February freeze I helped carry 300 seedlings into the visitor center at midnight. We lost the orchids anyway.", x: 80, y: 64 },
  { category: "contradiction", title: "I trust gauges, but I cook by feel", detail: "I tune engines with a tachometer and a feeler gauge, but I measure rice water with my knuckle the way my grandmother does.", x: 48, y: 86 },
] as const;

const DRAFT_PROMPT = "Common App personal statement (topic of your choice)";
const DRAFT = `My obāchan's donabe cracked the winter I turned fifteen. A clean line ran from the rim almost to the base, and my mom said we should buy a new one. Instead, my grandmother and I spent a weekend sealing it with lacquer and gold powder, a repair called kintsugi. She let me paint the last inch of the seam myself.

Every December since, I cook osechi for New Year's in that pot, following her handwritten recipe cards. The cards are precise about everything except the black beans. Next to "simmer" she wrote only "until they look right."

That drove me crazy. In our garage I tune a lawnmower engine for my go-kart with a tachometer and a feeler gauge, and I like numbers I can check. The first year, my beans split. The second year, they were hard. The third year, I stopped timing them and watched instead, the way she does.

At the botanical garden where I volunteer, the head gardener says cuttings root when they're ready, not when you are. I'm starting to think the best repairs work the same way.`;

// Tried in order until the AI finds sourced results on the college's official site.
// An empty research step makes the demo look broken, so the script never saves one.
const RESEARCH_OPTIONS = [
  { slug: "demo-umich", name: "University of Michigan", websiteUrl: "https://umich.edu/", interests: ["mechanical engineering", "plant biology"] },
  { slug: "demo-umich-me", name: "University of Michigan", websiteUrl: "https://umich.edu/", interests: ["mechanical engineering"] },
  { slug: "demo-cornell", name: "Cornell University", websiteUrl: "https://www.cornell.edu/", interests: ["mechanical engineering", "plant sciences"] },
  { slug: "demo-cornell-me", name: "Cornell University", websiteUrl: "https://www.cornell.edu/", interests: ["mechanical engineering"] },
];
const RESEARCH_SECTION = "academic_programs" as const;

async function main() {
  if (aiProvider() !== "claude" || !claudeConfig().apiKey) {
    throw new Error("Set AI_PROVIDER=claude and ANTHROPIC_API_KEY (e.g. from .env.local) before generating the demo.");
  }
  const connection = await connectDatabase({ pgliteDir: "memory://" });
  await runMigrations(connection);
  const [user] = await connection.query<{ id: string }>("insert into users (email) values ('demo@collegeatlas.local') returning id");
  const userId = user!.id;
  const { db } = connection;
  // --only-research keeps the saved ideas, themes and feedback and regenerates just the research step.
  const onlyResearch = process.argv.includes("--only-research") && existsSync(OUT);
  const saved = onlyResearch ? JSON.parse(readFileSync(OUT, "utf8")) : null;
  if (onlyResearch) console.log("Keeping saved ideas, themes and feedback; regenerating research only.");

  if (!onlyResearch) console.log("Planting ideas…");
  let themes: unknown[] = saved?.themes ?? [];
  let exploration: Record<string, unknown> | null = saved?.exploration ?? null;
  let feedback: unknown = saved?.feedback ?? null;
  const explorationNote = "The fig cuttings, the recipe cards and the gold seam feel connected. I keep old things alive by copying or mending them instead of replacing them.";
  if (!onlyResearch) {
  const dbIds: string[] = [];
  for (const idea of IDEAS) {
    const card = await createIdeaCard(db, userId, { category: idea.category, title: idea.title, detail: idea.detail });
    dbIds.push(card.id);
  }
  const toDemoId = new Map(dbIds.map((id, index) => [id, `idea-${index + 1}`]));

  console.log("Discovering connections…");
  const themeRows = await discoverConnections(db, userId, dbIds);
  themes = themeRows.map((row) => {
    const payload = row.payload as ThemePayload;
    return { ...payload, connectedCardIds: payload.connectedCardIds.map((id) => toDemoId.get(id) ?? id) };
  });

  console.log("Exploring the first theme…");
  const explored = await exploreTheme(db, userId, themeRows[0]!.id, explorationNote);
  const latest = explored.explorations?.at(-1) ?? null;
  exploration = latest ? { themeIndex: 0, note: explorationNote, ...latest } : null;

  console.log("Getting essay feedback…");
  feedback = await getEssayFeedback(db, userId, { draft: DRAFT, promptText: DRAFT_PROMPT, wordLimit: 650 });

  }

  const fetcher = new PoliteFetcher();
  let RESEARCH = RESEARCH_OPTIONS[0]!;
  let researchStats: Awaited<ReturnType<typeof researchSection>> | null = null;
  let findings: Array<Record<string, unknown>> = [];
  for (const option of RESEARCH_OPTIONS) {
    console.log(`Researching ${option.name} (${option.interests.join(", ")})…`);
    await connection.query("insert into colleges (slug, name, website_url) values ($1, $2, $3)", [option.slug, option.name, option.websiteUrl]);
    try {
      researchStats = await researchSection(db, userId, option.slug, RESEARCH_SECTION, option.interests, {
        search: webSearch,
        loadPage: (url) => fetcher.fetchPage(url),
      });
    } catch (error) {
      console.warn(`  failed: ${error instanceof Error ? error.message : error}`);
      continue;
    }
    findings = (await listFindings(db, userId, [option.slug])).map((finding) => ({
      title: finding.title,
      summary: finding.summary,
      relevance: finding.relevance,
      evidence: finding.evidence,
      source: finding.source ? { url: finding.source.url, title: finding.source.title, isOfficial: finding.source.isOfficial } : null,
      checkedAt: finding.checkedAt,
    }));
    console.log(`  ${findings.length} findings from ${researchStats.sourcesSearched} pages.`);
    if (findings.length > 0) {
      RESEARCH = option;
      break;
    }
  }
  if (findings.length === 0) {
    throw new Error("Research found nothing on any college; not overwriting the fixture. Check that web search works (SEARCH_PROVIDER / TAVILY_API_KEY / Claude web search).");
  }

  const fixture = {
    generatedAt: saved?.generatedAt ?? new Date().toISOString(),
    model: claudeConfig().model,
    student: { name: "Sam" },
    ideas: IDEAS.map((idea, index) => ({ id: `idea-${index + 1}`, ...idea })),
    themes,
    exploration,
    draft: { prompt: DRAFT_PROMPT, text: DRAFT },
    feedback,
    research: { college: RESEARCH.name, interests: RESEARCH.interests, section: "Academic programs", stats: researchStats, findings },
  };
  writeFileSync(OUT, `${JSON.stringify(fixture, null, 2)}\n`);
  console.log(`Wrote ${OUT}: ${themes.length} themes, ${findings.length} findings.`);
  console.log(await connection.query("select feature, status, input_tokens, output_tokens from ai_usage"));
  await connection.close();
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
