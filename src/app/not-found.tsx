import type { Metadata } from "next";
import Site from "./(site)/layout";
import NotFound from "./(site)/not-found";

export const metadata: Metadata = { title: "Page not found: Try To Complaint" };

// Any address that doesn't exist. It is outside (site), so it brings the site's fonts and theme with it.
export default function NotFoundAnywhere() {
  return <Site params={Promise.resolve({})}><NotFound /></Site>;
}
