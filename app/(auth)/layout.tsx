import { ShieldAlert } from "lucide-react";
import ThemeToggle from "@/components/layout/ThemeToggle";

// Minimal centered layout for the auth flow — same design tokens, theme-aware
// (theme applied globally by ThemeScript in the root layout), no console shell.
export default function AuthLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <div className="relative w-screen h-screen overflow-hidden bg-bg-base text-text-hi flex items-center justify-center p-4">
      {/* Theme toggle in the corner */}
      <div className="absolute top-4 right-4">
        <ThemeToggle />
      </div>

      <div className="w-full max-w-sm flex flex-col items-center gap-6">
        {/* Brand mark */}
        <div className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-custom bg-accent-active/10 border border-accent-active/30 flex items-center justify-center text-accent-active shadow-active-glow shrink-0">
            <ShieldAlert className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="text-[15px] font-mono font-bold tracking-widest text-text-hi leading-tight">
              FLEETOPS
            </div>
            <div className="text-[9px] font-mono tracking-wider text-accent-active">
              DISPATCH.V1
            </div>
          </div>
        </div>

        {children}
      </div>
    </div>
  );
}
