
import { Suspense } from "react";
import type { Metadata } from "next";

import { DashboardLayout } from "@/components/dashboard-layout";
import { getCustomers } from "@/lib/auth/customers/actions";
import { getSubscriptions } from "@/lib/auth/subscriptions/actions";

import { CreateSubscriptionDialog } from "@/components/subscriptions/create-subscription-dialog";
import { SubscriptionActions } from "@/components/subscriptions/subscription-actions";

import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";

import { Badge } from "@/components/ui/badge";

import {
    CreditCard,
    Users,
    CheckCircle,
    Clock,
} from "lucide-react";

export const metadata: Metadata = {
    title: "Subscriptions | SaaS Starter Kit",
    description: "View and manage customer subscriptions.",
};

async function SubscriptionsContent() {
    const [customers, subscriptions] = await Promise.all([
        getCustomers(),
        getSubscriptions(),
    ]);

    const activeSubscriptions = subscriptions.filter(
        (subscription) => subscription.status === "ACTIVE"
    );

    const pendingSubscriptions = subscriptions.filter(
        (subscription) =>
            subscription.status === "INCOMPLETE" ||
            subscription.status === "TRIALING"
    );

    const plans = [
        {
            name: "Starter",
            count: subscriptions.filter((s) => s.plan === "STARTER").length,
        },
        {
            name: "Pro",
            count: subscriptions.filter((s) => s.plan === "PRO").length,
        },
        {
            name: "Business",
            count: subscriptions.filter((s) => s.plan === "BUSINESS").length,
        },
    ];

    function formatPrice(priceCents: number, currency: string) {
        return new Intl.NumberFormat("en-CA", {
            style: "currency",
            currency: currency.toUpperCase(),
        }).format(priceCents / 100);
    }

    function formatDate(date: Date | null) {
        if (!date) return "—";

        return new Intl.DateTimeFormat("en-CA", {
            year: "numeric",
            month: "short",
            day: "numeric",
        }).format(new Date(date));
    }

    function statusStyle(status: string, cancelAtPeriodEnd: boolean) {
        if (status === "ACTIVE" && cancelAtPeriodEnd) {
            return "bg-orange-500/10 text-orange-600";
        }

        switch (status) {
            case "ACTIVE":
                return "bg-emerald-500/10 text-emerald-600";
            case "TRIALING":
                return "bg-blue-500/10 text-blue-600";
            case "PAST_DUE":
                return "bg-amber-500/10 text-amber-600";
            case "CANCELED":
                return "bg-red-500/10 text-red-600";
            default:
                return "bg-muted text-muted-foreground";
        }
    }

    function formatStatus(status: string, cancelAtPeriodEnd: boolean) {
        if (status === "ACTIVE" && cancelAtPeriodEnd) {
            return "Cancels at period end";
        }

        return status
            .toLowerCase()
            .replaceAll("_", " ")
            .replace(/\b\w/g, (letter) => letter.toUpperCase());
    }

    return (
        <DashboardLayout initialCustomers={customers}>
            <div className="space-y-8">

                {/* Heading */}
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                    <div>
                        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
                            Subscriptions
                        </h1>
                        <p className="mt-1 text-sm text-muted-foreground">
                            View and manage customer subscriptions.
                        </p>
                    </div>

                    <CreateSubscriptionDialog customers={customers} />
                </div>

                {/* Statistics */}
                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">

                    <Card className="rounded-2xl">
                        <CardContent className="p-5">
                            <div className="flex items-center justify-between">
                                <p className="text-sm text-muted-foreground">
                                    Total Subscriptions
                                </p>
                                <CreditCard className="h-5 w-5 text-primary" />
                            </div>
                            <p className="mt-4 text-2xl font-bold">
                                {subscriptions.length}
                            </p>
                        </CardContent>
                    </Card>

                    <Card className="rounded-2xl">
                        <CardContent className="p-5">
                            <div className="flex items-center justify-between">
                                <p className="text-sm text-muted-foreground">
                                    Active Subscriptions
                                </p>
                                <CheckCircle className="h-5 w-5 text-emerald-500" />
                            </div>
                            <p className="mt-4 text-2xl font-bold">
                                {activeSubscriptions.length}
                            </p>
                        </CardContent>
                    </Card>

                    <Card className="rounded-2xl">
                        <CardContent className="p-5">
                            <div className="flex items-center justify-between">
                                <p className="text-sm text-muted-foreground">
                                    Pending Subscriptions
                                </p>
                                <Clock className="h-5 w-5 text-amber-500" />
                            </div>
                            <p className="mt-4 text-2xl font-bold">
                                {pendingSubscriptions.length}
                            </p>
                        </CardContent>
                    </Card>

                    <Card className="rounded-2xl">
                        <CardContent className="p-5">
                            <div className="flex items-center justify-between">
                                <p className="text-sm text-muted-foreground">
                                    Total Customers
                                </p>
                                <Users className="h-5 w-5 text-primary" />
                            </div>
                            <p className="mt-4 text-2xl font-bold">
                                {customers.length}
                            </p>
                        </CardContent>
                    </Card>

                </div>

                {/* Subscription Plans */}
                <div className="grid gap-4 md:grid-cols-3">
                    {plans.map((plan) => (
                        <Card key={plan.name} className="rounded-2xl">
                            <CardHeader>
                                <CardTitle className="text-base">
                                    {plan.name} Plan
                                </CardTitle>
                            </CardHeader>
                            <CardContent>
                                <p className="text-2xl font-bold">
                                    {plan.count}
                                </p>
                                <p className="text-sm text-muted-foreground">
                                    Subscriptions
                                </p>
                            </CardContent>
                        </Card>
                    ))}
                </div>

                {/* Subscription List */}
                <Card className="rounded-2xl">
                    <CardHeader>
                        <CardTitle className="text-base">
                            All Subscriptions
                        </CardTitle>
                        <p className="text-sm text-muted-foreground">
                            Subscription records stored in your database.
                        </p>
                    </CardHeader>

                    <CardContent>
                        <div className="overflow-x-auto">
                            <table className="w-full min-w-[1150px] text-sm">

                                <thead>
                                    <tr className="border-b text-left text-muted-foreground">

                                        <th className="pb-3 font-medium">
                                            Customer
                                        </th>

                                        <th className="pb-3 font-medium">
                                            Plan
                                        </th>

                                        <th className="pb-3 font-medium">
                                            Price
                                        </th>

                                        <th className="pb-3 font-medium">
                                            Billing
                                        </th>

                                        <th className="pb-3 font-medium">
                                            Status
                                        </th>

                                        <th className="pb-3 font-medium">
                                            Period Ends
                                        </th>

                                        <th className="pb-3 text-right font-medium">
                                            Started
                                        </th>

                                        <th className="pb-3 text-right font-medium">
                                            Actions
                                        </th>

                                    </tr>
                                </thead>

                                <tbody>
                                    {subscriptions.length === 0 ? (
                                        <tr>
                                            <td
                                                colSpan={8}
                                                className="py-10 text-center text-muted-foreground"
                                            >
                                                No subscriptions found. Create a subscription to see it here.
                                            </td>
                                        </tr>
                                    ) : (
                                        subscriptions.map((subscription) => (
                                            <tr
                                                key={subscription.id}
                                                className="border-b last:border-0"
                                            >

                                                <td className="py-4">
                                                    <p className="font-medium">
                                                        {subscription.customer.name}
                                                    </p>
                                                    <p className="text-xs text-muted-foreground">
                                                        {subscription.customer.email}
                                                    </p>
                                                </td>

                                                <td className="py-4">
                                                    {subscription.plan}
                                                </td>

                                                <td className="py-4 font-medium">
                                                    {formatPrice(
                                                        subscription.priceCents,
                                                        subscription.currency
                                                    )}
                                                </td>

                                                <td className="py-4">
                                                    {subscription.billingInterval === "MONTHLY"
                                                        ? "Monthly"
                                                        : "Yearly"}
                                                </td>

                                                <td className="py-4">
                                                    <Badge
                                                        variant="secondary"
                                                        className={statusStyle(
                                                            subscription.status,
                                                            subscription.cancelAtPeriodEnd
                                                        )}
                                                    >
                                                        {formatStatus(
                                                            subscription.status,
                                                            subscription.cancelAtPeriodEnd
                                                        )}
                                                    </Badge>
                                                </td>

                                                <td className="py-4 text-muted-foreground">
                                                    {formatDate(subscription.currentPeriodEnd)}
                                                </td>

                                                <td className="py-4 text-right text-muted-foreground">
                                                    {formatDate(subscription.startDate)}
                                                </td>

                                                <td className="py-4 text-right">
                                                    <SubscriptionActions subscription={subscription} />
                                                </td>

                                            </tr>
                                        ))
                                    )}
                                </tbody>

                            </table>
                        </div>
                    </CardContent>
                </Card>

            </div>
        </DashboardLayout>
    );
}

export default function SubscriptionsPage() {
    return (
        <Suspense
            fallback={
                <div className="flex min-h-[60vh] items-center justify-center">
                    <p className="text-sm text-muted-foreground">
                        Loading subscriptions...
                    </p>
                </div>
            }
        >
            <SubscriptionsContent />
        </Suspense>
    );
}
