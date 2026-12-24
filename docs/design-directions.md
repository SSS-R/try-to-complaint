# Try To Complaint: four design directions (for picking one)

All four are built on the same mock data so they compare fairly. Routes: `/a`, `/b`, `/c`, `/d`.
The picker is at `/`. Each one has: landing, two-step sign-in, home, new complaint, and complaint
detail with the **Vault inspector** (what is actually stored: ciphertext, key version, key
fingerprint, MAC check). Light mode is primary and dark mode follows the system.

Shared rules for all four (from PRODUCT.md, taste-skill and impeccable):
- No BRAC University logo, crest or colours. "For BRACU students" in plain text is fine.
- Must not read as a government form, a hacker/crypto toy, or cute/childish.
- No em-dashes in visible copy. No invented stats or testimonials. Sample content is labelled
  "Sample data".
- Phone-first and fully responsive (360px phone → 1440px desktop). WCAG AA. Reduced motion
  respected. Bengali script must render (a Bengali-capable font in every stack).
- Icons: Phosphor only. No hand-drawn SVG icons.
- Anonymity: nothing in any UI suggests who wrote a complaint.

How the set was made: candidate worlds came from a BRACU student's daily life, ranked by
resonance. Impeccable's seed script (key `f1f05a74`) assigned one of them and dealt
catalog challengers. The two strongest challengers were fused with the product, and Rafi
pinned the fourth (Reddit-style).

---

## A. "Plate": Dhaka rickshaw plates and sign-painting (assigned by the roll)

- **THESIS:** every complaint gets a hand-painted **number plate**, the way every Dhaka rickshaw
  carries a painted tin plate. The plate number is the only identity a complaint ever has. It
  refuses the helpdesk ticket form.
