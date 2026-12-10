import { redirect } from "next/navigation"

/**
 * Legacy route kept as a permanent redirect to the matching section of the
 * one-page site.
 *
 * These exist so old links (résumés, messages, whatever was shared) keep
 * working. They can be deleted once the site moves to its own domain and the
 * Netlify subdomain redirect is in place — by then nothing should point here.
 */
export default function ContactPage() {
  redirect("/#contact")
}