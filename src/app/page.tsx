import Link from "next/link";

const DIRECTIONS = [
  { href: "/a", name: "A. Plate", line: "Every complaint gets a painted number plate, like a Dhaka rickshaw." },
  { href: "/b", name: "B. Margin", line: "Complaints set like an edition, with the proof written in the margin." },
  { href: "/c", name: "C. Proof", line: "Every privacy claim sits next to the stored record that proves it." },
  { href: "/d", name: "D. Board", line: "Anonymous topic boards where students add a Me too. Black, white and grey, in the look of C." },
];

// Internal picker for the design round. Not part of the product.
export default function Picker() {
  return (
    <main className="mx-auto max-w-2xl px-5 py-12">
      <h1 className="text-2xl font-semibold">Try To Complaint: design directions</h1>
      <p className="mt-2 text-neutral-600">Same sample data in all four. Open each on a phone and a laptop.</p>
      <ul className="mt-8 grid gap-3">
        {DIRECTIONS.map((d) => (
          <li key={d.href}>
            <Link href={d.href} className="block rounded-lg border border-neutral-300 p-4 hover:border-neutral-900">
              <span className="font-medium">{d.name}</span>
              <span className="mt-1 block text-sm text-neutral-600">{d.line}</span>
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}
