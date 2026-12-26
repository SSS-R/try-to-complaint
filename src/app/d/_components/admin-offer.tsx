import { currentUser } from "@/auth/current-user";
import { getOffer } from "@/domain/votes";
import { answerAdminOffer } from "../actions";
import { ConfirmButton } from "./confirm";

// In a student's inbox, while the admins want to make them one.
export async function AdminOffer() {
  const me = await currentUser();
  const offer = me.admin ? null : await getOffer(me.id);
  if (!offer) return null;
  return (
    <section className="d-fill d-panel d-offer" aria-labelledby="offer-h">
      <h2 id="offer-h" className="d-ph2">{offer.accepted ? "You agreed to become an admin" : "The admins want to make you an admin"}</h2>
      <p>{offer.accepted
        ? "Now every admin has to say yes. If they do, you're signed out once and come back as an admin."
        : "You would answer complaints, change their status and hide posts. You could no longer post, press Me too, or edit and withdraw the complaints you already have. Those stay up."}</p>
      <p className="d-note">Closes {offer.closes}.</p>
      <div className="d-row">
        {!offer.accepted && <ConfirmButton label="Accept" className="d-btn d-btn-primary" title="Become an admin?" text="Your complaints stay up without your name, but you can't edit or withdraw them as an admin." go="Accept" run={answerAdminOffer.bind(null, true)} />}
        <ConfirmButton label={offer.accepted ? "Change my mind" : "No thanks"} className="d-btn" title="Stay a student?" text="This ends the vote. The admins can ask you again." go="Stay a student" run={answerAdminOffer.bind(null, false)} />
      </div>
    </section>
  );
}
