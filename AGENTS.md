<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules

- Business writes (orders, batches, stock, inquiries, chat, admin actions) go through security-definer Postgres RPCs in `src/lib/api.ts`; why: keeps role checks and stock changes atomic on the server.
- Roles live only in `public.user_roles` and are checked with `has_role`; why: prevents privilege escalation via profile edits.
- Pages live in `src/components/pages/`, routes in `src/routes/` stay thin wrappers; why: keeps role layouts and guards in one place.
- PDF/Excel reports are generated in the browser (`src/lib/reports.ts`); why: the server runtime is a Worker without Node file libraries.
- Pure business rules shared by pages (page access, pre-order meter, order-again) live in `src/lib/rules.ts` with tests in `src/lib/rules.test.ts`; why: keeps user-facing rules testable without rendering pages.
- Each order line stores its own promo `discount_amount`; totals everywhere use `lineTotal` from `src/lib/rules.ts`; why: prices are read from the current product, so the saved discount keeps paid totals consistent.
- Low-stock alerts fire from a database trigger on product stock changes; why: every path that lowers stock (orders, spoilage, manual edits) alerts without each RPC remembering to.
- Dates in the UI go through `fmtDate`/`fmtDateTime` (date-fns) in `src/lib/format.ts`; why: one consistent date style.
- Official CAFPI wording reused on several pages (impact subtext, MSME support text) lives in `src/lib/cafpi.ts`; why: one source so pages never drift.
- Camera QR scanning (html5-qrcode) is loaded with dynamic import inside the scanner pop-up only; why: the library touches browser APIs and must stay out of server rendering.
