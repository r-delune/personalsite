import { atom } from "nanostores";
import { enqueueToast, type ToastEntry } from "./listening-state";
export const $toasts = atom<ToastEntry[]>([]);
let sequence = 0;
export function toast(
  text: string,
  options: Omit<ToastEntry, "text" | "id"> & { id?: string } = {},
) {
  const entry = { ...options, text, id: options.id ?? `toast-${++sequence}` };
  $toasts.set(enqueueToast($toasts.get(), entry));
  return entry.id;
}
export function dismissToast(id: string) {
  $toasts.set($toasts.get().filter((item) => item.id !== id));
}
