import type { DecisionRequest } from "../engines/types";

export type DocType = "contract" | "invoice" | "support_ticket";
export type Team = "legal" | "finance" | "customer_support" | "engineering" | "procurement";

export type ClassifierQuestions = { docType: DocType; team: Team };

export const DOC_TYPES: Record<DocType, string> = {
  contract: "A legal agreement, NDA, MSA, amendment or terms between parties",
  invoice: "A bill or request for payment listing amounts due",
  support_ticket: "A customer asking for help or reporting a problem",
};

export const TEAMS: Record<Team, string> = {
  legal: "Reviews agreements, NDAs, liability, IP and compliance terms",
  finance: "Pays supplier invoices, handles billing, refunds and accounting",
  customer_support: "Helps customers with accounts, how-to questions and orders",
  engineering: "Fixes bugs, outages, API errors and technical incidents",
  procurement: "Negotiates supplier pricing, renewals and purchase orders",
};

export const DOC_LABEL: Record<DocType, string> = {
  contract: "Contract",
  invoice: "Invoice",
  support_ticket: "Support ticket",
};

export const TEAM_LABEL: Record<Team, string> = {
  legal: "Legal",
  finance: "Finance",
  customer_support: "Customer Support",
  engineering: "Engineering",
  procurement: "Procurement",
};

export interface SampleDocument {
  id: string;
  title: string;
  body: string;
  expected: { docType: DocType; team: Team };
}

/** Synthetic sample documents. All names and companies are fictional. */
export const SAMPLE_DOCUMENTS: SampleDocument[] = [
  {
    id: "nda",
    title: "Mutual NDA – Northwind Robotics",
    body: `MUTUAL NON-DISCLOSURE AGREEMENT
This Agreement is entered into as of 3 March by and between Northwind Robotics Ltd. ("Discloser") and the Recipient. Each party agrees to hold the other's Confidential Information in strict confidence for a period of three (3) years. Section 7 (Limitation of Liability) and Section 9 (Governing Law: England and Wales) apply. Please review and countersign.`,
    expected: { docType: "contract", team: "legal" },
  },
  {
    id: "renewal",
    title: "SaaS renewal order form",
    body: `ORDER FORM – RENEWAL
Customer: Encorp Demo GmbH. Subscription term: 12 months starting 1 July. Seats: 250 at €18/seat/month (list €22). This Order Form is governed by the Master Subscription Agreement dated last year. Vendor proposes a 4% uplift on renewal unless signed before 15 June. Please confirm the commercial terms.`,
    expected: { docType: "contract", team: "procurement" },
  },
  {
    id: "invoice-cloud",
    title: "Invoice INV-20931 – Cumulus Hosting",
    body: `INVOICE INV-20931
Bill to: Accounts Payable. Issue date: 01 Nov. Due date: 30 Nov.
Dedicated compute (Oct) .......... $4,200.00
Object storage 38 TB ............. $  874.00
Support plan ..................... $  300.00
TOTAL DUE ........................ $5,374.00
Pay by bank transfer, IBAN DE89 3704 0044 0532 0130 00, reference INV-20931.`,
    expected: { docType: "invoice", team: "finance" },
  },
  {
    id: "invoice-overdue",
    title: "Second reminder – unpaid invoice",
    body: `Dear customer, our records show invoice #7781 for £1,920.00 (catering services, 14 September event) is now 21 days overdue. Please arrange payment within 7 days to avoid a late fee of 2%. Remittance details are attached. Kind regards, Greenleaf Catering Accounts Team.`,
    expected: { docType: "invoice", team: "finance" },
  },
  {
    id: "ticket-login",
    title: "Can't log in after password reset",
    body: `Hi there, I reset my password this morning but the login page keeps saying "invalid credentials". I've tried two browsers. My username is maria.k and I need to download my receipts today for an expense report. Can someone help? Thanks, Maria`,
    expected: { docType: "support_ticket", team: "customer_support" },
  },
  {
    id: "ticket-api",
    title: "API returning 500 since deploy",
    body: `URGENT: Since about 09:40 UTC every POST to /v2/orders returns HTTP 500 with "upstream timeout". Our checkout is down for all customers. Request IDs: 7f3a-91c2, 7f3a-91c9. Nothing changed on our side. Please escalate to your on-call engineers.`,
    expected: { docType: "support_ticket", team: "engineering" },
  },
  {
    id: "ticket-refund",
    title: "Charged twice for my order",
    body: `Hello, I was charged twice for order #55012 (two identical charges of $89.99 on my card). Please refund the duplicate payment. I've attached a screenshot of my bank statement.`,
    expected: { docType: "support_ticket", team: "finance" },
  },
  {
    id: "dpa",
    title: "Data Processing Addendum v3",
    body: `DATA PROCESSING ADDENDUM
This Addendum forms part of the Agreement between Customer (Controller) and Supplier (Processor) and reflects the parties' agreement on the processing of Personal Data under the GDPR. Annex II lists technical and organisational measures. Sub-processors may be engaged with 30 days' prior notice. Standard Contractual Clauses (Module 2) are incorporated by reference.`,
    expected: { docType: "contract", team: "legal" },
  },
  {
    id: "invoice-freelance",
    title: "Freelance design – October",
    body: `Invoice no. 2024-118 from Studio Kova (VAT ID BG204512345)
Services: brand illustrations, 32 hours x €55 = €1,760.00
VAT 20%: €352.00
Total: €2,112.00 – payment terms 14 days.`,
    expected: { docType: "invoice", team: "finance" },
  },
];

export function classifierRequest(text: string): DecisionRequest<ClassifierQuestions> {
  return {
    state: `Incoming document:\n"""\n${text.trim()}\n"""`,
    questions: {
      docType: {
        instructions: "What kind of document is this?",
        options: DOC_TYPES,
      },
      team: {
        instructions:
          "Which team should receive and handle this document? Pick the team best placed to act on it.",
        options: TEAMS,
      },
    },
  };
}

const KEYWORDS: Record<DocType, RegExp> = {
  contract: /agreement|addendum|order form|hereby|governed by|clauses|countersign|term[s]? /i,
  invoice: /invoice|total due|amount due|vat|overdue|remittance|payment terms|iban/i,
  support_ticket: /help|can't|cannot|error|refund|charged|urgent|issue|problem|log ?in/i,
};

/** Keyword heuristic used only by the offline simulator. */
export function heuristicClassify(text: string): { docType: DocType; team: Team } {
  const scores = (Object.keys(KEYWORDS) as DocType[]).map(
    (t) => [t, (text.match(new RegExp(KEYWORDS[t], "gi")) ?? []).length] as const,
  );
  const docType = [...scores].sort((a, b) => b[1] - a[1])[0][0];
  let team: Team;
  if (docType === "invoice") team = "finance";
  else if (docType === "contract")
    team = /renewal|seats|uplift|pricing/i.test(text) ? "procurement" : "legal";
  else if (/refund|charged|payment/i.test(text)) team = "finance";
  else if (/\b(api|500|outage|down|timeout|http)\b/i.test(text)) team = "engineering";
  else team = "customer_support";
  return { docType, team };
}
