import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Try To Complaint",
  description: "Anonymous complaints for BRACU students, sealed with asymmetric encryption.",
};

// Fonts and theme are in src/app/(site)/layout.tsx.
export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full">
      <body className="min-h-full">{children}</body>
    </html>
  );
}
