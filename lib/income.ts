export const incomeTypes = ["salary","bonus","freelance","business","gift","other"] as const;
export type IncomeType=typeof incomeTypes[number];
export type IncomeTransaction={id:string;income_type:IncomeType;amount:string;received_date:string;source:string|null;description:string|null;notes:string|null;salary_period:string|null;created_at:string;archived_at:string|null;account_id?:string|null};
