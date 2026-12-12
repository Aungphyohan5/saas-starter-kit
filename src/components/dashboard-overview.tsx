
"use client";

import {
    Users,
    UserCheck,
    Clock,
    DollarSign,
    MoreHorizontal,
} from "lucide-react";

import {
    Area,
    AreaChart,
    CartesianGrid,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from "recharts";

import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";

import { Badge } from "@/components/ui/badge";

type DashboardAnalytics = {
    totalCustomers: number;
    activeCustomers: number;
    pendingCustomers: number;
    inactiveCustomers: number;
    totalRecordedSpend: number;
    planDistribution: {
        name: string;
        count: number;
    }[];
    monthlyCustomers: {
        month: string;
        customers: number;
    }[];
    recentCustomers: {
        id: string;
        name: string;
        email: string;
        initials: string;
        plan: string;
        status: string;
        joinedAt: string;
    }[];
};

type DashboardOverviewProps = {
    analytics: DashboardAnalytics;
};

const formatCurrency = (amount: number) =>
    new Intl.NumberFormat("en-CA", {
        style: "currency",
        currency: "CAD",
    }).format(amount);

export function DashboardOverview({
    analytics,
}: DashboardOverviewProps) {
    const stats = [
        {
            title: "Total Customers",
            value: analytics.totalCustomers.toLocaleString(),
            description: "All registered customers",
            icon: Users,
        },
        {
            title: "Active Customers",
            value: analytics.activeCustomers.toLocaleString(),
            description: "Currently active",
            icon: UserCheck,
        },
        {
            title: "Pending Customers",
            value: analytics.pendingCustomers.toLocaleString(),
            description: "Awaiting activation",
            icon: Clock,
        },
        {
            title: "Recorded Customer Spend",
            value: formatCurrency(analytics.totalRecordedSpend),
            description: "Total recorded customer spending",
            icon: DollarSign,
        },
    ];

    const totalPlans = analytics.planDistribution.reduce(
        (total, plan) => total + plan.count,
        0
    );

    const planColors = [
        "bg-primary",
        "bg-blue-400",
        "bg-emerald-400",
    ];

    return (
        <div className="space-y-8">
            {/* Page heading */}
            <div>
                <p className="mb-1 text-sm text-muted-foreground">
                    Welcome back, Admin
                </p>

                <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
                    Dashboard Overview
                </h1>

                <p className="mt-1 text-sm text-muted-foreground">
                    Here&apos;s what&apos;s happening with your business today.
                </p>
            </div>

            {/* KPI cards */}
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {stats.map((stat) => {
                    const Icon = stat.icon;

                    return (
                        <Card
                            key={stat.title}
                            className="rounded-2xl border-border/70 shadow-sm"
                        >
                            <CardContent className="p-5">
                                <div className="flex items-center justify-between">
                                    <p className="text-sm font-medium text-muted-foreground">
                                        {stat.title}
                                    </p>

                                    <div className="rounded-xl bg-primary/10 p-2.5 text-primary">
                                        <Icon className="h-4 w-4" />
                                    </div>
                                </div>

                                <div className="mt-4">
                                    <h2 className="text-2xl font-bold tracking-tight">
                                        {stat.value}
                                    </h2>

                                    <p className="mt-2 text-xs text-muted-foreground">
                                        {stat.description}
                                    </p>
                                </div>
                            </CardContent>
                        </Card>
                    );
                })}
            </div>

            {/* Customer growth and plan distribution */}
            <div className="grid gap-6 xl:grid-cols-3">
                <Card className="rounded-2xl border-border/70 shadow-sm xl:col-span-2">
                    <CardHeader>
                        <CardTitle className="text-base font-semibold">
                            Customer Growth
                        </CardTitle>

                        <p className="text-sm text-muted-foreground">
                            New customers over the last 12 months
                        </p>
                    </CardHeader>

                    <CardContent>
                        <div className="mb-5">
                            <p className="text-3xl font-bold">
                                {analytics.totalCustomers.toLocaleString()}
                            </p>

                            <p className="mt-1 text-xs text-muted-foreground">
                                Total registered customers
                            </p>
                        </div>

                        <div className="h-[280px] w-full">
                            <ResponsiveContainer width="100%" height="100%">
                                <AreaChart
                                    data={analytics.monthlyCustomers}
                                    margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
                                >
                                    <defs>
                                        <linearGradient
                                            id="customerGradient"
                                            x1="0"
                                            y1="0"
                                            x2="0"
                                            y2="1"
                                        >
                                            <stop
                                                offset="0%"
                                                stopColor="var(--primary)"
                                                stopOpacity={0.3}
                                            />
                                            <stop
                                                offset="95%"
                                                stopColor="var(--primary)"
                                                stopOpacity={0}
                                            />
                                        </linearGradient>
                                    </defs>

                                    <CartesianGrid
                                        strokeDasharray="3 3"
                                        vertical={false}
                                        stroke="var(--border)"
                                    />

                                    <XAxis
                                        dataKey="month"
                                        axisLine={false}
                                        tickLine={false}
                                        tick={{ fill: "var(--muted-foreground)", fontSize: 12 }}
                                        dy={10}
                                    />

                                    <YAxis
                                        allowDecimals={false}
                                        axisLine={false}
                                        tickLine={false}
                                        tick={{ fill: "var(--muted-foreground)", fontSize: 12 }}
                                    />

                                    <Tooltip
                                        contentStyle={{
                                            background: "var(--card)",
                                            border: "1px solid var(--border)",
                                            borderRadius: "12px",
                                            color: "var(--foreground)",
                                        }}
                                        formatter={(value) => [
                                            Number(value).toLocaleString(),
                                            "New customers",
                                        ]}
                                    />

                                    <Area
                                        type="monotone"
                                        dataKey="customers"
                                        stroke="var(--primary)"
                                        strokeWidth={2.5}
                                        fill="url(#customerGradient)"
                                        activeDot={{ r: 5 }}
                                    />
                                </AreaChart>
                            </ResponsiveContainer>
                        </div>
                    </CardContent>
                </Card>

                {/* Plan distribution */}
                <Card className="rounded-2xl border-border/70 shadow-sm">
                    <CardHeader>
                        <CardTitle className="text-base font-semibold">
                            Plan Distribution
                        </CardTitle>

                        <p className="text-sm text-muted-foreground">
                            Customer distribution by plan
                        </p>
                    </CardHeader>

                    <CardContent className="space-y-6">
                        <div>
                            <div className="mb-2 flex items-center justify-between">
                                <span className="text-sm text-muted-foreground">
                                    Total customers
                                </span>

                                <span className="text-xl font-bold">
                                    {totalPlans.toLocaleString()}
                                </span>
                            </div>

                            <div className="flex h-3 overflow-hidden rounded-full bg-muted">
                                {analytics.planDistribution.map((plan, index) => (
                                    <div
                                        key={plan.name}
                                        className={planColors[index % planColors.length]}
                                        style={{
                                            width: totalPlans
                                                ? `${(plan.count / totalPlans) * 100}%`
                                                : "0%",
                                        }}
                                    />
                                ))}
                            </div>
                        </div>

                        {analytics.planDistribution.map((plan, index) => {
                            const percentage = totalPlans
                                ? Math.round((plan.count / totalPlans) * 100)
                                : 0;

                            return (
                                <div
                                    key={plan.name}
                                    className="flex items-center justify-between gap-3"
                                >
                                    <div className="flex items-center gap-3">
                                        <span
                                            className={`h-2.5 w-2.5 rounded-full ${planColors[index % planColors.length]
                                                }`}
                                        />

                                        <div>
                                            <p className="text-sm font-medium">
                                                {plan.name} Plan
                                            </p>

                                            <p className="text-xs text-muted-foreground">
                                                {plan.count.toLocaleString()} customers
                                            </p>
                                        </div>
                                    </div>

                                    <span className="text-sm font-semibold">
                                        {percentage}%
                                    </span>
                                </div>
                            );
                        })}
                    </CardContent>
                </Card>
            </div>

            {/* Recent customers */}
            <Card className="rounded-2xl border-border/70 shadow-sm">
                <CardHeader className="flex flex-row items-center justify-between">
                    <div>
                        <CardTitle className="text-base font-semibold">
                            Recent Customers
                        </CardTitle>

                        <p className="mt-1 text-sm text-muted-foreground">
                            Latest customers registered in your organization
                        </p>
                    </div>

                    <MoreHorizontal className="h-5 w-5 text-muted-foreground" />
                </CardHeader>

                <CardContent>
                    <div className="overflow-x-auto">
                        <table className="w-full min-w-[600px] text-sm">
                            <thead>
                                <tr className="border-b border-border text-left text-xs text-muted-foreground">
                                    <th className="pb-3 font-medium">Customer</th>
                                    <th className="pb-3 font-medium">Plan</th>
                                    <th className="pb-3 font-medium">Status</th>
                                    <th className="pb-3 text-right font-medium">
                                        Joined Date
                                    </th>
                                </tr>
                            </thead>

                            <tbody>
                                {analytics.recentCustomers.length === 0 ? (
                                    <tr>
                                        <td
                                            colSpan={4}
                                            className="py-8 text-center text-muted-foreground"
                                        >
                                            No customers registered yet.
                                        </td>
                                    </tr>
                                ) : (
                                    analytics.recentCustomers.map((customer) => (
                                        <tr
                                            key={customer.id}
                                            className="border-b border-border/60 last:border-0"
                                        >
                                            <td className="py-4">
                                                <div className="flex items-center gap-3">
                                                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary">
                                                        {customer.initials}
                                                    </div>

                                                    <div>
                                                        <p className="font-medium">
                                                            {customer.name}
                                                        </p>

                                                        <p className="text-xs text-muted-foreground">
                                                            {customer.email}
                                                        </p>
                                                    </div>
                                                </div>
                                            </td>

                                            <td className="py-4 text-muted-foreground">
                                                {customer.plan} Plan
                                            </td>

                                            <td className="py-4">
                                                <Badge
                                                    variant="secondary"
                                                    className={
                                                        customer.status === "Active"
                                                            ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                                                            : customer.status === "Pending"
                                                                ? "bg-amber-500/10 text-amber-600 dark:text-amber-400"
                                                                : "bg-red-500/10 text-red-600 dark:text-red-400"
                                                    }
                                                >
                                                    {customer.status}
                                                </Badge>
                                            </td>

                                            <td className="py-4 text-right text-muted-foreground">
                                                {new Date(customer.joinedAt).toLocaleDateString(
                                                    "en-CA"
                                                )}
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
    );
}
