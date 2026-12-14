"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  HomeIcon,
  LibraryIcon,
  ProfileIcon,
  SearchIcon,
  WriteIcon,
} from "./Icons";

const ITEMS = [
  { href: "/home", label: "Home", Icon: HomeIcon, match: ["/home", "/"] },
  { href: "/search", label: "Search", Icon: SearchIcon, match: ["/search", "/topic"] },
  { href: "/write", label: "Write", Icon: WriteIcon, match: ["/write"] },
  { href: "/library", label: "Library", Icon: LibraryIcon, match: ["/library"] },
  { href: "/settings", label: "Profile", Icon: ProfileIcon, match: ["/settings", "/author", "/signin"] },
];

/** Mobile bottom tab bar (<768px via CSS). Desktop uses the header. */
export default function BottomNav() {
  const pathname = usePathname() ?? "/";
  return (
    <nav className="bottom-nav" aria-label="Primary mobile">
      {ITEMS.map(({ href, label, Icon, match }) => {
        const active = match.some(
          (prefix) => pathname === prefix || (prefix !== "/" && pathname.startsWith(`${prefix}/`)),
        );
        return (
          <Link
            key={href}
            href={href}
            className={`bottom-nav-item${active ? " active" : ""}`}
            aria-current={active ? "page" : undefined}
            aria-label={label}
          >
            <Icon size={24} filled={active} />
            <span>{label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
