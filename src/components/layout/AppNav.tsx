"use client";

import Link, { useLinkStatus } from "next/link";
import { usePathname } from "next/navigation";
import { NavIcon, type NavIconKey } from "@/components/layout/NavIcon";
import { cn } from "@/lib/utils";

/**
 * Sitter inuti <Link> så useLinkStatus ser navigeringen. Länken markeras direkt
 * vid klick — annars ser desktop-navet dött ut tills servern svarat.
 */
function NavItemBody({
  label,
  icon,
  active,
}: {
  label: string;
  icon?: NavIconKey;
  active: boolean;
}) {
  const { pending } = useLinkStatus();

  return (
    <span
      className={cn(
        "flex items-center gap-2 rounded-[8px] px-3.5 py-2 transition-colors duration-100",
        active || pending
          ? "bg-[#26272e] text-[#E6EAF2]"
          : "bg-transparent text-[#8A94AB] group-hover:bg-[#26272e] group-hover:text-[#E6EAF2]"
      )}
    >
      {icon ? (
        <NavIcon
          name={icon}
          className={cn("size-4 shrink-0", active || pending ? "text-text" : "text-[#5D6883]")}
        />
      ) : null}
      {label}
    </span>
  );
}

export function AppNav({
  items,
  label,
}: {
  items: { href: string; label: string; icon?: NavIconKey }[];
  /** Skärmläsarnamn på menyn. */
  label: string;
}) {
  const pathname = usePathname();

  return (
    <nav aria-label={label} className="flex flex-1 gap-0.5 overflow-x-auto sb-scroll">
      {items.map((item) => {
        const active =
          pathname === item.href || pathname.startsWith(item.href + "/");
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className="group whitespace-nowrap text-[14px] font-semibold no-underline hover:no-underline"
          >
            <NavItemBody label={item.label} icon={item.icon} active={active} />
          </Link>
        );
      })}
    </nav>
  );
}
