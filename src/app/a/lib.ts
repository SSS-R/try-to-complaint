const BN = "০১২৩৪৫৬৭৮৯";
export const toBn = (s: string) => s.replace(/\d/g, (d) => BN[+d]);

export const fmtDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
