
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

export async function getCurrentOrganizationId() {
    const session = await auth();
    const userId = session?.user?.id;

    if (!userId) {
        return null;
    }

    const membership = await prisma.membership.findFirst({
        where: {
            userId,
        },
        select: {
            organizationId: true,
        },
        orderBy: {
            createdAt: "asc",
        },
    });

    return membership?.organizationId ?? null;
}
