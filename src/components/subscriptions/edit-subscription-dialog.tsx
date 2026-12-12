
"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { X, Loader2 } from "lucide-react";

import { updateSubscription } from "@/lib/auth/subscriptions/actions";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type Subscription = {
    id: string;
    plan: "STARTER" | "PRO" | "BUSINESS";
    priceCents: number;
    currency: string;
    billingInterval: "MONTHLY" | "YEARLY";
};

type EditSubscriptionDialogProps = {
    subscription: Subscription | null;
    open: boolean;
    onClose: () => void;
};

export function EditSubscriptionDialog({
    subscription,
    open,
    onClose,
}: EditSubscriptionDialogProps) {
    if (!open || !subscription) return null;

    return (
        <EditSubscriptionForm
            key={subscription.id}
            subscription={subscription}
            onClose={onClose}
        />
    );
}

function EditSubscriptionForm({
    subscription,
    onClose,
}: {
    subscription: Subscription;
    onClose: () => void;
}) {
    const router = useRouter();

    const [plan, setPlan] = useState(subscription.plan);
    const [price, setPrice] = useState(
        (subscription.priceCents / 100).toFixed(2)
    );
    const [currency, setCurrency] = useState(subscription.currency);
    const [billingInterval, setBillingInterval] = useState(
        subscription.billingInterval
    );

    const [error, setError] = useState("");
    const [isPending, startTransition] = useTransition();

    function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setError("");

        const priceNumber = Number(price);

        if (!Number.isFinite(priceNumber) || priceNumber < 0) {
            setError("Please enter a valid subscription price.");
            return;
        }

        const priceCents = Math.round(priceNumber * 100);

        startTransition(async () => {
            const result = await updateSubscription(subscription.id, {
                plan,
                priceCents,
                currency,
                billingInterval,
            });

            if (!result.success) {
                setError(result.error ?? "Unable to update subscription.");
                return;
            }

            onClose();
            router.refresh();
        });
    }

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
            onMouseDown={(event) => {
                if (event.target === event.currentTarget && !isPending) {
                    onClose();
                }
            }}
        >
            <div
                role="dialog"
                aria-modal="true"
                aria-labelledby="edit-subscription-title"
                className="w-full max-w-lg rounded-2xl border border-border bg-background p-6 shadow-xl"
            >
                <div className="flex items-start justify-between">
                    <div>
                        <h2
                            id="edit-subscription-title"
                            className="text-xl font-semibold"
                        >
                            Edit Subscription
                        </h2>

                        <p className="mt-1 text-sm text-muted-foreground">
                            Update plan pricing and billing details.
                        </p>
                    </div>

                    <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="rounded-xl"
                        onClick={onClose}
                        disabled={isPending}
                        aria-label="Close dialog"
                    >
                        <X className="h-4 w-4" />
                    </Button>
                </div>

                <form onSubmit={handleSubmit} className="mt-6 space-y-4">
                    <div className="space-y-2">
                        <Label htmlFor="edit-subscription-plan">
                            Subscription Plan
                        </Label>

                        <select
                            id="edit-subscription-plan"
                            value={plan}
                            onChange={(event) => setPlan(event.target.value as Subscription["plan"])}
                            disabled={isPending}
                            className="h-10 w-full rounded-xl border border-input bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring disabled:opacity-50"
                        >
                            <option value="STARTER">Starter</option>
                            <option value="PRO">Pro</option>
                            <option value="BUSINESS">Business</option>
                        </select>
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="edit-subscription-price">
                            Price
                        </Label>

                        <Input
                            id="edit-subscription-price"
                            type="number"
                            min="0"
                            step="0.01"
                            value={price}
                            onChange={(event) => setPrice(event.target.value)}
                            disabled={isPending}
                            required
                            className="rounded-xl"
                        />
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="edit-subscription-currency">
                            Currency
                        </Label>

                        <select
                            id="edit-subscription-currency"
                            value={currency}
                            onChange={(event) => setCurrency(event.target.value)}
                            disabled={isPending}
                            className="h-10 w-full rounded-xl border border-input bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring disabled:opacity-50"
                        >
                            <option value="cad">CAD - Canadian Dollar</option>
                            <option value="usd">USD - US Dollar</option>
                        </select>
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="edit-subscription-billing">
                            Billing Interval
                        </Label>

                        <select
                            id="edit-subscription-billing"
                            value={billingInterval}
                            onChange={(event) =>
                                setBillingInterval(event.target.value as Subscription["billingInterval"])
                            }
                            disabled={isPending}
                            className="h-10 w-full rounded-xl border border-input bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring disabled:opacity-50"
                        >
                            <option value="MONTHLY">Monthly</option>
                            <option value="YEARLY">Yearly</option>
                        </select>
                    </div>

                    {error && (
                        <p
                            role="alert"
                            className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive"
                        >
                            {error}
                        </p>
                    )}

                    <div className="flex justify-end gap-3 pt-3">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={onClose}
                            disabled={isPending}
                            className="rounded-xl"
                        >
                            Cancel
                        </Button>

                        <Button
                            type="submit"
                            disabled={isPending}
                            className="rounded-xl"
                        >
                            {isPending ? (
                                <>
                                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                    Saving...
                                </>
                            ) : (
                                "Save Changes"
                            )}
                        </Button>
                    </div>
                </form>
            </div>
        </div>
    );
}
