// Project credit: Designed and developed by https://www.mydesignnexus.in/ | mydesignnexus.

export type ProductVideoChapter = {
  id: string;
  title: string;
  time: number;
  end: number;
};

export type ProductVideoConfig = {
  src: string;
  poster: string;
  captions: string;
  chapters: string;
  durationSeconds: number;
  durationLabel: string;
  transcript: string;
  chapterItems: ProductVideoChapter[];
};

export const productVideo: ProductVideoConfig = {
  src: '/manus-storage/public/Lekka-Close-Complete-Feature-Tour-mydesignnexus_44feeba3.mp4',
  poster: '/manus-storage/public/Lekka-Close-Complete-Feature-Tour-mydesignnexus-poster_f9cc5ccf.webp',
  captions: '/captions/lekka-close-feature-tour.en.vtt',
  chapters: '/captions/lekka-close-feature-tour.chapters.vtt',
  durationSeconds: 401.566666667,

  durationLabel: 'Approx. 6 min 42 s',
  transcript: "Meet Lekka Close, a month-end workspace for accounting practices. This tour uses fictional demo records and real app screens. It prepares drafts for professional review, never files returns, and sends no real client messages.\n\nThe sign-in page offers demo accounts for partners, managers, associates, clients and administrators. Choose a role to fill the demo credentials. Each role has its own workspace and permissions.\n\nNew firms begin with their practice name, contact details and password. Account creation leads into guided setup. We are showing the form, not creating another firm during this recording.\n\nPassword recovery starts with the account email. Demo recovery and invitation links are labelled as simulated email. No reset request or private recovery token is created on camera.\n\nThe dashboard brings client progress, upcoming dates, exceptions and credit at risk together. Change the working month to update the practice view. Partners see the practice; associates work with their assigned clients.\n\nThe client portfolio shows businesses, filing frequency, responsibilities and monthly status. Search for Annapoorna to narrow the list, then use the client or period links to inspect its work.\n\nA client's page keeps business details and monthly workspaces together. Choose a period to continue the close. This view separates one business's work from the rest of the portfolio.\n\nThe monthly checklist makes document and review tasks visible beside the status rail. Preparation, review and partner approval are separate responsibilities. We leave checklist decisions and period status unchanged.\n\nPeriod documents show the source files, types, row counts and recorded status for this month. Seeded demo files are examples, not proof that an import ran during this tour.\n\nImports let the team choose a client and document type, then select a source file. Sample downloads and import history are alongside the upload controls. We do not upload or change source records here.\n\nReconciliation compares purchases with G S T R two B. Select exact matches, then differences, to focus the table. Search for Malnad to find supplier invoices. Selecting a row reveals review actions; no acceptance or reconciliation run is submitted.\n\nBank review shows statement narrations, debits, credits and ledger categories. Select unexplained entries to focus the review. Ledger changes are real financial actions, so this recording leaves them unchanged.\n\nBank rules map narration patterns to ledger categories. Open the rule form to see the pattern and ledger fields. Creating and applying a rule changes matching entries; we close the form without saving.\n\nThe sales tab groups recorded outward supplies and their explicit tax amounts. These deterministic summaries come from source records, not generated financial numbers. They do not complete the entire tax return.\n\nThe worksheet is a draft illustration for professional review, not a complete or filed G S T R three B. Open a figure to inspect its linked source records. A qualified professional must verify the tax treatment.\n\nThe review queue brings exceptions and resolution notes together. Select another item to inspect its reference and responsibility. Resolution and approval remain human decisions; we do not resolve any exception on camera.\n\nQueries track the question, client, language, channel and answer. Open a new draft to see its language and message controls. WhatsApp and email delivery inside this demo are simulated; no message is sent.\n\nThe client portal is a separate, business-specific view. It shows the client's own requests and shared documents, rather than the firm's full portfolio. Role changes for this tour happen outside the recorded scenes.\n\nRequests keep the accounting team's questions and response status together. A valid request link opens its reply and attachment form. Private response links are not opened or exposed in this public walkthrough.\n\nClients can choose a document type and share a file with their accounting team. Previously shared documents remain listed below. We show these controls without uploading or changing a document.\n\nThe calendar offers month and list views of configured compliance dates. Switch to the list for a readable schedule. Defaults are editable; always check current GST notifications and portal extensions.\n\nReports summarize client progress, credit at risk and the monthly close. Export controls are available for follow-up review. These reports describe the sample workspace, not verified live-client financial statements.\n\nActivity keeps recorded people, actions, clients and timestamps together. Search the history to follow the work. Seeded demo activity remains labelled as illustrative history, not an action performed by this video.\n\nFirm settings hold the practice name and city. Server-side roles control who may save changes. This tour explains the controls without altering the firm's identity or configuration.\n\nCompliance defaults expose amount and percentage tolerances, invoice date windows, reminders and monthly due dates. These are configurable practice defaults, not hard-coded tax advice. We leave every value unchanged.\n\nTeam settings list members and roles. Open the invitation form to inspect name, email and role choices. Preparers cannot review their own work; partners retain final approval. No invitation is created.\n\nYour account shows identity, workspace role and password recovery. Workspace data settings explain the destructive demo-reset safeguard. We show the warning only; the demo workspace is never reset during recording.\n\nThe living design system shows the palette, typography, controls and motion examples. Switch themes to inspect the dark treatment. The same product-wide provider watermark remains visible in both themes.\n\nAdministrators have a separate organisation and user console. Unrelated private identities are hidden from this recording. System job examples and message delivery are simulated, not evidence of executed automation.\n\nDesigned and developed by my design nexus. Visit my design nexus dot in. Contact us on WhatsApp at plus nine one, eight eight six one, two four one nine eight four. The contact link opens WhatsApp; it never sends a message automatically.",
  chapterItems: [
    { id: "01-welcome", title: "Welcome and demo boundaries", time: 0.000000000, end: 15.266666667 },
    { id: "02-sign-in", title: "Demo sign-in and roles", time: 15.266666667, end: 28.133333333 },
    { id: "03-sign-up", title: "New firm setup", time: 28.133333333, end: 39.633333333 },
    { id: "04-recovery", title: "Password recovery", time: 39.633333333, end: 51.800000000 },
    { id: "05-dashboard", title: "Practice dashboard and period", time: 51.800000000, end: 65.066666667 },
    { id: "06-clients", title: "Search the client portfolio", time: 65.066666667, end: 76.933333333 },
    { id: "07-client-detail", title: "Client details and periods", time: 76.933333333, end: 88.500000000 },
    { id: "08-checklist", title: "Checklist and review stages", time: 88.500000000, end: 101.766666667 },
    { id: "09-documents", title: "Period source documents", time: 101.766666667, end: 113.300000000 },
    { id: "10-imports", title: "Import controls and sample files", time: 113.300000000, end: 126.900000000 },
    { id: "11-reconciliation", title: "Purchase matching, filters and selection", time: 126.900000000, end: 144.866666667 },
    { id: "12-bank", title: "Bank review and unexplained entries", time: 144.866666667, end: 159.333333333 },
    { id: "13-rules", title: "Bank categorisation rules", time: 159.333333333, end: 172.533333333 },
    { id: "14-sales", title: "Sales summaries", time: 172.533333333, end: 186.333333333 },
    { id: "15-worksheet", title: "Draft worksheet and source trace", time: 186.333333333, end: 199.633333333 },
    { id: "16-review", title: "Exception review", time: 199.633333333, end: 213.466666667 },
    { id: "17-queries", title: "Multilingual client-query drafts", time: 213.466666667, end: 227.100000000 },
    { id: "18-portal", title: "Separate client portal", time: 227.100000000, end: 239.600000000 },
    { id: "19-requests", title: "Client requests", time: 239.600000000, end: 251.866666667 },
    { id: "20-portal-documents", title: "Client document sharing", time: 251.866666667, end: 262.566666667 },
    { id: "21-calendar", title: "Compliance calendar", time: 262.566666667, end: 274.733333333 },
    { id: "22-reports", title: "Practice reports", time: 274.733333333, end: 287.933333333 },
    { id: "23-activity", title: "Activity and audit history", time: 287.933333333, end: 301.633333333 },
    { id: "24-firm", title: "Firm settings", time: 301.633333333, end: 312.600000000 },
    { id: "25-compliance", title: "Compliance defaults", time: 312.600000000, end: 328.433333333 },
    { id: "26-team", title: "Team and permissions", time: 328.433333333, end: 342.933333333 },
    { id: "27-account", title: "Account and workspace safeguards", time: 342.933333333, end: 356.966666667 },
    { id: "28-design", title: "Design system and themes", time: 356.966666667, end: 370.000000000 },
    { id: "29-admin", title: "Platform administration", time: 370.000000000, end: 383.066666667 },
    { id: "30-contact", title: "mydesignnexus and WhatsApp contact", time: 383.066666667, end: 401.566666667 },
  ],
};
