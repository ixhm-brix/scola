// Redirect handled by middleware. This page is a fallback.
import { redirect } from "next/navigation";

export default function Page() {
  redirect("/login");
}
