import Sidebar from "@/components/layout/Sidebar";
import Topbar from "@/components/layout/Topbar";
import ShortcutFooter from "@/components/layout/ShortcutFooter";
import { SimulationProvider } from "@/components/dashboard/SimulationContext";
import { DataProvider } from "@/components/dashboard/DataProvider";
import { DispatchSelectionProvider } from "@/components/dashboard/DispatchSelectionContext";

// Console shell — only mounts for authenticated routes (the proxy redirects
// unauthenticated visitors to /sign-in before this renders). The auth pages
// live in the sibling (auth) group and never load the simulation providers.
export default function ConsoleLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <SimulationProvider>
      <DataProvider>
        <DispatchSelectionProvider>
          <div className="grid grid-cols-[auto_1fr] w-screen h-screen overflow-hidden bg-bg-base text-text-hi select-none">
            {/* Left Navigation Sidebar */}
            <Sidebar />

            {/* Main Operator Workspace */}
            <div className="grid grid-rows-[auto_1fr_auto] h-screen overflow-hidden min-w-0">
              {/* Top Control Bar */}
              <Topbar />

              {/* Path Content */}
              {children}

              {/* Footer hints */}
              <ShortcutFooter />
            </div>
          </div>
        </DispatchSelectionProvider>
      </DataProvider>
    </SimulationProvider>
  );
}
