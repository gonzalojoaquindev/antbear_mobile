export type PlannedTransaction = {
    id: string;
    description?: string;
    comments?: string;
    amount: number;
    first_payment: string;
    repeat: boolean;
    every?: number;
    interval?: string;
    ends?: number;
};

export type ScheduledTransaction = {
    id: string;
    planned_id: string;
    repetition: number;
    planned_date: string;
    comments?: string;
    status: "pending";
    created_at: string;
    updated_at: string;
    deleted_at?: string | null;
    is_synced: number;
};