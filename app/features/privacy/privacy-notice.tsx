import type { ReactNode } from "react";
import { PageHeading } from "~/components/page-heading";
import "./privacy-notice.css";

type PrivacyNoticeProps = { owner: { name: string; email: string } };

export function PrivacyNotice({ owner }: PrivacyNoticeProps) {
  const contact = <a href={`mailto:${owner.email}`}>{owner.email}</a>;
  return (
    <>
      <PageHeading>Privacy</PageHeading>
      <p>
        {owner.name} runs this site and is responsible for your data. Write to{" "}
        {contact} about anything on this page.
      </p>
      <Section title="What is kept">
        <ul className="privacy-list">
          <li>
            Your name, email address, time zone and target recall. Your password
            is only kept scrambled, so nobody can read it.
          </li>
          <li>
            Your topics and cards, including earlier wordings and ones you
            delete.
          </li>
          <li>
            Each review: what you typed, how you rated it, when, and how long it
            took.
          </li>
          <li>
            The internet address and browser behind each sign-in, and for a
            short time the address behind repeated tries.
          </li>
        </ul>
      </Section>
      <Section title="What it is for">
        <p>
          Your account, cards and reviews are needed to run the site for you.
          Sign-in details protect accounts from being broken into, which is a
          legitimate interest. Nothing is sold, used for adverts or used to
          track you.
        </p>
      </Section>
      <Section title="Who else handles it">
        <ul className="privacy-list">
          <li>Railway runs the server and the database, in the Netherlands.</li>
          <li>
            Resend delivers the emails, so it sees your address and keeps its
            own record of what it sent.
          </li>
          <li>
            Have I Been Pwned checks new passwords against known leaks. It gets
            a few characters of a scrambled copy, never the password or who you
            are.
          </li>
        </ul>
        <p>
          Railway and Resend are American companies, so some data may be handled
          in the United States.
        </p>
      </Section>
      <Section title="Cookies">
        <p>One cookie, which keeps you signed in. There are no others.</p>
      </Section>
      <KeepingAndRights contact={contact} />
    </>
  );
}

function KeepingAndRights({ contact }: { contact: ReactNode }) {
  return (
    <>
      <Section title="How long it is kept">
        <p>
          Until you delete your account, in Settings. That removes everything
          above at once. Backups of the database keep a copy for up to three
          months.
        </p>
      </Section>
      <Section title="Your rights">
        <p>
          You can ask for a copy of your data, or for it to be corrected,
          deleted or no longer used. Write to {contact}. If the answer doesn't
          help, you can complain to the{" "}
          <a href="https://ico.org.uk/make-a-complaint/">
            Information Commissioner's Office
          </a>
          .
        </p>
      </Section>
    </>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="privacy-section">
      <h2>{title}</h2>
      {children}
    </section>
  );
}
