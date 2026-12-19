import type { Metadata } from "next";
import { Public_Sans } from "next/font/google";
import { Toaster } from "@/shared/presentation/components/ui/sonner";
import "./globals.css";

const publicSans = Public_Sans({
  variable: "--font-public-sans",
  subsets: ["latin"],
  weight: ["400", "700"],
});

export const metadata: Metadata = {
  title: "Personal Finance Tracker",
  description:
    "Track balances, transactions, budgets, savings pots, and recurring bills.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${publicSans.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col font-sans">
        {children}
        <Toaster position="bottom-right" closeButton />
      </body>
    </html>
  );
}
