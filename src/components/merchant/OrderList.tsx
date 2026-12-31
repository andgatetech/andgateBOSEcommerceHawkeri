"use client";
import Link from "next/link";
import type { MerchantOrder } from "@/features/merchant/merchantApi";
import { merchantCurrency } from "@/lib/merchantFeedback";
import { useMerchantLocale } from "@/lib/merchantLocale";
import { merchantStatus } from "@/lib/merchantOrderStatus";

type Props = { orders: MerchantOrder[]; storeId: number; selected: number[]; busy: boolean; onToggle: (id: number) => void; onStatus: (id: number, status: string) => void };

export default function OrderList({ orders, storeId, selected, busy, onToggle, onStatus }: Props) {
  const { t, locale } = useMerchantLocale();
  const headers = [t("Select", "বাছাই"), t("Order", "অর্ডার"), t("Status", "অবস্থা"), t("Payment", "পেমেন্ট"), t("Total", "মোট"), t("Date", "তারিখ")];
  const date = (o: MerchantOrder) => o.created_at ? new Date(o.created_at).toLocaleDateString(locale === "bn" ? "bn-BD" : "en-GB", { timeZone: "Asia/Dhaka" }) : "—";
  const select = (o: MerchantOrder) => <input type="checkbox" checked={selected.includes(o.id)} onChange={() => onToggle(o.id)} aria-label={t("Select order", "অর্ডার বাছাই করুন") + " " + o.order_number}/>;
  const actions = (o: MerchantOrder) => <><Link href={`/merchant/stores/${storeId}/orders/${o.id}`} className="font-semibold text-(--color-primary)">{o.order_number}</Link><Link href={`/merchant/stores/${storeId}/orders/${o.id}/courier`} className="ml-3 text-xs font-semibold text-emerald-700">{t("Courier", "কুরিয়ার")}</Link></>;
  const status = (o: MerchantOrder) => <select aria-label={t("Order status", "অর্ডারের অবস্থা") + " " + o.order_number} value={o.status} disabled={busy || !o.allowed_next_statuses?.length} onChange={e => onStatus(o.id, e.target.value)} className="min-h-10 rounded-lg border bg-white px-2 text-sm">
    {[o.status, ...(o.allowed_next_statuses ?? [])].map(s => <option key={s} value={s}>{merchantStatus(s, t)}</option>)}
  </select>;
  return <>
    <div className="hidden overflow-x-auto md:block"><table className="min-w-full text-left text-sm"><thead className="bg-(--color-bg)"><tr>{headers.map(h => <th key={h} scope="col" className="px-4 py-3">{h}</th>)}</tr></thead>
      <tbody className="divide-y">{orders.map(o => <tr key={o.id}>
        <td className="px-4 py-4">{select(o)}</td><td className="px-4 py-4">{actions(o)}</td><td className="px-4 py-4">{status(o)}</td>
        <td className="px-4 py-4">{merchantStatus(o.payment_status ?? "—", t)}</td><td className="px-4 py-4 font-semibold">{merchantCurrency(o.total, locale)}</td><td className="px-4 py-4">{date(o)}</td>
      </tr>)}</tbody></table></div>
    <div className="divide-y md:hidden">{orders.map(o => <article key={o.id} className="space-y-3 p-4">
      <div className="flex items-start justify-between"><div>{actions(o)}<p className="mt-1 text-xs text-(--color-text-muted)">{date(o)}</p></div>{select(o)}</div>
      <p>{merchantCurrency(o.total, locale)} · {merchantStatus(o.payment_status ?? "—", t)}</p>{status(o)}
    </article>)}</div>
  </>;
}
