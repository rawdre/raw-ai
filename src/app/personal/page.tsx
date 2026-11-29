import type { Metadata, Viewport } from "next";
import { cookies } from "next/headers";
import { Anton } from "next/font/google";
import { SESSION_COOKIE, isConfigured, loadHealthData, readInvite, readSession } from "@/lib/personal/server";
import { findAccount } from "@/lib/personal/accounts";
import { storeReady } from "@/lib/personal/store";
import { loadStravaFeed } from "@/lib/personal/strava";
import { loadPlayerFeed, stravaStatus } from "@/lib/personal/stravaLinks";
import { Gate } from "@/components/personal/Gate";
import { Dashboard } from "@/components/personal/Dashboard";
import { GuestDashboard } from "@/components/personal/GuestDashboard";
import "./personal.css";
import "./cali.css";
import "./game.css";
import "./story.css";

const poster = Anton({ variable: "--font-poster", subsets: ["latin"], weight: "400" });

export const metadata: Metadata = {
  title: "Personal — Raw AI",
  description: "Área privada.",
  robots: { index: false, follow: false, nocache: true },
  // "Add to home screen" opens the private area fullscreen, like an app.
  manifest: "/personal.webmanifest",
  appleWebApp: { capable: true, title: "RAW Treino", statusBarStyle: "black-translucent" },
  icons: { apple: "/personal/icon-180.png" },
};

export const viewport: Viewport = {
  themeColor: "#0c0613",
  viewportFit: "cover", // lets the workout player use the full screen around the notch (safe-area padding in cali.css)
};

export const dynamic = "force-dynamic"; // never prerender or cache: output depends on the session cookie

// The dossier is decrypted on the server ONLY for André's verified session, and reaches the
// browser as props of this request — never as a static asset. Invited people get only the
// calisthenics area with their own progress.
type PageProps = { searchParams: Promise<{ [key: string]: string | string[] | undefined }> };

async function guestName(id: string): Promise<string> {
  try {
    return (await findAccount(id))?.name ?? id;
  } catch (err) {
    console.error("[personal] account read failed", err);
    return id;
  }
}

export default async function PersonalPage({ searchParams }: PageProps) {
  const store = await cookies();
  const viewer = readSession(store.get(SESSION_COOKIE)?.value);
  const wrap = (node: React.ReactNode) => <div className={`${poster.variable} personal`}>{node}</div>;

  const params = await searchParams;
  const linkResult = typeof params.strava === "string" ? params.strava : null;

  if (viewer?.owner) {
    const data = loadHealthData();
    const strava = await loadStravaFeed(data.game.activities);
    return wrap(<Dashboard data={data} strava={strava} viewer={viewer} canInvite={storeReady()} />);
  }
  if (viewer) {
    const [name, strava, link] = await Promise.all([guestName(viewer.id), loadPlayerFeed(viewer.id), stravaStatus(viewer.id)]);
    return wrap(<GuestDashboard viewer={{ id: viewer.id, name }} strava={strava} stravaLink={link} linkResult={linkResult} />);
  }

  const raw = params.convite;
  const token = typeof raw === "string" ? raw : undefined;
  const inviteId = token ? readInvite(token) : null;
  const invite = token && inviteId ? { token, id: inviteId } : null;
  return wrap(<Gate configured={isConfigured()} invite={invite} inviteBroken={Boolean(token) && !invite} />);
}
