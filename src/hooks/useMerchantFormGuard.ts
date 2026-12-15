"use client";

import { useEffect } from "react";

function values(form: HTMLFormElement) {
  // Controlled React fields may have no name; FormData alone misses those edits.
  return JSON.stringify(Array.from(form.elements).filter((element): element is HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement => element instanceof HTMLInputElement || element instanceof HTMLSelectElement || element instanceof HTMLTextAreaElement).map((element) => {
    if (element instanceof HTMLInputElement && element.type === "file") return Array.from(element.files ?? []).map(file => `${file.name}:${file.size}:${file.lastModified}`);
    if (element instanceof HTMLInputElement && ["checkbox", "radio"].includes(element.type)) return element.checked;
    if (element instanceof HTMLSelectElement && element.multiple) return Array.from(element.selectedOptions).map(option=>option.value);
    return element.value;
  }));
}

/** Track edit forms; successful mutations dispatch hawkeri:form-saved on their form. */
export function useMerchantFormGuard() {
  useEffect(() => {
    const baselines = new WeakMap<HTMLFormElement, string>();
    const forms = () => Array.from(document.querySelectorAll<HTMLFormElement>('.merchant-shell form')).filter(form => !form.hasAttribute('data-merchant-filter') && !form.querySelector('input[name="search"],input[type="search"]'));
    const remember = (event: Event) => {
      const form = event.target instanceof Element ? event.target.closest('form') : null;
      if (form && forms().includes(form) && !baselines.has(form)) baselines.set(form, values(form));
    };
    const changed = (event: Event) => {
      const form = event.target instanceof Element ? event.target.closest('form') : null;
      if (form && forms().includes(form)) form.dataset.merchantDirty = String(values(form) !== baselines.get(form));
    };
    const saved = (event: Event) => {
      if (event.target instanceof HTMLFormElement) { baselines.delete(event.target); delete event.target.dataset.merchantDirty; }
    };
    const beforeUnload = (event: BeforeUnloadEvent) => {
      if (hasUnsavedMerchantForm()) { event.preventDefault(); event.returnValue = ''; }
    };
    document.addEventListener('focusin', remember, true);
    document.addEventListener('input', changed, true);
    document.addEventListener('change', changed, true);
    document.addEventListener('hawkeri:form-saved', saved);
    window.addEventListener('beforeunload', beforeUnload);
    return () => {
      document.removeEventListener('focusin', remember, true);document.removeEventListener('input', changed, true);document.removeEventListener('change', changed, true);document.removeEventListener('hawkeri:form-saved', saved);window.removeEventListener('beforeunload', beforeUnload);
    };
  }, []);
}
export function hasUnsavedMerchantForm() { return Boolean(document.querySelector('.merchant-shell form[data-merchant-dirty="true"]')); }
