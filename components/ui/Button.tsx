import React from "react";
import { cn } from "@/lib/utils";

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "danger" | "ghost";
  size?: "xs" | "sm" | "md";
}

export function Button({
  children,
  className,
  variant = "primary",
  size = "sm",
  ...props
}: ButtonProps) {
  return (
    <button
      className={cn(
        "inline-flex items-center justify-center font-sans font-medium transition-colors focus:outline-none focus:ring-1 focus:ring-accent-active disabled:opacity-50 disabled:pointer-events-none rounded-sm border cursor-pointer",
        // Sizes
        size === "xs" && "px-1.5 py-0.5 text-[10px] h-6",
        size === "sm" && "px-2.5 py-1 text-xs h-8",
        size === "md" && "px-4 py-2 text-sm h-10",
        // Variants
        variant === "primary" && "bg-accent-active text-bg-base border-accent-active hover:bg-accent-active/90",
        variant === "secondary" && "bg-bg-elevated text-text-hi border-border hover:bg-bg-elevated hover:text-text-hi hover:border-text-lo",
        variant === "danger" && "bg-accent-critical text-text-hi border-accent-critical hover:bg-accent-critical/90",
        variant === "ghost" && "bg-transparent text-text-lo border-transparent hover:bg-bg-elevated hover:text-text-hi",
        className
      )}
      {...props}
    >
      {children}
    </button>
  );
}
