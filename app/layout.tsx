import type { Metadata } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import Sidebar from "@/components/layout/Sidebar";
import Topbar from "@/components/layout/Topbar";
import ShortcutFooter from "@/components/layout/ShortcutFooter";
import { SimulationProvider } from "@/components/dashboard/SimulationContext";
import { DispatchSelectionProvider } from "@/components/dashboard/DispatchSelectionContext";

const inter = Inter({
  variable: "--font-sans",
  subsets: ["latin"],
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "FleetOps - Real-Time Command Center",
  description: "Operational dispatch and real-time fleet logistics management dashboard.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full" suppressHydrationWarning>
      <body
        suppressHydrationWarning
        className={`${inter.variable} ${jetbrainsMono.variable} antialiased bg-bg-base text-text-hi min-h-screen h-screen overflow-hidden`}
      >
        <SimulationProvider>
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
        </SimulationProvider>
      </body>
    </html>
  );
}
