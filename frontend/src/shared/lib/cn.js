import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";

/**
 * Utility to merge Tailwind classes (shadcn-style).
 */
export function cn(...inputs) {
  return twMerge(clsx(inputs));
}



// Notes:
// twMerge: used to merge all tailwind classes and pick the new updated class to prevent overriding
// clsx: used for conditional rendering
// cn: its the class name and its takes `inputs` which are nothing but the classes