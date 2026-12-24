// How a post belongs to someone without saying who.
// Every account has a random author secret. A post carries HMAC(author secret, something about that post), so:
//   - its author can recognise it, because their own session can work out the same value;
//   - two posts by one person look unrelated;
//   - nobody else can work it out, not even with the whole database and all of the site's keys, because the
//     secret is encrypted under a key made from the password (users) or from the session cookie (sessions).
import { b64, concat, equal, unb64, utf8 } from "../crypto/bytes.ts";
import { random } from "../crypto/drbg.ts";
import { decrypt, encryptor, privateFrom, publicPoint } from "../crypto/elgamal.ts";
import { hmac, hmacKey, hmacWith, type HmacKey } from "../crypto/hmac.ts";

// Whoever is looking at the site. `author` is their author secret, ready to use.
export type Reader = { id: number; admin: boolean; author: HmacKey };

export const newAuthorSecret = () => random(30); // one ElGamal chunk
export const authorKey = (secret: Uint8Array) => hmacKey(secret);

const tag = (me: Reader, about: string) => b64(hmacWith(me.author, utf8(about)));

export function signAuthor(me: Reader) {
  const nonce = b64(random(12));
  return `${nonce}.${tag(me, `author ${nonce}`)}`;
}
export function wroteIt(me: Reader, authorTag: string) {
  const [nonce, value] = authorTag.split(".");
  return equal(unb64(value ?? ""), unb64(tag(me, `author ${nonce}`)));
}
// Once per student per thing: the same student always gets the same tag.
export const meTooTag = (me: Reader, complaintId: number) => tag(me, `me too ${complaintId}`);
export const reportTag = (me: Reader, complaintId: number, replyId: number | null) => tag(me, `report ${complaintId} ${replyId}`);

// Locks the author secret with a key pair made from other secret bytes. ElGamal, like everything else here.
const pairFrom = (secret: Uint8Array) => privateFrom(concat(hmac(secret, utf8("author lock 1")), hmac(secret, utf8("author lock 2"))));
export const lockAuthor = (secret: Uint8Array, by: Uint8Array) => b64(encryptor(publicPoint(pairFrom(by)))(secret));
export const unlockAuthor = (locked: string, by: Uint8Array) => decrypt(pairFrom(by), unb64(locked));
