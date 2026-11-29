
"use server";

import { z } from "zod";

import { prisma } from "@/lib/prisma";
import { getCurrentOrganizationId } from "@/lib/auth/get-current-organization";
import type { Customer } from "@/types/customer";

const customerSchema = z.object({
    name: z.string().trim().min(2).max(100),
    email: z.string().trim().email().max(255),
    plan: z.enum(["Starter", "Pro", "Business"]),
    status: z.enum(["Active", "Inactive", "Pending"]),
});

type CustomerInput = z.infer<typeof customerSchema>;

function formatCustomer(customer: {
    id: string;
    name: string;
    email: string;
    initials: string;
    plan: string;
    status: string;
    joinedAt: Date;
    totalSpentCents: number;
}): Customer {
    return {
        id: customer.id,
        name: customer.name,
        email: customer.email,
        initials: customer.initials,
        plan: customer.plan.charAt(0) + customer.plan.slice(1).toLowerCase() as Customer["plan"],
        status: customer.status.charAt(0) + customer.status.slice(1).toLowerCase() as Customer["status"],
        joinedAt: customer.joinedAt.toISOString().slice(0, 10),
        totalSpent: customer.totalSpentCents / 100,
    };
}

function getInitials(name: string) {
    return name
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => part[0])
        .join("")
        .toUpperCase();
}

// GET CUSTOMERS
export async function getCustomers(): Promise<Customer[]> {
    const organizationId = await getCurrentOrganizationId();

    if (!organizationId) return [];

    const databaseCustomers = await prisma.customer.findMany({
        where: { organizationId },
        orderBy: { createdAt: "desc" },
    });

    return databaseCustomers.map(formatCustomer);
}

// CREATE CUSTOMER
export async function createCustomer(input: CustomerInput) {
    const parsed = customerSchema.safeParse(input);

    if (!parsed.success) {
        return {
            success: false as const,
            message: parsed.error.issues[0]?.message ?? "Invalid customer information.",
        };
    }

    const organizationId = await getCurrentOrganizationId();

    if (!organizationId) {
        return {
            success: false as const,
            message: "You must be signed in to create a customer.",
        };
    }

    const { name, email, plan, status } = parsed.data;

    try {
        const customer = await prisma.customer.create({
            data: {
                organizationId,
                name,
                email: email.toLowerCase(),
                initials: getInitials(name),
                plan: plan.toUpperCase() as "STARTER" | "PRO" | "BUSINESS",
                status: status.toUpperCase() as "ACTIVE" | "INACTIVE" | "PENDING",
                totalSpentCents: 0,
            },
        });

        return {
            success: true as const,
            message: "Customer created successfully.",
            customer: formatCustomer(customer),
        };
    } catch (error) {
        if ((error as { code?: string }).code === "P2002") {
            return {
                success: false as const,
                message: "A customer with this email already exists.",
            };
        }

        console.error("Customer creation error:", error);

        return {
            success: false as const,
            message: "Unable to create customer. Please try again.",
        };
    }
}

// UPDATE CUSTOMER
export async function updateCustomer(
    id: string,
    input: CustomerInput
) {
    const parsed = customerSchema.safeParse(input);

    if (!parsed.success) {
        return {
            success: false as const,
            message: parsed.error.issues[0]?.message ?? "Invalid customer information.",
        };
    }

    const organizationId = await getCurrentOrganizationId();

    if (!organizationId) {
        return {
            success: false as const,
            message: "You must be signed in to update a customer.",
        };
    }

    const { name, email, plan, status } = parsed.data;

    try {
        const result = await prisma.customer.updateMany({
            where: {
                id,
                organizationId,
            },
            data: {
                name,
                email: email.toLowerCase(),
                initials: getInitials(name),
                plan: plan.toUpperCase() as "STARTER" | "PRO" | "BUSINESS",
                status: status.toUpperCase() as "ACTIVE" | "INACTIVE" | "PENDING",
            },
        });

        if (result.count === 0) {
            return {
                success: false as const,
                message: "Customer not found.",
            };
        }

        const customer = await prisma.customer.findFirst({
            where: {
                id,
                organizationId,
            },
        });

        if (!customer) {
            return {
                success: false as const,
                message: "Unable to retrieve updated customer.",
            };
        }

        return {
            success: true as const,
            message: "Customer updated successfully.",
            customer: formatCustomer(customer),
        };
    } catch (error) {
        if ((error as { code?: string }).code === "P2002") {
            return {
                success: false as const,
                message: "A customer with this email already exists.",
            };
        }

        console.error("Customer update error:", error);

        return {
            success: false as const,
            message: "Unable to update customer. Please try again.",
        };
    }
}

