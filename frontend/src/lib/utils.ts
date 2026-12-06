import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function stripIsoTimestamp(value: string) {
  return value
    .split("-")
    .join("")
    .split(":")
    .join("")
    .split(".")
    .join("")
    .split("T")
    .join("")
    .split("Z")
    .join("");
}
