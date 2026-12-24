import { ME } from "@/mock/data";
import Apparatus from "../../_components/Apparatus";
import ProfileForm from "./ProfileForm";

export const metadata = { title: "Profile | Try To Complaint" };

export default function Profile() {
  return (
    <div className="folio">
      <div className="col1 head"><h1>Profile</h1></div>
      <div className="col1 r2 passage keyed-p" style={{ maxWidth: "36rem" }}>
        <ProfileForm me={{ username: ME.username, email: ME.email, department: ME.department, twoFactor: ME.twoFactor }} />
      </div>
      <Apparatus record={ME.storedProfile} className="col2" title="Profile as stored" />
    </div>
  );
}
