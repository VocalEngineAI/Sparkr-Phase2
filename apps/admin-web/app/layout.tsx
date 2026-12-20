import type { Metadata, Viewport } from "next";
import { DM_Sans } from "next/font/google";
import { AuthProvider } from "@/lib/auth-context";
import "./globals.css";

// DM Sans everywhere, the same face both mobile apps load (@expo-google-fonts/dm-sans).
const dmSans = DM_Sans({
  variable: "--font-dm-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

export const metadata: Metadata = {
  title: "Sparkr Admin",
  description: "Sparkr Phase 2 admin panel",
};

// Fixed light brand palette — the gradient frame and paper panel aren't dark-mode aware.
export const viewport: Viewport = {
  colorScheme: "light",
  themeColor: "#0b86d8",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${dmSans.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
