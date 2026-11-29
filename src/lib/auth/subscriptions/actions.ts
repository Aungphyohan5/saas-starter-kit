
"use server";

import { prisma } from "@/lib/prisma";
import { getCurrentOrganizationId } from "@/lib/auth/get-current-organization";
import {
    BillingInterval,
    CustomerPlan,
    SubscriptionStatus,
} from "@/generated/prisma/client";
import { z } from "zod";
import { revalidatePath } from "next/cache";

const createSubscriptionSchema = z.object({
    customerId: z.string().min(1, "Customer is required"),
    plan: z.nativeEnum(CustomerPlan),
    billingInterval: z.nativeEnum(BillingInterval),
    priceCents: z.number().int().min(0),
    currency: z.string().length(3).default("cad"),
    status: z.nativeEnum(SubscriptionStatus).default("INCOMPLETE"),
});

const updateSubscriptionSchema = z.object({
    plan: z.nativeEnum(CustomerPlan),
    billingInterval: z.nativeEnum(BillingInterval),
    priceCents: z.number().int().min(0),
    currency: z.string().length(3),
});

function calculatePeriodEnd(
    startDate: Date,
    interval: BillingInterval
): Date {
    const endDate = new Date(startDate);

    if (interval === BillingInterval.MONTHLY) {
        const originalDay = startDate.getDate();

        endDate.setDate(1);
        endDate.setMonth(endDate.getMonth() + 1);

        const lastDayOfMonth = new Date(
            endDate.getFullYear(),
            endDate.getMonth() + 1,
            0
        ).getDate();

        endDate.setDate(Math.min(originalDay, lastDayOfMonth));
    } else {
        endDate.setFullYear(endDate.getFullYear() + 1);
    }

    return endDate;
}

export async function getSubscriptions() {
    const organizationId = await getCurrentOrganizationId();

    if (!organizationId) {
        return [];
    }

    return prisma.subscription.findMany({
        where: { organizationId },
        include: {
            customer: {
                select: {
                    id: true,
                    name: true,
                    email: true,
                },
            },
        },
        orderBy: { createdAt: "desc" },
    });
}

export async function createSubscription(input: unknown) {
    const organizationId = await getCurrentOrganizationId();

    if (!organizationId) {
        return { success: false, error: "Organization not found." };
    }

    const parsed = createSubscriptionSchema.safeParse(input);

    if (!parsed.success) {
        return {
            success: false,
            error: parsed.error.issues[0]?.message ?? "Invalid subscription details.",
        };
    }

    const customer = await prisma.customer.findFirst({
        where: {
            id: parsed.data.customerId,
            organizationId,
        },
        select: { id: true },
    });

    if (!customer) {
        return { success: false, error: "Customer not found." };
    }

    const now = new Date();

    const hasBillingPeriod =
        parsed.data.status === SubscriptionStatus.ACTIVE ||
        parsed.data.status === SubscriptionStatus.TRIALING;

    const subscription = await prisma.subscription.create({
        data: {
            organizationId,
            customerId: customer.id,
            plan: parsed.data.plan,
            billingInterval: parsed.data.billingInterval,
            priceCents: parsed.data.priceCents,
            currency: parsed.data.currency.toLowerCase(),
            status: parsed.data.status,
            currentPeriodStart: hasBillingPeriod ? now : null,
            currentPeriodEnd: hasBillingPeriod
                ? calculatePeriodEnd(now, parsed.data.billingInterval)
                : null,
        },
    });

    revalidatePath("/subscriptions");

    return { success: true, subscription };
}

export async function updateSubscription(
    subscriptionId: string,
    input: unknown
) {
    const organizationId = await getCurrentOrganizationId();

    if (!organizationId) {
        return { success: false, error: "Organization not found." };
    }

    const parsed = updateSubscriptionSchema.safeParse(input);

    if (!parsed.success) {
        return {
            success: false,
            error: parsed.error.issues[0]?.message ?? "Invalid subscription details.",
        };
    }

    const result = await prisma.subscription.updateMany({
        where: {
            id: subscriptionId,
            organizationId,
        },
        data: {
            plan: parsed.data.plan,
            billingInterval: parsed.data.billingInterval,
            priceCents: parsed.data.priceCents,
            currency: parsed.data.currency.toLowerCase(),
        },
    });

    if (result.count === 0) {
        return { success: false, error: "Subscription not found." };
    }

    revalidatePath("/subscriptions");

    return { success: true };
}

