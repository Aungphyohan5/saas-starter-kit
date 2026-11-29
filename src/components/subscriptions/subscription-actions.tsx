
"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
    updateSubscriptionStatus,
    deleteSubscription,
    scheduleSubscriptionCancellation,
    undoSubscriptionCancellation,
} from "@/lib/auth/subscriptions/actions";

import { EditSubscriptionDialog } from "./edit-subscription-dialog";

type SubscriptionStatus =
    | "ACTIVE"
    | "TRIALING"
    | "PAST_DUE"
    | "CANCELED"
    | "INCOMPLETE";

type SubscriptionActionsProps = {
    subscription: {
        id: string;
        plan: "STARTER" | "PRO" | "BUSINESS";
        priceCents: number;
        currency: string;
        billingInterval: "MONTHLY" | "YEARLY";
        status: SubscriptionStatus;
        cancelAtPeriodEnd?: boolean;
        currentPeriodEnd?: Date | string | null;
    };
};

export function SubscriptionActions({
    subscription,
}: SubscriptionActionsProps) {
    const router = useRouter();

    const [isPending, startTransition] = useTransition();
    const [error, setError] = useState("");
    const [editOpen, setEditOpen] = useState(false);

    const cancellationScheduled =
        subscription.cancelAtPeriodEnd ?? false;

    const periodEnd = subscription.currentPeriodEnd
        ? new Date(subscription.currentPeriodEnd)
        : null;

    function handleStatusChange(status: SubscriptionStatus) {
        setError("");

        startTransition(async () => {
            const result = await updateSubscriptionStatus(
                subscription.id,
                status
            );

            if (!result.success) {
                setError(result.error ?? "Unable to update status.");
                return;
            }

            router.refresh();
        });
    }

    function handleScheduleCancellation() {
        const confirmed = window.confirm(
            "Schedule this subscription to cancel at the end of its current billing period?"
        );

        if (!confirmed) return;

        setError("");

        startTransition(async () => {
            const result = await scheduleSubscriptionCancellation(
                subscription.id
            );

            if (!result.success) {
                setError(result.error ?? "Unable to schedule cancellation.");
                return;
            }

            router.refresh();
        });
    }

    function handleUndoCancellation() {
        setError("");

        startTransition(async () => {
            const result = await undoSubscriptionCancellation(
                subscription.id
            );

            if (!result.success) {
                setError(result.error ?? "Unable to undo cancellation.");
                return;
            }

            router.refresh();
        });
    }

    function handleDelete() {
        const confirmed = window.confirm(
            "Are you sure you want to delete this subscription? This action cannot be undone."
        );

        if (!confirmed) return;

        setError("");

        startTransition(async () => {
            const result = await deleteSubscription(subscription.id);

            if (!result.success) {
                setError(result.error ?? "Unable to delete subscription.");
                return;
            }

            router.refresh();
        });
    }

    return (
        <>
            <div className="flex flex-col items-start gap-2">
                <button
                    type="button"
                    onClick={() => setEditOpen(true)}
                    disabled={isPending}
                    className="text-xs font-medium text-primary hover:underline disabled:opacity-50"
                >
                    Edit
                </button>

                <select
                    value={subscription.status}
                    disabled={isPending}
                    onChange={(event) =>
                        handleStatusChange(
                            event.target.value as SubscriptionStatus
                        )
                    }
                    className="w-full min-w-[125px] rounded-lg border bg-background px-2 py-1.5 text-xs disabled:opacity-50"
                    aria-label="Change subscription status"
                >
                    <option value="INCOMPLETE">Incomplete</option>
                    <option value="ACTIVE">Active</option>
                    <option value="TRIALING">Trialing</option>
                    <option value="PAST_DUE">Past Due</option>
                    <option value="CANCELED">Canceled</option>
                </select>

                {(subscription.status === "ACTIVE" ||
                    subscription.status === "TRIALING") && (
                        <>
                            {cancellationScheduled ? (
                                <button
                                    type="button"
                                    onClick={handleUndoCancellation}
                                    disabled={isPending}
                                    className="text-xs font-medium text-green-600 hover:underline disabled:opacity-50"
                                >
                                    Undo cancellation
                                </button>
                            ) : periodEnd ? (
                                <button
                                    type="button"
                                    onClick={handleScheduleCancellation}
                                    disabled={isPending}
                                    className="text-xs font-medium text-orange-600 hover:underline disabled:opacity-50"
                                >
                                    Schedule cancellation
                                </button>
                            ) : (
                                <p className="max-w-[180px] text-xs text-muted-foreground">
                                    Set a billing period end date to enable cancellation scheduling.
                                </p>
                            )}
                        </>
                    )}

                {cancellationScheduled && periodEnd && (
                    <p className="max-w-[180px] text-xs text-muted-foreground">
                        Ends on {periodEnd.toLocaleDateString()}
                    </p>
                )}

                <button
                    type="button"
                    onClick={handleDelete}
                    disabled={isPending}
                    className="text-xs font-medium text-red-500 hover:text-red-600 disabled:opacity-50"
                >
                    {isPending ? "Processing..." : "Delete"}
                </button>

                {error && (
                    <p className="max-w-[180px] text-xs text-red-500">
                        {error}
                    </p>
                )}
            </div>

            <EditSubscriptionDialog
                subscription={subscription}
                open={editOpen}
                onClose={() => setEditOpen(false)}
            />
        </>
    );
}
