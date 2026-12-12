import type { Metadata } from "next";
import LegalPage from "@/components/LegalPage";

export const metadata: Metadata = { title: "Privacy Policy" };

export default function PrivacyPage() {
  return (
    <LegalPage title="Privacy Policy">
      <p>
        This draft explains what data Inkwell collects, why, and the choices
        you have. Final wording depends on the analytics, email, and hosting
        providers chosen before launch.
      </p>
      <h2>Data we collect</h2>
      <p>
        Account data (name, email, profile), content you publish, reading and
        engagement activity (follows, claps, bookmarks, highlights, reading
        history), and technical data such as device, log, and cookie
        information needed to operate and secure the service.
      </p>
      <h2>How we use it</h2>
      <p>
        To provide the service, personalise feeds, send notifications you ask
        for, prevent abuse, measure aggregate usage, and comply with law. We
        do not sell personal data.
      </p>
      <h2>Your choices</h2>
      <p>
        You can edit your profile, control email notifications, export your
        data, and delete your account. Deletion and export tooling must be
        completed and tested before public launch.
      </p>
      <h2>Retention and security</h2>
      <p>
        We keep data only as long as needed for the purposes above, protect it
        with access controls and encryption in transit, and maintain backups
        with a tested restore process.
      </p>
    </LegalPage>
  );
}
