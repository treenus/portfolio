/* Legacy route: the About content now lives in the one-page site at `/#about`.
   Kept as a redirect so older links keep working. */
import { redirect } from "next/navigation"

export default function AboutPage() {
  redirect("/#about")
}