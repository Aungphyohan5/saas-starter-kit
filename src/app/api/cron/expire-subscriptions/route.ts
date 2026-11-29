
import { NextRequest, NextResponse } from "next/server";
import { expireDueSubscriptions } from "@/lib/auth/subscriptions/expire-due-subscriptions";

export async function GET(request: NextRequest) {
    const authHeader = request.headers.get("authorization");
    const cronSecret = process.env.CRON_SECRET;

    if (!cronSecret || authHeader !== `Bearer ${cronSecret}`) {
        return NextResponse.json(
            { success: false, error: "Unauthorized" },
            { status: 401 }
        );
    }

    try {
        const result = await expireDueSubscriptions();

        return NextResponse.json(result);
    } catch (error) {
        console.error("Subscription expiration failed:", error);

        return NextResponse.json(
            { success: false, error: "Subscription expiration failed." },
            { status: 500 }
        );
    }
}
