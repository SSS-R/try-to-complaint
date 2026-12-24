import { connection } from "next/server";
import { keyring } from "@/kms/keys";

// Key distribution: the public halves, for anyone who wants to encrypt to the site or check a fingerprint.
export async function GET() {
  await connection();
  const { rows } = await keyring();
  return Response.json(rows.filter((r) => r.publicKey && r.status === "active").map((r) => ({
    purpose: r.purpose, algorithm: r.purpose === "details" ? "RSA-OAEP 2048, SHA-256, e=65537" : "EC-ElGamal P-256", version: r.version, fingerprint: r.fingerprint, publicKey: r.publicKey,
  })));
}
