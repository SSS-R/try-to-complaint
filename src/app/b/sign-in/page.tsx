import Link from "next/link";
import Masthead from "../_components/Masthead";
import SignInForm from "./SignInForm";

export const metadata = { title: "Sign in | Try To Complaint" };

export default function SignIn() {
  return (
    <>
      <Masthead />
      <main className="wrap main">
        <div className="folio">
          <div className="col1 stack" style={{ maxWidth: "30rem" }}>
            <SignInForm />
            <p><Link href="/b">Back to the start</Link></p>
          </div>
          <aside className="app note col2 r1">
            <p className="sc">Two steps, every time</p>
            <p className="soft">First your username and password. Then a 6-digit code from your authenticator app. Sample data: any input works here.</p>
          </aside>
        </div>
      </main>
    </>
  );
}
