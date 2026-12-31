import type { Metadata } from "next";
import { PlainPage } from "../_components/plain-page";
import { SignUpForm } from "./sign-up-form";

export const metadata: Metadata = { title: "Create an account: Try To Complaint" };

export default function SignUp() {
  return <PlainPage><SignUpForm /></PlainPage>;
}
