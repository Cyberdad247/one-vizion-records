import type { Metadata } from "next";
import { SITE_URL } from "@/lib/site-url";
import { Geist, Geist_Mono, Cormorant_Garamond } from "next/font/google";
import "./globals.css";
import { EngineProvider } from "./context/EngineContext";
import { ModeProvider } from "./context/ModeContext";
import SirConstantine from "./components/governance/SirConstantine";
import DoorSequence from "./components/entrance/DoorSequence";
import DJBooth from "./components/lobby/DJBooth";
import SpotlightCursor from "./components/cursor/SpotlightCursor";
import GlobalNav from "./components/GlobalNav";
import PageTransition from "./components/PageTransition";
import SiteFooter from "./components/SiteFooter";
import AskVizion from "./components/AskVizion";
import { LABEL_LINKS } from "@/lib/label-links";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });
const cormorant = Cormorant_Garamond({
    variable: "--font-cormorant",
    subsets: ["latin"],
    weight: ["300", "400", "500", "600", "700"],
    display: "swap",
});

const title = "ONE VIZION RECORDS | The Grand Experience";
const description = "Luxury Strategy and Raw Energy in the Digital Frequency.";

export const metadata: Metadata = {
    metadataBase: new URL(SITE_URL),
    title,
    description,
    openGraph: { type: "website", siteName: "ONE VIZION RECORDS", title, description, images: ["/concert/parts/1.jpg"] },
    twitter: { card: "summary_large_image" },
};

const LABEL_JSON_LD = {
    "@context": "https://schema.org",
    "@type": "MusicGroup",
    name: "One Vizion Records",
    alternateName: "1VIZION RCRDS",
    url: LABEL_LINKS.siteUrl,
    email: `mailto:${LABEL_LINKS.email}`,
    logo: `${LABEL_LINKS.siteUrl}/icon.png`,
    sameAs: [LABEL_LINKS.youtube, LABEL_LINKS.suno],
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
    return (
        <html lang="en">
            <body className={`${geistSans.variable} ${geistMono.variable} ${cormorant.variable} antialiased`}>
                <script
                    type="application/ld+json"
                    dangerouslySetInnerHTML={{ __html: JSON.stringify(LABEL_JSON_LD) }}
                />
                <EngineProvider>
                    <ModeProvider>
                        <SirConstantine>
                            <SpotlightCursor />
                            <DoorSequence />
                            <GlobalNav />
                            <main className="pt-14 pb-28">
                                <PageTransition>
                                    {children}
                                </PageTransition>
                                <SiteFooter />
                            </main>
                            <DJBooth />
                            <AskVizion />
                        </SirConstantine>
                    </ModeProvider>
                </EngineProvider>
            </body>
        </html>
    );
}
