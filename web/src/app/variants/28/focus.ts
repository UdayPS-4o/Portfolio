/* Keyboard manners of the two dialogs: Tab stays inside while one is open. */
import type { KeyboardEvent } from "react";

export function keepFocus(e: KeyboardEvent<HTMLElement>) {
  if (e.key !== "Tab") return;
  const list = [...e.currentTarget.querySelectorAll<HTMLElement>("button, a[href]")],
    first = list[0],
    last = list[list.length - 1],
    here = document.activeElement;
  if (!first) return;
  if (e.shiftKey ? here === first || here === e.currentTarget : here === last) {
    e.preventDefault();
    (e.shiftKey ? last : first).focus();
  }
}
