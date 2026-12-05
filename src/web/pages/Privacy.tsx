import { ArrowLeft01Icon, Shield01Icon } from "@hugeicons/core-free-icons";
import { Link } from "react-router";
import { Icon } from "../components/Icon";
import { useCurrentEvent } from "../lib/events";

export function Privacy() {
  const { data: event } = useCurrentEvent();
  const partnerName = event?.partnerSignup?.name;

  return (
    <div className="min-h-[calc(100dvh-5rem)] bg-surface py-8 sm:py-14">
      <div className="mx-auto max-w-3xl px-4 sm:px-6">
        <div className="mb-4">
          <Link to="/" className="inline-flex min-h-11 items-center gap-1.5 text-sm font-bold text-ink hover:text-link">
            <Icon icon={ArrowLeft01Icon} size={17} />
            <span>Back to {event?.name ?? "GDG Builds"}</span>
          </Link>
        </div>

        <article className="panel space-y-7 p-5 sm:p-10" aria-labelledby="privacy-heading">
          <header className="space-y-3 border-b-2 border-ink/10 pb-6">
            <span className="inline-flex items-center gap-1.5 border-2 border-ink bg-pastel-green px-3 py-1 font-mono text-xs font-bold tracking-wider uppercase">
              <Icon icon={Shield01Icon} size={15} />
              <span>GDG on Campus OAU</span>
            </span>
            <h1 id="privacy-heading" className="text-3xl font-bold tracking-tight sm:text-4xl">
              Privacy Policy
            </h1>
            <p className="text-sm font-medium text-ink-muted">
              GDG Builds ({event?.name ?? "Hackathons"}) • Last updated December 2026
            </p>
          </header>

          <div className="space-y-6 text-sm leading-relaxed text-ink/90 sm:text-base">
            <section className="space-y-2">
              <h2 className="text-lg font-bold text-ink sm:text-xl">1. Who runs this site</h2>
              <p>
                GDG Builds (<strong>build.gdgoau.com</strong>) is operated by{" "}
                <strong>Google Developer Group on Campus, Obafemi Awolowo University (GDG on Campus OAU)</strong>, an independent,
                student-led developer community at Obafemi Awolowo University, Ile-Ife, Osun State, Nigeria. This policy explains how we
                handle your personal data in line with the <strong>Nigeria Data Protection Act (NDPA) 2023</strong>.
              </p>
              <p className="text-sm text-ink-muted">
                Google Developer Groups on Campus is supported by Google for Developers, but this chapter is student-led and independent.
                Neither Google LLC nor Obafemi Awolowo University controls or is responsible for event data handled on this site.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="text-lg font-bold text-ink sm:text-xl">2. Information we collect</h2>
              <p>We only collect what is needed to run the hackathon, verify eligibility, form teams, and judge projects:</p>
              <ul className="list-disc space-y-2 pl-5">
                <li>
                  <strong>Google sign-in details:</strong> Your Google display name, email address, and profile photo via Google OAuth so
                  nobody can register in your name. We never see or store your Google password.
                </li>
                <li>
                  <strong>Registration details:</strong> Your full name, phone number (WhatsApp preferred, for hackathon announcements
                  and judging updates), and the email address you used to sign up on the event partner&apos;s platform.
                </li>
                <li>
                  <strong>Account verification screenshot:</strong> The screenshot showing your{" "}
                  {partnerName ? `${partnerName} ` : "partner "}account signup. Images are compressed in your browser first, checked by
                  file bytes on our server, and stored in a <strong>private</strong> bucket accessible only to authorized event
                  organizers.
                </li>
                <li>
                  <strong>Team and project submissions:</strong> Your team name, teammate list, project title, answers to the submission
                  questions, live project link, project demo link, optional GitHub repository link, and project screenshot.
                </li>
                <li>
                  <strong>Essential cookies and security logs:</strong> A session cookie to keep you signed in, plus basic request and
                  audit logs (without passwords or private tokens) to prevent abuse and keep organizer reviews accountable.
                </li>
              </ul>
            </section>

            <section className="space-y-2">
              <h2 className="text-lg font-bold text-ink sm:text-xl">3. How we use your information</h2>
              <ul className="list-disc space-y-2 pl-5">
                <li>Register you for the hackathon and manage team invites and team size checks.</li>
                <li>Verify partner account signups and working API integrations during judging.</li>
                <li>Share important event schedules, session links, submission reminders, and winner announcements.</li>
                <li>Review submitted projects, coordinate judging, and disburse cash prizes or event merch to winners.</li>
                <li>
                  Highlight submitted and winning project titles, public demo links, and project screenshots in GDG OAU and event recap
                  materials. We never publish your private phone number, private signup screenshot, or private email address.
                </li>
              </ul>
            </section>

            <section className="space-y-2">
              <h2 className="text-lg font-bold text-ink sm:text-xl">4. Sharing and third-party services</h2>
              <p>
                <strong>We do not sell or rent your personal data.</strong> Your information is shared only in these narrow cases:
              </p>
              <ul className="list-disc space-y-2 pl-5">
                <li>
                  <strong>Event partners and judges:</strong> Where a hackathon has an official partner
                  {partnerName ? ` (such as ${partnerName})` : ""}, we share relevant registration or submission details only with your
                  consent and strictly for event administration, API activation verification, prize disbursement, and consented developer
                  community onboarding.
                </li>
                <li>
                  <strong>Infrastructure providers:</strong> This site runs on Cloudflare (Workers, D1 database, and private R2 storage)
                  and uses Google OAuth for sign-in.
                </li>
              </ul>
            </section>

            <section className="space-y-2">
              <h2 className="text-lg font-bold text-ink sm:text-xl">5. Ideas and project ownership</h2>
              <p>
                Your team keeps ownership of the source code you write for the hackathon. However,{" "}
                <strong>hackathon ideas and concepts are not confidential or exclusive</strong>. By participating and sharing your
                project, you understand and agree that the event provider{partnerName ? ` (${partnerName})` : ""}, GDG on Campus OAU,
                judges, other participants, or anyone else may independently build, adapt, or use similar ideas, features, or concepts
                without restriction or compensation.
              </p>
              <p>
                By submitting a project, you also give GDG on Campus OAU and the event partner permission to display your project title,
                public demo links, screenshots, and short summary in event showcases and recaps.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="text-lg font-bold text-ink sm:text-xl">6. Security and retention</h2>
              <p>
                All connections use HTTPS, staff actions are protected by role-based permissions and logged in an append-only audit log,
                and uploaded screenshots stay in private storage rather than public links. We keep registration records only for as long
                as needed to complete judging, prize payout, and post-event reporting, after which private verification screenshots and
                contact records are deleted on schedule or upon request.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="text-lg font-bold text-ink sm:text-xl">7. Your rights under the NDPA 2023</h2>
              <p>Under the Nigeria Data Protection Act 2023, you have the right to:</p>
              <ul className="list-disc space-y-1.5 pl-5">
                <li>Ask what personal data we hold about you.</li>
                <li>Request correction of inaccurate or incomplete details.</li>
                <li>Withdraw consent or request deletion of your account, registration details, or uploaded screenshots.</li>
              </ul>
            </section>

            <section className="space-y-2 border-t-2 border-ink/10 pt-5">
              <h2 className="text-lg font-bold text-ink sm:text-xl">8. Contact us</h2>
              <p>
                For privacy questions or data deletion requests, email{" "}
                <a href="mailto:info@gdgoau.com" className="font-bold text-link underline underline-offset-4 hover:text-ink">
                  info@gdgoau.com
                </a>{" "}
                or reach out through{" "}
                <a
                  href="https://gdgoau.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-bold text-link underline underline-offset-4 hover:text-ink"
                >
                  gdgoau.com
                </a>
                .
              </p>
            </section>
          </div>
        </article>
      </div>
    </div>
  );
}
