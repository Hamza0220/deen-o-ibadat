import { redirect } from "next/navigation";

/** The Qaida tutor lives in Noor World, where children learn to read; old links and bookmarks land there. */
export default function QaidaRedirect() {
  redirect("/kids/qaida");
}
