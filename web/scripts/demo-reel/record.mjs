/**
 * Films the demo reel: public/demo/demo-reel.mp4, demo-reel-poster.jpg and demo-reel.vtt.
 *
 *   npm run dev                                  # in another terminal (app on http://localhost:3000)
 *   npx -y -p playwright@1.49.1 node scripts/demo-reel/record.mjs
 *   # needs ffmpeg (brew install ffmpeg); first run may need: npx playwright@1.49.1 install chromium
 *
 * film.html is the "stage" (title cards, chapter cards, browser frame, cursor, captions). It loads /demo?record=1
 * in an iframe and clicks through the tour. It is served from the dev server's origin by a route intercept,
 * so nothing extra ships in the app. Narration: lines.json -> voice.py -> voice/*.wav + voiceover.json; each beat in
 * film.html waits for its line to finish, so visuals stay in sync with the voice. Edit timing in film.html, then rerun.
 */
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { chromium } from "playwright";

const BASE = process.env.DEMO_BASE_URL ?? "http://localhost:3000";
const here = path.dirname(new URL(import.meta.url).pathname);
const out = path.join(here, "..", "..", "public", "demo");
const raw = path.join(here, ".raw");
rmSync(raw, { recursive: true, force: true });
mkdirSync(out, { recursive: true });

const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: 1280, height: 720 }, recordVideo: { dir: raw, size: { width: 1280, height: 720 } } });
const created = Date.now();
await context.route(`${BASE}/__film`, (route) => route.fulfill({ contentType: "text/html", body: readFileSync(path.join(here, "film.html"), "utf8") }));
const voiceover = JSON.parse(readFileSync(path.join(here, "voiceover.json"), "utf8"));
await context.addInitScript((lines) => { window.VO = lines; }, voiceover);
const page = await context.newPage();
page.on("pageerror", (error) => console.error("page error:", error.message));
await page.goto(`${BASE}/__film`);
console.log("Filming (about 85 seconds)…");
await page.evaluate(() => window.runFilm());
await page.waitForFunction(() => window.filmDone, null, { timeout: 240_000 });
await page.waitForTimeout(1500);
const info = await page.evaluate(() => ({ start: window.filmStart, end: window.filmEnd, cues: window.filmCues, spoken: window.filmSpoken }));
const video = page.video();
await context.close();
await browser.close();
const source = await video.path();

const offset = ((info.start - created) / 1000).toFixed(3);
const mp4 = path.join(out, "demo-reel.mp4");
// Lay each narration clip at the moment its caption appeared.
const inputs = ["-ss", offset, "-i", source];
const filters = [];
info.spoken.forEach((line, index) => {
  inputs.push("-i", path.join(here, "voice", `vo_${line.id}.wav`));
  const ms = Math.round(line.at * 1000) + 150;
  filters.push(`[${index + 1}:a]adelay=${ms}|${ms},apad[a${index}]`);
});
filters.push(`${info.spoken.map((_, index) => `[a${index}]`).join("")}amix=inputs=${info.spoken.length}:normalize=0:duration=longest[aout]`);
execFileSync("ffmpeg", ["-y", "-loglevel", "error", ...inputs, "-filter_complex", filters.join(";"), "-map", "0:v", "-map", "[aout]", "-t", String(info.end + 0.5),
  "-c:v", "libx264", "-preset", "slow", "-crf", "24", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "128k", "-ar", "48000", "-movflags", "+faststart", mp4]);
execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-ss", "2.5", "-i", mp4, "-frames:v", "1", "-q:v", "3", path.join(out, "demo-reel-poster.jpg")]);

const stamp = (t) => new Date(t * 1000).toISOString().slice(11, 23);
const vtt = ["WEBVTT", ""];
info.cues.forEach((cue, index) => vtt.push(String(index + 1), `${stamp(cue.start)} --> ${stamp(cue.end)}`, cue.text, ""));
writeFileSync(path.join(out, "demo-reel.vtt"), vtt.join("\n"));
rmSync(raw, { recursive: true, force: true });
console.log(`Wrote ${mp4} (${info.end.toFixed(1)}s) with poster and captions.`);
