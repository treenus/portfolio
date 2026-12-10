import { SectionCard, SectionHeading } from "@/components/section"

export function ContactSection() {
  return (
    <>
      <SectionHeading id="contact-heading">Contact Me</SectionHeading>

      <SectionCard>
        <div className="space-y-6 p-6 text-center text-base/snug text-foreground/80">
          <p>Feel free to reach out to me through linkedin or email!</p>
          <p>
            Email:{" "}
            <a
              href="mailto:barslan008@gmail.com"
              className="font-medium text-foreground underline decoration-from-font underline-offset-4 transition-opacity hover:opacity-70"
            >
              barslan008@gmail.com
            </a>
          </p>
          <p>
            <a
              href="https://www.linkedin.com/in/burakarslan1/"
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-foreground underline decoration-from-font underline-offset-4 transition-opacity hover:opacity-70"
            >
              Connect with me on LinkedIn!
            </a>
          </p>
        </div>
      </SectionCard>
    </>
  )
}