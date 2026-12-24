import Masthead from "../_components/Masthead";
import Nav from "../_components/Nav";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Masthead />
      <div className="wrap shell">
        <Nav />
        <main className="main">{children}</main>
      </div>
    </>
  );
}
