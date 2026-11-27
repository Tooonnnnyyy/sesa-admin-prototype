import { Analytics } from "@vercel/analytics/next";
import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
    title: "SESA · Content admin preview",
    description: "Private SESA admin review prototype. Synthetic data, local saves only.",
    robots: { index: false, follow: false },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
    return (
        <html lang="en" suppressHydrationWarning>
            <body>
                {children}
                <Analytics />
            </body>
        </html>
    );
}
