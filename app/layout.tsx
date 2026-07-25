import type { Metadata } from "next";
import { Petit_Formal_Script, Outfit, Share_Tech_Mono } from "next/font/google";
import "./globals.css";

// Load Google Fonts at build time to prevent network blocks and FOUT
const petitFormalScript = Petit_Formal_Script({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-script",
});

const outfit = Outfit({
  subsets: ["latin"],
  variable: "--font-sans",
});

const shareTechMono = Share_Tech_Mono({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-mono",
});

export const metadata: Metadata = {
  title: "Beneath the Water | Stage 1: The Surface",
  description: "An extraordinary, cinematic interactive scroll-based expedition into the deep ocean. Experience the depths, pressure, and mysteries of the hydrothermal vents and ruins.",
  keywords: ["Three.js", "React Three Fiber", "GSAP", "ScrollTrigger", "Creative Developer", "Awwwards", "Ocean Expedition"],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html 
      lang="en" 
      className={`${petitFormalScript.variable} ${outfit.variable} ${shareTechMono.variable}`}
    >
      <body>
        {children}
      </body>
    </html>
  );
}
