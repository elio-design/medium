export default function LegalPage({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="page page-narrow">
      <h1>{title}</h1>
      <div className="draft-banner" role="note">
        <strong>Draft — needs legal review.</strong> This page is a structural
        placeholder for the production platform. It is not legal advice and
        must be reviewed by qualified counsel for your jurisdiction before
        public launch.
      </div>
      <div className="legal-body">{children}</div>
    </div>
  );
}
