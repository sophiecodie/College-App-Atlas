import type { Metadata } from "next";
import Link from "next/link";

import { type DemoFixture, DemoTour } from "@/app/demo/demo-tour";
import { auth } from "@/auth";
import fixture from "@/data/demo-fixture.json";

export const metadata: Metadata = {
  title: "See how it works · CollegeAtlas",
  description: "A five-step tour of CollegeAtlas's AI: plant ideas, discover connections, outline, get feedback and research colleges.",
};

export default async function DemoPage() {
  const session = await auth();
  const signedIn = Boolean(session?.user);

  return (
    <div className={signedIn ? "shell shell-wide" : "demo-public"}>
      {!signedIn ? (
        <header className="landing-nav demo-public-nav">
          <Link className="brand-mark" href="/">
            CollegeAtlas<span className="sparkle">✦</span>
          </Link>
          <nav aria-label="Site">
            <Link href="/">Home</Link>
            <Link className="cozy-button" href="/signin">
              Get started
            </Link>
          </nav>
        </header>
      ) : null}
      <main className="demo-main">
        <header className="demo-header">
          <span className="eyebrow">See it in action</span>
          <h1 className="page-title">From scattered ideas to a story</h1>
          <p className="lede">Follow a sample student through CollegeAtlas&apos;s AI tools, one step at a time.</p>
        </header>
        <DemoTour fixture={fixture as DemoFixture} signedIn={signedIn} />
      </main>
    </div>
  );
}
