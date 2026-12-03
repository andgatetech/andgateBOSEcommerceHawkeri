import { FiArrowRight, FiCheckCircle, FiExternalLink } from "react-icons/fi";

const capabilities = [
  "Products, categories, brands and storefront content",
  "Orders, customers, domains and ecommerce integrations",
];

export default function PlatformBoundaryCard() {
  return (
    <aside className="mt-8 overflow-hidden rounded-3xl border border-slate-200 bg-slate-900 text-white shadow-sm" aria-labelledby="platform-boundary-title">
      <div className="grid gap-8 px-6 py-7 md:grid-cols-[1fr_auto] md:items-center md:px-8 md:py-8">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-orange-300">One account, two focused workspaces</p>
          <h2 id="platform-boundary-title" className="mt-2 text-xl font-bold tracking-tight md:text-2xl">Merchant Center for ecommerce. AndgateBOS for the whole business.</h2>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-300">Keep your storefront simple here. When you need POS, inventory, purchasing, accounting, staff or deeper business reports, open AndgateBOS with this same account—no duplicate merchant identity or store data.</p>
          <div className="mt-5 grid gap-2 text-sm text-slate-200 sm:grid-cols-2">
            {capabilities.map((capability) => <span key={capability} className="flex items-start gap-2"><FiCheckCircle className="mt-0.5 shrink-0 text-orange-300" aria-hidden="true" />{capability}</span>)}
          </div>
        </div>
        <a href="https://andgatebos.com" target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-orange-400 px-4 py-3 text-sm font-bold text-slate-950 transition hover:bg-orange-300 focus:outline-none focus:ring-2 focus:ring-orange-200 focus:ring-offset-2 focus:ring-offset-slate-900 md:whitespace-nowrap">
          Open AndgateBOS <FiExternalLink aria-hidden="true" />
        </a>
      </div>
      <div className="flex items-center gap-2 border-t border-white/10 px-6 py-3 text-xs font-semibold text-slate-400 md:px-8"><FiArrowRight aria-hidden="true" /> Your ecommerce records remain connected across both workspaces.</div>
    </aside>
  );
}
