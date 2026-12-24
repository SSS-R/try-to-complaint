import { requireAdmin } from "@/auth/current-user";
import { getKeys } from "@/domain/admin";
import type { KeyPurpose } from "@/domain/boards";
import { shortDate } from "@/domain/time";
import { AdminShell } from "../../_components/admin-shell";
import { ConfirmButton, RunButton } from "../../_components/confirm";
import { plural } from "../../_components/util";
import { finishRotation, rotateKey } from "../actions";

const ABOUT: Record<KeyPurpose, { name: string; algorithm: string; text: string }> = {
  details: { name: "User details", algorithm: "RSA-OAEP, 2048 bits", text: "Usernames, emails, phones, departments and authenticator secrets." },
  content: { name: "Written text", algorithm: "EC-ElGamal, P-256", text: "Complaints, replies, status notes and reports." },
  seal: { name: "Integrity seal", algorithm: "HMAC-SHA256", text: "The MAC on every protected row." },
  lookup: { name: "Lookup", algorithm: "HMAC-SHA256", text: "Finds an account by username without storing it readably. It can't be rotated, because recovery codes depend on it." },
};
const STATUS = { active: "Active", retiring: "Retiring", retired: "Retired" };

export default async function Keys() {
  await requireAdmin();
  const all = await getKeys();
  return (
    <AdminShell tab="keys" title="Keys">
      <p className="d-muted">Private keys are stored encrypted under a master key that is not in the database. Rotating makes a new key and moves every record onto it.</p>
      <ul className="d-stack">
        {all.map(({ purpose, waiting, versions }) => (
          <li key={purpose} className="d-panel">
            <div><h2 className="d-ph2">{ABOUT[purpose].name}</h2><p className="d-note">{ABOUT[purpose].algorithm}</p></div>
            <p className="d-muted">{ABOUT[purpose].text}</p>
            <ul className="d-inset">
              {versions.map((v) => (
                <li key={v.version} className="d-keyrow">
                  <strong>Version {v.version}</strong><span className="d-flair">{STATUS[v.status]}</span>
                  <span className="d-mono">{v.fingerprint}</span><span className="d-note">{shortDate(v.created)}</span>
                </li>
              ))}
            </ul>
            {waiting > 0 && <p className="d-note">{plural(waiting, "record is", "records are")} still on an older key. A record that failed its integrity check is never moved.</p>}
            {purpose !== "lookup" && (
              <div className="d-row">
                <ConfirmButton label="Rotate" title={`Rotate the ${ABOUT[purpose].name.toLowerCase()} key?`} text="Every record it protects is processed again, which can take a while. Nobody is signed out." go="Rotate" run={rotateKey.bind(null, purpose)} />
                {waiting > 0 && <RunButton label="Move the rest" run={finishRotation.bind(null, purpose)} />}
              </div>
            )}
          </li>
        ))}
      </ul>
    </AdminShell>
  );
}

export const instant = false;
