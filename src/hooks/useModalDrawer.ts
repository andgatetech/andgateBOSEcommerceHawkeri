"use client";
import { useEffect, useRef } from "react";

/** Modal navigation: keep focus inside, prevent background access and restore focus. */
export function useModalDrawer(open: boolean, close: () => void) {
  const ref = useRef<HTMLElement>(null);
  const closeRef = useRef(close);
  useEffect(() => { closeRef.current = close; }, [close]);
  useEffect(() => {
    if (!open || !ref.current) return;
    const dialog = ref.current;
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const overflow = document.body.style.overflow;
    const backgrounds = Array.from(document.querySelectorAll<HTMLElement>('[data-merchant-background]'));
    const inertValues = backgrounds.map(element => element.inert);
    backgrounds.forEach(element => {element.inert = true;});document.body.style.overflow = 'hidden';
    const controls = () => Array.from(dialog.querySelectorAll<HTMLElement>('button:not([disabled]),a[href],select:not([disabled]),input:not([disabled]),[tabindex="0"]')).filter(e => e.getClientRects().length);
    controls()[0]?.focus();
    const keydown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {event.preventDefault();closeRef.current();}
      if(event.key !== 'Tab') return;
      const items = controls(), first = items[0], last = items.at(-1);
      if(!first || !last) {event.preventDefault();return;}
      if(event.shiftKey && (document.activeElement === first || !dialog.contains(document.activeElement))) {event.preventDefault();last.focus();}
      else if(!event.shiftKey && (document.activeElement === last || !dialog.contains(document.activeElement))) {event.preventDefault();first.focus();}
    };
    document.addEventListener('keydown',keydown);
    return () => {document.body.style.overflow = overflow;backgrounds.forEach((element,i)=>{element.inert = inertValues[i];});document.removeEventListener('keydown',keydown);if(previous?.isConnected)previous.focus({preventScroll:true});};
  },[open]);
  return ref;
}
