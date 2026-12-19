import type { Metadata } from "next";
import { Bricolage_Grotesque, Kalam, Literata } from "next/font/google";
import { MtbReader } from "@/components/mtb/MtbReader";
import "./mtb.css";

const display = Bricolage_Grotesque({ variable: "--mtb-display", subsets: ["latin"], weight: ["600", "800"] });
const reading = Literata({ variable: "--mtb-reading", subsets: ["latin"], style: ["normal", "italic"] });
const hand = Kalam({ variable: "--mtb-hand", subsets: ["latin"], weight: ["400", "700"] });

export const metadata: Metadata = {
  title: "Red Dirt & Big Skies: Mountain Biking in Brasília, Interactive Edition",
  description: "André Raw's guide to mountain biking in Brasília, told scene by scene over real photos from the trails. English, Português, Español.",
  alternates: { canonical: "/mtb" },
  openGraph: { title: "Red Dirt & Big Skies", description: "Mountain biking in Brasília, the interactive edition.", images: [{ url: "/mtb/book1/valley-crest.webp" }] },
};

export default function MtbPage() {
  return (
    <div className={`${display.variable} ${reading.variable} ${hand.variable}`}>
      <MtbReader />
    </div>
  );
}
