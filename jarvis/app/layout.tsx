import "./globals.css";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "JARVIS",
  description: "Personal AI operating system",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="dark">
      <body className="bg-base-950 text-teal-100/90 antialiased">{children}</body>
    </html>
  );
}
