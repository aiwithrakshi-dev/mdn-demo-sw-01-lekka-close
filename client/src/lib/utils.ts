// Project credit: Designed and developed by https://www.mydesignnexus.in/ | mydesignnexus
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
