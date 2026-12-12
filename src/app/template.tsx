/**
 * Route template: remounts on every navigation, so the page-transition
 * animation (globals.css `.page-transition`) plays per route change.
 * Header/footer live in the root layout and stay put. Scroll resets
 * instantly on navigation — see `data-scroll-behavior` in layout.tsx.
 */
export default function Template({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return <div className="page-transition">{children}</div>;
}
