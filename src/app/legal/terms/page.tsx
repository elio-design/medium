import type { Metadata } from "next";
import LegalPage from "@/components/LegalPage";

export const metadata: Metadata = { title: "Terms of Service" };

export default function TermsPage() {
  return (
    <LegalPage title="Terms of Service">
      <p>
        These draft terms describe the agreement between Inkwell and people
        who read or publish on the platform.
      </p>
      <h2>Your account</h2>
      <p>
        You are responsible for activity under your account and for keeping
        your sign-in method secure. You must provide accurate information and
        meet the minimum age required in your jurisdiction.
      </p>
      <h2>Your content</h2>
      <p>
        You keep ownership of stories you publish. By publishing, you grant
        Inkwell a non-exclusive licence to host, display, and distribute that
        content as needed to operate the service, under the licence you
        select for each story.
      </p>
      <h2>Acceptable use</h2>
      <p>
        Do not publish unlawful, deceptive, harassing, or infringing content,
        attempt to disrupt the service, scrape it in ways that burden
        infrastructure, or impersonate others. The community rules describe
        enforcement in more detail.
      </p>
      <h2>Memberships</h2>
      <p>
        Paid memberships are not offered at launch. If introduced, pricing,
        renewal, cancellation, and refund terms will be presented before
        purchase and added to these terms.
      </p>
      <h2>Changes and termination</h2>
      <p>
        We may update these terms and will give reasonable notice of material
        changes. Accounts that violate these terms may be limited or closed,
        with an appeals process described in the community rules.
      </p>
    </LegalPage>
  );
}
