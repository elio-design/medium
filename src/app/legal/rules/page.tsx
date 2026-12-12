import type { Metadata } from "next";
import LegalPage from "@/components/LegalPage";

export const metadata: Metadata = { title: "Community Rules" };

export default function RulesPage() {
  return (
    <LegalPage title="Community Rules">
      <p>
        Inkwell works when writers can publish honestly and readers can trust
        what they find. These draft rules set the baseline.
      </p>
      <h2>Be genuine</h2>
      <p>
        Publish your own work, disclose conflicts of interest and AI
        assistance where relevant, and do not impersonate people or
        publications.
      </p>
      <h2>Be respectful</h2>
      <p>
        Critique ideas, not people. Harassment, hate speech, threats, and
        targeted abuse are not allowed, including in responses and highlights.
      </p>
      <h2>No spam or manipulation</h2>
      <p>
        Do not post repetitive promotional content, buy engagement, operate
        undisclosed networks of accounts, or manipulate rankings and
        recommendations.
      </p>
      <h2>Enforcement</h2>
      <p>
        Readers can report stories, responses, and accounts. Moderators may
        limit distribution, remove content, or suspend accounts, with notice
        and an appeal path except where safety or law requires immediate
        action. Moderation staffing and response targets must be defined
        before launch.
      </p>
    </LegalPage>
  );
}
