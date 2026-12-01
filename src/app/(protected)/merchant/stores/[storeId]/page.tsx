import { redirect } from "next/navigation";
export default function MerchantStoreOverview({ params }: { params: Promise<{ storeId: string }> }) { void params; redirect("/merchant"); }
