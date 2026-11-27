import { SiteFooter, SiteHeader } from "@/components/layout/SiteHeader";
import { NotFoundContent } from "@/components/layout/NotFoundContent";

/**
 * Okända adresser och notFound() utanför (public) renderas bara inuti
 * rotlayouten, så header och footer läggs på här.
 */
export default function NotFound() {
  return (
    <>
      <SiteHeader />
      <main className="flex-1">
        <NotFoundContent />
      </main>
      <SiteFooter />
    </>
  );
}
