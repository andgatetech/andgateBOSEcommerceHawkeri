import Link from "next/link";
import type { ReactNode } from "react";
import { FiArrowLeft } from "react-icons/fi";

type MerchantPageHeaderProps = {
  eyebrow: string;
  title: string;
  description?: string;
  backHref?: string;
  backLabel?: string;
  actions?: ReactNode;
};

export default function MerchantPageHeader({ eyebrow, title, description, backHref, backLabel = "Merchant Center", actions }: MerchantPageHeaderProps) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        {backHref ? <Link href={backHref} className="mb-5 inline-flex min-h-9 items-center gap-2 text-sm font-semibold text-(--color-primary) hover:underline"><FiArrowLeft aria-hidden="true" />{backLabel}</Link> : null}
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-(--color-primary)">{eyebrow}</p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-(--color-primary-900) md:text-4xl">{title}</h1>
        {description ? <p className="mt-2 max-w-2xl text-sm leading-6 text-(--color-text-muted)">{description}</p> : null}
      </div>
      {actions ? <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div> : null}
    </header>
  );
}
