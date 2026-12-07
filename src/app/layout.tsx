import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Kaisse Fast-Food — Caisse Comptoir & KDS",
  description:
    "Caisse POS ultra-rapide pour fast-food : Menus Combos, numéro d'appel client et écran cuisine KDS.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="fr" suppressHydrationWarning>
      <body className="min-h-screen font-sans">{children}</body>
    </html>
  );
}
