import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Ground Truth — Geospatial investigation platform",
  description:
    "Multi-sensor Sentinel-1 SAR and Sentinel-2 optical change detection, sample permit boundary verification, and investigation audit trail.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className="bg-[#121316] font-sans text-[#F3F4F6] antialiased tabular-nums selection:bg-cyan-500/20 selection:text-white">
        {children}
      </body>
    </html>
  );
}
