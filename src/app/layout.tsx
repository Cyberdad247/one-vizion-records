import type { Metadata } from "next";
import { Geist, Geist_Mono, Cormorant_Garamond } from "next/font/google";
import Script from "next/script";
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

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });
const cormorant = Cormorant_Garamond({
    variable: "--font-cormorant",
    subsets: ["latin"],
    weight: ["300", "400", "500", "600", "700"],
    display: "swap",
});

export const metadata: Metadata = {
    manifest: "/booth/manifest.webmanifest",
    icons: { apple: "/booth/icons/app-180.png" },
    appleWebApp: { capable: true, title: "1VIZION" },
    title: "ONE VIZION RECORDS | The Grand Experience",
    description: "Luxury Strategy and Raw Energy in the Digital Frequency.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
    return (
        <html lang="en">
            <body className={`${geistSans.variable} ${geistMono.variable} ${cormorant.variable} antialiased`}>
                <Script src="/register-game.js" />
                <EngineProvider>
                    <ModeProvider>
                        <SirConstantine>
                            <SpotlightCursor />
                            <DoorSequence />
                            <DJBooth>
                            <GlobalNav />
                            <main className="pt-14 pb-28">
                                <PageTransition>
                                    {children}
                                </PageTransition>
                                <SiteFooter />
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
