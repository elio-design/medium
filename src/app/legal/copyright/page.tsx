import type { Metadata } from "next";
import LegalPage from "@/components/LegalPage";

export const metadata: Metadata = { title: "Copyright & Takedown" };

export default function CopyrightPage() {
  return (
    <LegalPage title="Copyright & Takedown">
      <p>
        Writers keep ownership of their work and choose a licence per story.
        Do not publish material you do not have the right to share.
      </p>
      <h2>Reporting infringement</h2>
      <p>
        If you believe content on Inkwell infringes your copyright, send a
        notice identifying the work, the allegedly infringing material and its
        URL, your contact details, and a good-faith statement. A monitored
        contact address must be published here before launch, and the process
        adapted to the law of the operating jurisdiction (for example, DMCA
        procedures in the United States).
      </p>
      <h2>Counter-notices and repeat infringers</h2>
      <p>
        Authors may dispute a takedown through a counter-notice process.
        Accounts that repeatedly infringe will be closed.
      </p>
    </LegalPage>
  );
}
