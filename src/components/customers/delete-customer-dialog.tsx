
"use client";

import { useState } from "react";
import { AlertTriangle, Loader2 } from "lucide-react";

import type { Customer } from "@/types/customer";
import { useCustomers } from "./customer-provider";
import { deleteCustomer as deleteCustomerAction } from "@/lib/auth/customers/actions";
import { Button } from "@/components/ui/button";

type DeleteCustomerDialogProps = {
    customer: Customer | null;
    open: boolean;
    onClose: () => void;
};

export function DeleteCustomerDialog({
    customer,
    open,
    onClose,
}: DeleteCustomerDialogProps) {
    const { deleteCustomer: deleteLocalCustomer } = useCustomers();

    const [error, setError] = useState("");
    const [isDeleting, setIsDeleting] = useState(false);

    if (!open || !customer) return null;

    // Capture the non-null customer for the async handler.
    const selectedCustomer = customer;

    async function handleDelete() {
        setError("");
        setIsDeleting(true);

        try {
            const result = await deleteCustomerAction(selectedCustomer.id);

            if (!result.success) {
                setError(result.message);
                return;
            }

            // Update the dashboard after successful database deletion.
            deleteLocalCustomer(selectedCustomer.id);

            onClose();
        } catch (error) {
            console.error("Customer deletion failed:", error);
            setError("Unable to delete customer. Please try again.");
        } finally {
            setIsDeleting(false);
        }
    }

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
            onMouseDown={(event) => {
                if (event.target === event.currentTarget && !isDeleting) {
                    onClose();
                }
            }}
        >
            <div
                role="alertdialog"
                aria-modal="true"
                aria-labelledby="delete-customer-title"
                className="w-full max-w-md rounded-2xl border border-border bg-background p-6 shadow-xl"
            >
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-red-500/10 text-red-600">
                    <AlertTriangle className="h-6 w-6" />
                </div>

                <h2
                    id="delete-customer-title"
                    className="mt-4 text-xl font-semibold"
                >
                    Delete Customer?
                </h2>

                <p className="mt-2 text-sm text-muted-foreground">
                    Are you sure you want to delete{" "}
                    <span className="font-semibold text-foreground">
                        {selectedCustomer.name}
                    </span>
                    ? This action cannot be undone.
                </p>

                {error && (
                    <p
                        role="alert"
                        className="mt-4 rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive"
                    >
                        {error}
                    </p>
                )}

                <div className="mt-6 flex justify-end gap-3">
                    <Button
                        type="button"
                        variant="outline"
                        onClick={onClose}
                        disabled={isDeleting}
                        className="rounded-xl"
                    >
                        Cancel
                    </Button>

                    <Button
                        type="button"
                        variant="destructive"
                        onClick={handleDelete}
                        disabled={isDeleting}
                        className="rounded-xl"
                    >
                        {isDeleting ? (
                            <>
                                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                Deleting...
                            </>
                        ) : (
                            "Delete Customer"
                        )}
                    </Button>
                </div>
            </div>
        </div>
    );
}

