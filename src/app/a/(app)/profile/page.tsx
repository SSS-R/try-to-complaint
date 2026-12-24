import { ME } from "@/mock/data";
import { Vault } from "../../vault";
import { ProfileForm } from "./profile-form";

export default function Profile() {
  return (
    <div className="narrow">
      <h1 className="disp h1">Profile</h1>
      <ProfileForm />
      <section className="block" aria-labelledby="vt">
        <h2 id="vt" className="disp h2">Vault inspector</h2>
        <p className="prose muted">Your profile is stored sealed with RSA-OAEP. Flip the panel to see the record as the database holds it.</p>
        <Vault
          record={ME.storedProfile}
          front={<p className="prose">Username, email and department are readable only here. The database holds the sealed record on the other side.</p>}
        />
        <p className="note">Sample data. The ciphertext is invented, not real encryption output.</p>
      </section>
    </div>
  );
}