- **OWN-WORLD:** flat enamel colours from Dhaka street painting: plate white, enamel bottle-green,
  signal yellow, plate red, sign black. No gradients, no cream. Plates are rectangles with a
  thick painted border and an inner pinstripe. Status is the plate colour. Display type is
  **Anek Bangla** (condensed-to-wide widths like sign painters' letters, Bangla + Latin); body
  is **Hind Siliguri**; ciphertext is **JetBrains Mono**. Square corners with a 2px radius at
  most. **No flowers, birds, peacocks or film-poster portraits**: that is the kitsch side of
  rickshaw art and it would make complaints feel trivial.
- **STORY:** the student sees that their complaint becomes a plate and a number, not a name.
  They believe it because the plate flips to show the sealed ciphertext. They file one.
- **FIRST VIEWPORT (phone):** a big painted plate filling the width, "TTC ১২৪৭" style
  number in Anek Bangla wide, the headline under it, and a yellow "File a complaint" button.
  On desktop, the plate sits right and the copy sits left.
- **Honest risk:** street-art references could still read playful. Keep the enamel flat and the
  grid strict.

## B. "Margin": the annotated edition (catalog challenger, fused)

- **THESIS:** a complaint is set like a text in a scholarly edition, and **the proof lives in
  the margin**. The Vault inspector is not hidden behind a toggle: ciphertext, key version and
  MAC hang beside the text as apparatus notes, keyed to the passage. It refuses the "trust us"
  badge.
- **OWN-WORLD:** iron-black ink and one rubric **vermilion** on a *cool* off-white page (not
  cream), three values only. Every rule, bracket and detent is a one-device-pixel hairline. No
  radius anywhere. Body is **Tiro Bangla** (an edition serif for Bangla + Latin); apparatus is
  set in small caps; ciphertext is **Courier Prime**. A vertical rail of vermilion keys marks
  the status steps.
- **STORY:** the student reads their complaint as a document of record, sees each claim of
  privacy annotated with its proof, and trusts it because nothing is hidden.
- **FIRST VIEWPORT (phone):** the title set large, one short paragraph, a vermilion rail of status
  keys down the left edge, and a single outlined "File a complaint" control. On desktop, a wide
  right margin holds the apparatus.
- **Honest risk:** it can tip into a bookish cream-and-serif look, and it is denser for a
  stressed phone user. Keep the measure short and controls large.

## C. "Proof": claim, then evidence (catalog challenger, fused)

- **THESIS:** every privacy claim is immediately followed by **the real interface proving it**:
  "Your name is never stored readably" sits next to the actual stored record. It refuses
  feature-card marketing.
- **OWN-WORLD:** one fine neutral scale from near-white to near-black and **one olive-lime
  accent** used a handful of times per screen. Proof panels sit on soft radial grounds. Type is
  **Onest** at two weights (500/700, sentence case), with **JetBrains Mono** for data and
  **Hind Siliguri** for Bangla. Primary buttons are solid near-black, secondary ones hairline
  outline. A 12px radius everywhere.
- **STORY:** the student scrolls through paired claims and proofs, understands exactly what is
  protected, and files a complaint with confidence.
- **FIRST VIEWPORT:** a left-aligned headline, a 20-word subline, a "File a complaint" button,
  and a live proof panel showing one sample stored record (ciphertext + MAC ✓). On phone, the
  panel stacks under the copy.
- **Honest risk:** the closest of the four to a standard app look, so its craft has to carry it.

## D. "Board": community boards, Reddit-style (pinned by Rafi)

> **Chosen as the final design by Rafi, 2026-12-24.** Post titles and text sit on the same gradient inset
> panel as the Vault inspector (`.d-inset`).
>
> **Restyled 2026-12-24.** Rafi asked for D in the style of C, then "only the variants of black
> and white". D keeps its boards, Me too, threads, status track and themes, and takes C's type (Onest,
> JetBrains Mono, Hind Siliguri for Bangla), hairline 12px cards, solid/outline buttons and radial proof
> ground. There is **no hue at all**: C's lime and red are left out too. Status is shown by icon, fill and
> label, and a tampered record by a solid inverted block. The colours and fonts described below are
> superseded. The cobalt version is saved in `docs/archive/design-d-cobalt-2026-12-13.tar.gz`.
>
> **Reworked 2026-12-13** from Rafi's real Reddit screenshots (`.impeccable/ref/reddit-desktop-*.jpg`).
> The first version was built from memory and has been superseded. It now uses current Reddit's
> layout grammar: borderless posts split by dividers, a horizontal vote pill, a centered pill
> search, a collapsible sidebar and a grey "Your complaints" panel. It is neutral grey with Reddit
> Sans. There is no Reddit logo, orange, "r/" or downvote. The phone layout is still unverified,
> because no phone screenshot exists yet. The notes below are the original brief.

- **THESIS:** complaints are **public, anonymous threads** on topic boards, and other students
  press **"Me too"** instead of liking. Shared problems rise, so admins see what affects the
  most people. It refuses the private ticket that nobody else ever sees.
- **OWN-WORLD:** the feed grammar students already know: boards (`b/Facilities`,
  `b/Academics`, `b/Transport`, `b/Safety`, `b/Fees & Admin`, `b/Cafeteria`, `b/IT & Wi-Fi`),
  vote rail, status flair, an "Official response" flair for admins, threaded replies, and
  Hot / New / Resolved sorting. A light slate neutral and one **cobalt** accent. **No Reddit
  orange, no mascot, no Reddit names or logos.** Type is **Geist** + **Geist Mono**, with
  **Hind Siliguri** for Bangla. An 8px radius on cards, pill buttons.
- **STORY:** the student finds their problem already posted, adds a "Me too", or posts their
  own. They trust the board because every post's vault is one tap away.
- **FIRST VIEWPORT:** on phone, a top bar with a board switcher, a sort row, and the feed, plus a
  floating "New complaint" button and a bottom tab bar. On desktop, three columns: boards left,
  feed center, about-and-status right.
- **Honest risk:** a public feed raises moderation and pile-on questions. It also needs a
  **product decision**: are complaints public to all students, or private to admins? A and C
  assume private by default, and D assumes public.

---

Remaining in the re-roll pool: a campus guide map (areas as flat colour lobes). The challengers
dropped: a black-and-white data-strobe field (reads as a hacker toy, which PRODUCT.md rules
out), a mascot catalog (cute, ruled out), and a dance-notation score (obscure for the task).
