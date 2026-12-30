import { Header } from "@/components/layout/header";
import { SessionGuard } from "@/components/auth/session-guard";

export default function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <SessionGuard>
      <div className="min-h-screen">
        <div className="flex min-h-screen flex-col">
          <Header />
          <main className="mx-auto w-full max-w-[1560px] flex-1 px-4 py-6 lg:px-8">
            {children}
          </main>
        </div>
      </div>
    </SessionGuard>
  );
}