
import { Suspense } from "react";
import { DashboardLayout } from "@/components/dashboard-layout";
import { DashboardOverview } from "@/components/dashboard-overview";
import { getDashboardAnalytics } from "@/lib/auth/customers/actions";

async function DashboardContent() {
  const analytics = await getDashboardAnalytics();

  return (
    <DashboardLayout>
      <DashboardOverview analytics={analytics} />
    </DashboardLayout>
  );
}

export default function Home() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[60vh] items-center justify-center">
          <p className="text-sm text-muted-foreground">
            Loading dashboard...
          </p>
        </div>
      }
    >
      <DashboardContent />
    </Suspense>
  );
}
