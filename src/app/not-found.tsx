import type { Metadata } from "next";
import Site from "./d/layout";
import NotFound from "./d/not-found";

export const metadata: Metadata = { title: "Page not found: Try To Complaint" };

// Any address that doesn't exist. It is outside /d, so it brings the site's fonts and theme with it.
export default function NotFoundAnywhere() {
  return <Site params={Promise.resolve({})}><NotFound /></Site>;
}
