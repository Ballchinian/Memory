import type { ReactNode } from "react";
import { PageHeading } from "~/components/page-heading";
import "./account-page.css";

type AccountPageProps = {
  heading: string;
  links: ReactNode;
  children: ReactNode;
};

export function AccountPage({ heading, links, children }: AccountPageProps) {
  return (
    <>
      <PageHeading>{heading}</PageHeading>
      {children}
      <div className="account-links">{links}</div>
    </>
  );
}
