import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Try To Complaint",
  description: "Anonymous complaints for BRACU students, sealed with asymmetric encryption.",
};

// Each design direction (/a, /b, /c, /d) owns its fonts and theme in its own layout.
export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full">{children}</body>
    </html>
  );
}
