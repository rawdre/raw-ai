import type { Metadata } from "next";
import localFont from "next/font/local";
import { MtbReader } from "@/components/mtb/MtbReader";
import "./mtb.css";

// Fonts live in the repo so the build never depends on reaching Google Fonts.
const display = localFont({ variable: "--mtb-display", src: [{ path: "./fonts/BricolageGrotesque-600-normal.woff2", weight: "600" }, { path: "./fonts/BricolageGrotesque-800-normal.woff2", weight: "800" }] });
const reading = localFont({ variable: "--mtb-reading", src: [{ path: "./fonts/Literata-400-normal.woff2", weight: "400", style: "normal" }, { path: "./fonts/Literata-400-italic.woff2", weight: "400", style: "italic" }] });
const hand = localFont({ variable: "--mtb-hand", src: [{ path: "./fonts/Kalam-400-normal.woff2", weight: "400" }, { path: "./fonts/Kalam-700-normal.woff2", weight: "700" }] });

export const metadata: Metadata = {
  title: "Red Dirt & Big Skies: Mountain Biking in Brasília, Interactive Edition",
  description: "André Raw's guide to mountain biking in Brasília, told scene by scene over real photos from the trails. English, Português, Español.",
  alternates: { canonical: "/mtb" },
  openGraph: { title: "Red Dirt & Big Skies", description: "Mountain biking in Brasília, the interactive edition.", images: [{ url: "/mtb/book1/cartoon-lake-banner.webp" }] },
};

export default function MtbPage() {
  return (
    <div className={`${display.variable} ${reading.variable} ${hand.variable}`}>
      <MtbReader />
    </div>
  );
}
