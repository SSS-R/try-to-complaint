# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Next.js 16 (App Router) + TypeScript, Tailwind CSS v4, PostgreSQL + Drizzle. Chosen by the
group on 2026-12-13 because from-scratch hashing is ~145× faster in JS than in pure Python
(see FINDINGS.md). It will be self-hosted on the home server `noah` after the course demo.
The full technical design is in docs/ARCHITECTURE.md.

## Users

- **Students at BRAC University (BRACU)**, for now only them. They are mostly **on a phone**,
  often between classes, and are raising something that bothers them: facilities, a course,
  harassment, administration. They need to say it safely, without being identified, and to see
  that someone is acting on it.
- **Admins (moderators):** review complaints, change their status, respond, manage users, and
  rotate encryption keys. Mostly at a laptop.
- **Secondary audience, for the demo:** the CSE447 course teacher. They grade whether the crypto
  requirements are visibly and verifiably met.

## Product Purpose

An anonymous complaint portal where every piece of user data is encrypted with hand-written
asymmetric crypto (RSA-OAEP and EC-ElGamal), so not even a database leak can tie a complaint to
a student. Success: a student files a complaint in a few minutes on a phone, trusts that it is
anonymous, and can follow its status until it is resolved.

## Positioning

The privacy is provable, not promised. Every record can be inspected as it is actually stored:
ciphertext, key version and integrity check. No author can be revealed, by design, even by
admins.

## Operating Context

- Students file and track complaints from phones on campus networks and need a fully usable
  responsive layout on laptops too.
- Login is always two-step: password plus an authenticator-app code (TOTP). Registration
  includes 2FA enrolment and recovery codes.
- Admins work in a queue: filter by status and category, respond, and change status
  (Submitted, Under review, Resolved, Rejected).
- Course demo: live walkthrough plus viva questions, including tampering with a database row to
  show the MAC check failing.

## Capabilities and Constraints

- Every encryption algorithm is written from scratch. Framework or library crypto is banned
  (course rule).
- Only asymmetric encryption is allowed: RSA for user info, ECC (EC-ElGamal) for complaint
  content. HMAC for integrity. Passwords use salted PBKDF2.
- RBAC: student vs admin.
- Open: whether registration requires a BRACU email address; who the admins on the live site
  are.

## Brand Commitments

- Name: **Try To Complaint**. Keep it as is (confirmed 2026-12-13).
- **Unofficial.** It must not use BRAC University's logo, crest, colours or name in any way
  that implies an official university service. A plain "for BRACU students" is fine.
- Must **not** feel like: a bureaucratic government form, a hacker/crypto toy, or something
  cute or childish (confirmed 2026-12-13).

## Evidence on Hand

None yet. No real complaints, users, statistics or testimonials exist. Any sample content is
mock and must be labelled as such. Never invent usage numbers.

## Product Principles

1. Anonymity is absolute. Nothing in the UI may hint at who wrote a complaint.
2. Show, don't claim: security is demonstrated through what is actually stored.
3. A distressed student on a phone must be able to finish without confusion.
4. Serious but humane: the product respects the problem without dramatising it.

## Accessibility & Inclusion

WCAG 2.2 AA. Mobile-first and fully responsive. Respect reduced motion. Complaint text may be
written in English or Bangla, so fonts must support Bengali script.
