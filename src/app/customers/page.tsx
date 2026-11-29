
import type { Metadata } from "next";
import { Suspense } from "react";

import { DashboardLayout } from "@/components/dashboard-layout";
import { CustomerTable } from "@/components/customers/customer-table";
import { getCustomers } from "../../lib/auth/customers/actions";

export const metadata: Metadata = {
    title: "Customers | SaaS Starter Kit",
    description: "Manage your organization's customers.",
};

async function CustomersContent() {
    const customers = await getCustomers();

    return (
        <DashboardLayout initialCustomers={customers}>
            <CustomerTable />
        </DashboardLayout>
    );
}

export default function CustomersPage() {
    return (
        <Suspense
            fallback={
                <div className="flex min-h-[60vh] items-center justify-center">
                    <p className="text-sm text-muted-foreground">
                        Loading customers...
                    </p>
                </div>
            }
        >
            <CustomersContent />
        </Suspense>
    );
}