// DELETE CUSTOMER
export async function deleteCustomer(id: string) {
    const organizationId = await getCurrentOrganizationId();

    if (!organizationId) {
        return {
            success: false as const,
            message: "You must be signed in to delete a customer.",
        };
    }

    try {
        const result = await prisma.customer.deleteMany({
            where: {
                id,
                organizationId,
            },
        });

        if (result.count === 0) {
            return {
                success: false as const,
                message: "Customer not found.",
            };
        }

        return {
            success: true as const,
            message: "Customer deleted successfully.",
        };
    } catch (error) {
        console.error("Customer deletion error:", error);

        return {
            success: false as const,
            message: "Unable to delete customer. Please try again.",
        };
    }
}


export async function getDashboardAnalytics() {
    const organizationId = await getCurrentOrganizationId();

    const emptyAnalytics = {
        totalCustomers: 0,
        activeCustomers: 0,
        pendingCustomers: 0,
        inactiveCustomers: 0,
        totalRecordedSpend: 0,
        planDistribution: [
            { name: "Starter", count: 0 },
            { name: "Pro", count: 0 },
            { name: "Business", count: 0 },
        ],
        monthlyCustomers: [],
        recentCustomers: [],
    };

    if (!organizationId) {
        return emptyAnalytics;
    }

    const customers = await prisma.customer.findMany({
        where: {
            organizationId,
        },
        select: {
            id: true,
            name: true,
            email: true,
            initials: true,
            plan: true,
            status: true,
            joinedAt: true,
            totalSpentCents: true,
        },
        orderBy: {
            createdAt: "desc",
        },
    });

    const activeCustomers = customers.filter(
        (customer) => customer.status === "ACTIVE"
    ).length;

    const pendingCustomers = customers.filter(
        (customer) => customer.status === "PENDING"
    ).length;

    const inactiveCustomers = customers.filter(
        (customer) => customer.status === "INACTIVE"
    ).length;

    const planDistribution = [
        {
            name: "Starter",
            count: customers.filter(
                (customer) => customer.plan === "STARTER"
            ).length,
        },
        {
            name: "Pro",
            count: customers.filter(
                (customer) => customer.plan === "PRO"
            ).length,
        },
        {
            name: "Business",
            count: customers.filter(
                (customer) => customer.plan === "BUSINESS"
            ).length,
        },
    ];

    const now = new Date();

    const monthlyCustomers = Array.from(
        { length: 12 },
        (_, index) => {
            const date = new Date(
                Date.UTC(
                    now.getUTCFullYear(),
                    now.getUTCMonth() - 11 + index,
                    1
                )
            );

            return {
                key: `${date.getUTCFullYear()}-${date.getUTCMonth()}`,
                month: date.toLocaleString("en-US", {
                    month: "short",
                    timeZone: "UTC",
                }),
                customers: 0,
            };
        }
    );

    for (const customer of customers) {
        const joined = customer.joinedAt;

        const monthDifference =
            (now.getUTCFullYear() - joined.getUTCFullYear()) * 12 +
            now.getUTCMonth() -
            joined.getUTCMonth();

        const index = 11 - monthDifference;

        if (index >= 0 && index < 12) {
            monthlyCustomers[index].customers += 1;
        }
    }

    const totalRecordedSpendCents = customers.reduce(
        (total, customer) => total + customer.totalSpentCents,
        0
    );

    const recentCustomers = customers.slice(0, 5).map((customer) => ({
        id: customer.id,
        name: customer.name,
        email: customer.email,
        initials: customer.initials,
        plan:
            customer.plan.charAt(0) +
            customer.plan.slice(1).toLowerCase(),
        status:
            customer.status.charAt(0) +
            customer.status.slice(1).toLowerCase(),
        joinedAt: customer.joinedAt.toISOString(),
    }));

    return {
        totalCustomers: customers.length,
        activeCustomers,
        pendingCustomers,
        inactiveCustomers,
        totalRecordedSpend: totalRecordedSpendCents / 100,
        planDistribution,
        monthlyCustomers: monthlyCustomers.map(
            ({ month, customers }) => ({ month, customers })
        ),
        recentCustomers,
    };
}
