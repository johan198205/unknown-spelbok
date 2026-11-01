import Link from "next/link";
import { cn } from "@/lib/utils";

/**
 * Delade delar för alla topplistor — stora listan på /topplista, de mindre
 * listorna under den och startsidans lista. Samma rad, samma hover och
 * samma namnlänk överallt.
 */

/**
 * Hela raden länkar till spelboken via ett osynligt lager, så att spelarens
 * namn och avatar ovanpå kan länka till profilen (länkar får inte nästlas).
 * Hover ger hela raden en diskret grå bakgrund. Rader utan länk (äldre
 * spelböcker utan slug) renderas som vanliga block.
 */
export function ToplistRow({
  href,
  ariaLabel,
  className,
  children,
}: {
  href: string | null | undefined;
  ariaLabel: string;
  className: string;
  children: React.ReactNode;
}) {
  if (!href) return <div className={className}>{children}</div>;
  return (
    <div className={cn("relative transition-colors hover:bg-panel-2", className)}>
      <Link href={href} aria-label={ariaLabel} className="absolute inset-0" />
      {children}
    </div>
  );
}

/** Spelarens namn: grått, vitt med vit understrykning vid hover. */
export function OwnerLink({
  href,
  children,
  className,
}: {
  href: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <Link
      href={href}
      className={cn(
        "relative z-[1] text-muted no-underline decoration-text hover:text-text hover:underline",
        className
      )}
    >
      {children}
    </Link>
  );
}

/** Avatar eller annat klickbart ovanpå radens länklager. */
export function AboveRowLink({
  href,
  ariaLabel,
  children,
}: {
  href: string;
  ariaLabel: string;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      aria-label={ariaLabel}
      className="relative z-[1] shrink-0 no-underline hover:no-underline"
    >
      {children}
    </Link>
  );
}
