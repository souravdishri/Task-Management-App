import { cn } from "../../lib/cn.js";

const badgeStyles = {
  default: "bg-gray-100 text-gray-800 border border-gray-200",
  blue: "bg-blue-50 text-blue-700 border border-blue-200",
  red: "bg-red-50 text-red-700 border border-red-200",
};

export function Badge({ variant = "default", className, ...props }) {
  return <span className={cn("inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium", badgeStyles[variant], className)} {...props} />;
}

