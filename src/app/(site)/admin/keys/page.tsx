import { requireAdmin } from "@/auth/current-user";
import { getKeys } from "@/domain/admin";
import type { KeyPurpose } from "@/domain/boards";
import { shortDate } from "@/domain/time";
import { AdminShell } from "../../_components/admin-shell";
import { ConfirmButton, RunButton } from "../../_components/confirm";
import { plural } from "../../_components/util";
import { finishRotation, rotateKey } from "../actions";

const CARDS: { name: string; algorithm: string; keys: { purpose: KeyPurpose; name: string; text: string }[] }[] = [
  { name: "User details", algorithm: "RSA-OAEP, 2048 bits", keys: [{ purpose: "details", name: "User details", text: "Usernames, emails, phones, departments and authenticator secrets." }] },
  { name: "Written text", algorithm: "ECC, P-256", keys: [{ purpose: "content", name: "Written text", text: "Complaints, replies, status notes and reports." }] },
  // Two separate keys: one may rotate, the other can't.
  { name: "Integrity and lookup", algorithm: "HMAC-SHA256", keys: [
    { purpose: "seal", name: "Integrity seal", text: "The MAC on every protected row." },
    { purpose: "lookup", name: "Lookup", text: "Finds an account by username. It can't be rotated, because recovery codes depend on it." },
  ] },
];
const STATUS = { active: "Active", retiring: "Retiring", retired: "Retired" };

export default async function Keys() {
  await requireAdmin();
  const all = await getKeys();
  return (
    <AdminShell tab="keys" title="Keys">
      <p className="d-muted">Rotating makes a new key and moves every record onto it.</p>
      <ul className="d-stack">
        {CARDS.map((card) => (
          <li key={card.name} className="d-fill d-panel" style={card.keys.length > 1 ? { rowGap: 20 } : undefined}>
            <div><h2 className="d-ph2">{card.name}</h2><p className="d-note">{card.algorithm}</p></div>
            {card.keys.map(({ purpose, name, text }) => {
              const { waiting, versions } = all.find((k) => k.purpose === purpose)!;
              return (
                <div key={purpose} className="d-panel">
                  {card.keys.length > 1 && <h3 className="d-label">{name}</h3>}
                  <p className="d-muted">{text}</p>
                  <ul className="d-stack" style={{ gap: 4 }}>
                    {versions.map((v) => (
                      <li key={v.version} className="d-keyrow">
                        <strong>Version {v.version}</strong><span>{STATUS[v.status]}</span>
                        <span className="d-note d-mono">{v.fingerprint}</span><span className="d-note">{shortDate(v.created)}</span>
                      </li>
                    ))}
                  </ul>
                  {waiting > 0 && <p className="d-note">{plural(waiting, "record is", "records are")} still on an older key. A record that failed its integrity check is never moved.</p>}
                  {purpose !== "lookup" && (
                    <div className="d-row">
                      <ConfirmButton label={card.keys.length > 1 ? "Rotate seal" : "Rotate"} title={`Rotate the ${name.toLowerCase()} key?`} text="Every record it protects is processed again, which can take a while. Nobody is signed out." go="Rotate" run={rotateKey.bind(null, purpose)} />
                      {waiting > 0 && <RunButton label="Move the rest" run={finishRotation.bind(null, purpose)} />}
                    </div>
                  )}
                </div>
              );
            })}
          </li>
        ))}
      </ul>
    </AdminShell>
  );
}

export const instant = false;
