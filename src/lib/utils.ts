import { clsx, type ClassValue } from "clsx";
import { format, parseISO } from "date-fns";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function todayISO() {
  return format(new Date(), "yyyy-MM-dd");
}

export function formatISODate(iso: string) {
  return format(parseISO(iso), "MMM d, yyyy");
}