export async function updateSubscriptionStatus(
    subscriptionId: string,
    status: SubscriptionStatus
) {
    const organizationId = await getCurrentOrganizationId();

    if (!organizationId) {
        return { success: false, error: "Organization not found." };
    }

    const parsedStatus = z.nativeEnum(SubscriptionStatus).safeParse(status);

    if (!parsedStatus.success) {
        return { success: false, error: "Invalid subscription status." };
    }

    const subscription = await prisma.subscription.updateMany({
        where: {
            id: subscriptionId,
            organizationId,
        },
        data: {
            status: parsedStatus.data,
            ...(parsedStatus.data === "CANCELED"
                ? {
                    canceledAt: new Date(),
                    cancelAtPeriodEnd: false,
                }
                : parsedStatus.data === "ACTIVE" || parsedStatus.data === "TRIALING"
                    ? {
                        canceledAt: null,
                        cancelAtPeriodEnd: false,
                    }
                    : {}),
        },
    });

    if (subscription.count === 0) {
        return { success: false, error: "Subscription not found." };
    }

    revalidatePath("/subscriptions");

    return { success: true };
}

export async function scheduleSubscriptionCancellation(
    subscriptionId: string
) {
    const organizationId = await getCurrentOrganizationId();

    if (!organizationId) {
        return { success: false, error: "Organization not found." };
    }

    const subscription = await prisma.subscription.findFirst({
        where: {
            id: subscriptionId,
            organizationId,
        },
        select: {
            id: true,
            status: true,
            currentPeriodEnd: true,
            cancelAtPeriodEnd: true,
        },
    });

    if (!subscription) {
        return { success: false, error: "Subscription not found." };
    }

    if (!["ACTIVE", "TRIALING"].includes(subscription.status)) {
        return {
            success: false,
            error: "Only active or trialing subscriptions can be scheduled for cancellation.",
        };
    }

    if (!subscription.currentPeriodEnd) {
        return {
            success: false,
            error: "A billing period end date is required before cancellation can be scheduled.",
        };
    }

    if (subscription.currentPeriodEnd <= new Date()) {
        return {
            success: false,
            error: "The current billing period has already ended.",
        };
    }

    if (subscription.cancelAtPeriodEnd) {
        return {
            success: false,
            error: "Cancellation is already scheduled.",
        };
    }

    await prisma.subscription.updateMany({
        where: {
            id: subscription.id,
            organizationId,
        },
        data: {
            cancelAtPeriodEnd: true,
        },
    });

    revalidatePath("/subscriptions");

    return { success: true };
}

export async function undoSubscriptionCancellation(
    subscriptionId: string
) {
    const organizationId = await getCurrentOrganizationId();

    if (!organizationId) {
        return { success: false, error: "Organization not found." };
    }

    const subscription = await prisma.subscription.findFirst({
        where: {
            id: subscriptionId,
            organizationId,
        },
        select: {
            id: true,
            currentPeriodEnd: true,
            cancelAtPeriodEnd: true,
        },
    });

    if (!subscription) {
        return { success: false, error: "Subscription not found." };
    }

    if (!subscription.cancelAtPeriodEnd) {
        return {
            success: false,
            error: "No scheduled cancellation was found.",
        };
    }

    if (
        !subscription.currentPeriodEnd ||
        subscription.currentPeriodEnd <= new Date()
    ) {
        return {
            success: false,
            error: "The billing period has ended. Cancellation can no longer be undone here.",
        };
    }

    await prisma.subscription.updateMany({
        where: {
            id: subscription.id,
            organizationId,
        },
        data: {
            cancelAtPeriodEnd: false,
        },
    });

    revalidatePath("/subscriptions");

    return { success: true };
}

export async function deleteSubscription(subscriptionId: string) {
    const organizationId = await getCurrentOrganizationId();

    if (!organizationId) {
        return { success: false, error: "Organization not found." };
    }

    const result = await prisma.subscription.deleteMany({
        where: {
            id: subscriptionId,
            organizationId,
        },
    });

    if (result.count === 0) {
        return { success: false, error: "Subscription not found." };
    }

    revalidatePath("/subscriptions");

    return { success: true };
}
