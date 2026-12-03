import Navbar from "@/components/shared/Navbar";
import Footer from "@/components/shared/Footer";
import MobileBottomNav from "@/components/shared/MobileBottomNav";
import PwaInstallButton from "@/components/shared/PwaInstallButton";
import ScrollToTop from "@/components/shared/ScrollToTop";
import { getSharedBrands, getSharedCategories, getSharedStores } from "@/lib/catalog";
import { ProductDataProvider } from "@/lib/product-data-context";
import { headers } from "next/headers";
import { isMerchantRequest } from "@/lib/merchantHost";

export const dynamic = "force-dynamic";

export default async function PublicLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const requestHeaders = await headers();
  if (isMerchantRequest(requestHeaders)) {
    return <div className="min-h-screen bg-(--color-bg)">{children}</div>;
  }

  const [categories, brands, stores] = await Promise.all([
    getSharedCategories(),
    getSharedBrands(),
    getSharedStores(),
  ]);

  return (
    <div>
      <div className="merchant-customer-chrome"><Navbar categories={categories} brands={brands} stores={stores} /></div>
      <ProductDataProvider categories={categories} brands={brands}>
        <main className="pb-16 xl:pb-0">{children}</main>
      </ProductDataProvider>
      <div className="merchant-customer-chrome"><Footer /><MobileBottomNav /><PwaInstallButton /><ScrollToTop /></div>
    </div>
  );
}
