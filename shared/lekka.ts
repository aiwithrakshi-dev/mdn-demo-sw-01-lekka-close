// Project credit: Designed and developed by https://www.mydesignnexus.in/ | mydesignnexus
export const APP_NAME = "Lekka Close";
export const DRAFT_NOTICE = "Draft for professional review. Verify against current GST notifications. Not a filed return.";
export type Role = "partner" | "manager" | "associate" | "client" | "admin";
export type PeriodStatus = "not_started" | "data_received" | "reconciling" | "prepared" | "reviewed" | "ready_to_file" | "filed";
export type ReconStatus = "exact" | "with_differences" | "books_only" | "gstr2b_only" | "duplicate" | "ignored";
export interface User { id: string; email: string; name: string; role: Role; orgId: string; clientId?: string; }
export interface Firm { id: string; name: string; city: string; isDemo: boolean; }
export interface Client { id: string; orgId: string; name: string; legalName: string; gstin: string; industry: string; frequency: "Monthly" | "QRMP"; owner: string; ownerInitials: string; status: PeriodStatus; exceptions: number; itcAtRiskPaise: number; dueDate: string; language: "en" | "kn" | "hi"; email: string; phone: string; software: string; }
export interface ReconLine { id: string; clientId: string; supplier: string; gstin: string; invoiceNo: string; date: string; booksPaise: number; gstr2bPaise: number; taxPaise: number; status: ReconStatus; decided: boolean; }
export interface BankTxn { id: string; date: string; narration: string; counterparty: string; debitPaise: number; creditPaise: number; ledger: string; status: "categorised" | "suggested" | "unexplained"; }
export interface Exception { id: string; clientId: string; clientName: string; kind: string; title: string; amountPaise: number; status: "open" | "query_sent" | "waiting_client" | "resolved" | "accepted_risk"; owner: string; invoiceNo: string; note?: string; }
export interface ClientQuery { id: string; clientId: string; clientName: string; subject: string; body: string; channel: "whatsapp" | "email"; language: "en" | "kn" | "hi"; status: "draft" | "sent" | "answered" | "closed"; sentAt: string; answer?: string; token?: string; }
export interface Document { id: string; clientId: string; filename: string; kind: string; rows: number; status: "parsed" | "uploaded" | "failed"; createdAt: string; }
export interface Activity { id: string; actor: string; action: string; clientName: string; time: string; type: string; }
export interface Rule { id: string; pattern: string; ledger: string; direction: string; hits: number; enabled: boolean; }
export interface Period { clientId: string; yyyymm: string; status: PeriodStatus; preparedBy?: string; reviewedBy?: string; arn?: string; checklist: { id: string; label: string; done: boolean; auto: boolean; }[]; }
export interface Worksheet { rows: { section: string; label: string; taxablePaise: number; igstPaise: number; cgstPaise: number; sgstPaise: number; cessPaise: number; sourceIds: string[]; }[]; version: number; locked: boolean; }
export interface WorkspaceData { user: User; firm: Firm; clients: Client[]; exceptions: Exception[]; queries: ClientQuery[]; activities: Activity[]; rules: Rule[]; documents: Document[]; period: string; }
export interface PeriodData { client: Client; period: Period; recon: ReconLine[]; bank: BankTxn[]; documents: Document[]; queries: ClientQuery[]; exceptions: Exception[]; worksheet: Worksheet; }
export interface ApiError { error: { code: string; message: string; }; }
