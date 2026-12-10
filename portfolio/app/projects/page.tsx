/* Legacy route: the Projects content now lives in the one-page site at
   `/#projects`, in `components/sections/projects-section.tsx`.
   Kept as a redirect so older links keep working. */
import { redirect } from "next/navigation"

export default function ProjectsPage() {
  redirect("/#projects")
}