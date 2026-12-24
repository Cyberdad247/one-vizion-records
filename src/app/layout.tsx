import {getCards} from '@/lib/webflow';
import type { Metadata } from "next";
import { Geist, Geist_Mono, Cormorant_Garamond } from "next/font/google";
import Script from "next/script";
import "./globals.css";
import "./label.css";
import {base} from "@/lib/site";
import { EngineProvider } from "./context/EngineContext";
import { ModeProvider } from "./context/ModeContext";
import SirConstantine from "./components/governance/SirConstantine";
import DJBooth from "./components/lobby/DJBooth";
import GlobalNav from "./components/GlobalNav";
import SiteFooter from "./components/SiteFooter";
import AskVizion from "./components/AskVizion";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });
const cormorant = Cormorant_Garamond({
    variable: "--font-cormorant",
    subsets: ["latin"],
    weight: ["300", "400", "500", "600", "700"],
    display: "swap",
});

export const metadata: Metadata = {
    metadataBase: new URL(base),
    manifest: "/label.webmanifest",
    robots: process.env.VERCEL_ENV==="preview" ? {index:false,follow:false} : undefined,
    icons: { apple: "/booth/icons/app-180.png" },
    appleWebApp: { capable: true, title: "1VIZION" },
    title: "One Vizion Records",
    description: "Discover AI artists, releases and music education at One Vizion Records.",
};

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
    return (
        <html lang="en">
            <body className={`${geistSans.variable} ${geistMono.variable} ${cormorant.variable} antialiased`}>
                <Script src="/register-game.js" />
                <EngineProvider>
                    <ModeProvider>
                        <SirConstantine>
                            <DJBooth>
                            <a className="ov-skip" href="#content">Skip to content</a>
                            <GlobalNav />
                            <main id="content" className="pt-14 pb-28">
                                    {children}
                                <SiteFooter cards={await getCards()} />
                            </main>
                            </DJBooth>
                            <AskVizion />
                        </SirConstantine>
                    </ModeProvider>
                </EngineProvider>
            </body>
        </html>
    );
}
