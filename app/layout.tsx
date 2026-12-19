import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Christmas Wish Bridge — Make Someone’s Christmas",
  description:
    "A little kindness can change everything. Discover Christmas wishes and help make the season brighter for someone in your community.",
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
