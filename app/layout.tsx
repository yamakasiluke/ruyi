import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "AI App Builder Starter",
  description: "Top-down starter for a Lovable/Base44-style AI app builder.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
