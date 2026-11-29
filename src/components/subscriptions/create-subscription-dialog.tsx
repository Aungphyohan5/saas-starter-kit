
"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { createSubscription } from "@/lib/auth/subscriptions/actions";

type CustomerOption = {
    id: string;
    name: string;
    email: string;
};

type CreateSubscriptionDialogProps = {
    customers: CustomerOption[];
};

export function CreateSubscriptionDialog({
    customers,
}: CreateSubscriptionDialogProps) {
    const router = useRouter();

    const [open, setOpen] = useState(false);
    const [error, setError] = useState("");
    const [isPending, startTransition] = useTransition();

    const [customerId, setCustomerId] = useState("");
    const [plan, setPlan] = useState("STARTER");
    const [price, setPrice] = useState("0");
    const [billingInterval, setBillingInterval] = useState("MONTHLY");
    const [status, setStatus] = useState("INCOMPLETE");

    function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setError("");

        if (!customerId) {
            setError("Please select a customer.");
            return;
        }

        const priceNumber = Number(price);

        if (!Number.isFinite(priceNumber) || priceNumber < 0) {
            setError("Please enter a valid price.");
            return;
        }

        startTransition(async () => {
            const result = await createSubscription({
                customerId,
                plan,
                priceCents: Math.round(priceNumber * 100),
                currency: "cad",
                billingInterval,
                status,
            });

            if (!result.success) {
                setError(result.error ?? "Unable to create subscription.");
                return;
            }

            setOpen(false);
            setCustomerId("");
            setPlan("STARTER");
            setPrice("0");
            setBillingInterval("MONTHLY");
            setStatus("INCOMPLETE");

            router.refresh();
        });
    }

    return (
        <>
            <button
                type="button"
                onClick={() => setOpen(true)}
                disabled={customers.length === 0}
                className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
            >
                + Create Subscription
            </button>

            {open && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
                    <div className="w-full max-w-lg rounded-2xl border bg-background p-6 shadow-xl">
                        <div className="mb-6 flex items-center justify-between">
                            <div>
                                <h2 className="text-xl font-semibold">
                                    Create Subscription
                                </h2>
                                <p className="mt-1 text-sm text-muted-foreground">
                                    Assign a subscription to a customer.
                                </p>
                            </div>

                            <button
                                type="button"
                                onClick={() => {
                                    setOpen(false);
                                    setError("");
                                }}
                                className="rounded-md px-3 py-1 text-xl text-muted-foreground hover:bg-muted"
                                aria-label="Close dialog"
                            >
                                ×
                            </button>
                        </div>

                        <form onSubmit={handleSubmit} className="space-y-4">
                            <div>
                                <label className="mb-2 block text-sm font-medium">
                                    Customer
                                </label>
                                <select
                                    value={customerId}
                                    onChange={(event) =>
                                        setCustomerId(event.target.value)
                                    }
                                    required
                                    className="w-full rounded-lg border bg-background px-3 py-2 text-sm"
                                >
                                    <option value="">Select a customer</option>
                                    {customers.map((customer) => (
                                        <option
                                            key={customer.id}
                                            value={customer.id}
                                        >
                                            {customer.name} ({customer.email})
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div>
                                <label className="mb-2 block text-sm font-medium">
                                    Plan
                                </label>
                                <select
                                    value={plan}
                                    onChange={(event) =>
                                        setPlan(event.target.value)
                                    }
                                    className="w-full rounded-lg border bg-background px-3 py-2 text-sm"
                                >
                                    <option value="STARTER">Starter</option>
                                    <option value="PRO">Pro</option>
                                    <option value="BUSINESS">Business</option>
                                </select>
                            </div>

                            <div>
                                <label className="mb-2 block text-sm font-medium">
                                    Price (CAD)
                                </label>
                                <input
                                    type="number"
                                    min="0"
                                    step="0.01"
                                    value={price}
                                    onChange={(event) =>
                                        setPrice(event.target.value)
                                    }
                                    required
                                    className="w-full rounded-lg border bg-background px-3 py-2 text-sm"
                                />
                            </div>

                            <div>
                                <label className="mb-2 block text-sm font-medium">
                                    Billing Interval
                                </label>
                                <select
                                    value={billingInterval}
                                    onChange={(event) =>
                                        setBillingInterval(event.target.value)
                                    }
                                    className="w-full rounded-lg border bg-background px-3 py-2 text-sm"
                                >
                                    <option value="MONTHLY">Monthly</option>
                                    <option value="YEARLY">Yearly</option>
                                </select>
                            </div>

                            <div>
                                <label className="mb-2 block text-sm font-medium">
                                    Status
                                </label>
                                <select
                                    value={status}
                                    onChange={(event) =>
                                        setStatus(event.target.value)
                                    }
                                    className="w-full rounded-lg border bg-background px-3 py-2 text-sm"
                                >
                                    <option value="INCOMPLETE">Incomplete</option>
                                    <option value="ACTIVE">Active</option>
                                    <option value="TRIALING">Trialing</option>
                                </select>
                            </div>

                            {error && (
                                <p className="rounded-lg bg-red-500/10 p-3 text-sm text-red-600">
                                    {error}
                                </p>
                            )}

                            <div className="flex justify-end gap-3 pt-2">
                                <button
                                    type="button"
                                    onClick={() => setOpen(false)}
                                    className="rounded-lg border px-4 py-2 text-sm font-medium hover:bg-muted"
                                >
                                    Cancel
                                </button>

                                <button
                                    type="submit"
                                    disabled={isPending || customers.length === 0}
                                    className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-90 disabled:opacity-50"
                                >
                                    {isPending ? "Creating..." : "Create Subscription"}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </>
    );
}
