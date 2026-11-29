
import "server-only";

import { prisma } from "@/lib/prisma";

export async function expireDueSubscriptions() {
    const now = new Date();

    const result = await prisma.subscription.updateMany({
        where: {
            status: {
                in: ["ACTIVE", "TRIALING"],
            },
            cancelAtPeriodEnd: true,
            currentPeriodEnd: {
                lte: now,
            },
        },
        data: {
            status: "CANCELED",
            canceledAt: now,
            cancelAtPeriodEnd: false,
        },
    });

    return {
        success: true,
        expiredCount: result.count,
        checkedAt: now,
    };
}
