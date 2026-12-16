import Link from "next/link";

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="footer-inner">
        <span>© {new Date().getFullYear()} Inkwell — sample content is fictional and labeled.</span>
        <nav aria-label="Legal">
          <Link href="/publications">Publications</Link>
          <Link href="/legal/terms">Terms</Link>
          <Link href="/legal/privacy">Privacy</Link>
          <Link href="/legal/rules">Community rules</Link>
          <Link href="/legal/copyright">Copyright</Link>
        </nav>
      </div>
    </footer>
  );
}
