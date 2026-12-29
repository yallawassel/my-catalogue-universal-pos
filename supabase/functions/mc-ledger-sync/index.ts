// Raffi — receives client accounts, invoices and account movements from the shop's Windows agent.
// One-way: nothing is ever sent back to the POS. Same connector key as mc-pos-connector (only its hash is stored).
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { "Content-Type": "application/json" } });
const str = (v: unknown, n = 200) => String(v ?? "").trim().slice(0, n);
const num = (v: unknown) => { const n = Number(v ?? 0); return Number.isFinite(n) ? Math.round(n * 10000) / 10000 : 0; };
const date = (v: unknown) => /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d$/.test(String(v)) ? String(v) : null;
const arr = (v: unknown) => (Array.isArray(v) ? v : []) as Record<string, unknown>[];
Deno.serve(async (req) => {
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);
  const ck = (req.headers.get("x-connector-key") || "").trim();
  if (!/^mcpos_[a-f0-9]{48}$/.test(ck)) return json({ error: "Missing or invalid connector key." }, 401);
  if (Number(req.headers.get("content-length") || 0) > 6_000_000) return json({ error: "Request too large." }, 413);
  const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
  const h = [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(ck)))].map((b) => b.toString(16).padStart(2, "0")).join("");
  const { data: k } = await db.from("mc_saas_pos_agent_keys").select("business_id,permission,revoked_at").eq("key_hash", h).maybeSingle();
  if (!k || k.revoked_at) return json({ error: "This connector key is not valid or has been revoked." }, 401);
  if (k.permission === "price") return json({ error: "This key can only update prices." }, 403);
  const business_id = k.business_id;
  const { data: st } = await db.from("mc_saas_ledger_state").select("enabled").eq("business_id", business_id).maybeSingle();
  if (!st?.enabled) return json({ error: "Client accounts are not turned on for this shop." }, 403);
  let b: Record<string, unknown>; try { b = await req.json(); } catch { return json({ error: "Invalid JSON body." }, 400); }
  const book = str(b.book, 40), run_id = str(b.run_id, 40);
  if (!/^\w+$/.test(book) || !run_id) return json({ error: "book and run_id are required." }, 400);
  const base = { business_id, book, run_id };
  const T = { a: "mc_saas_ledger_accounts", i: "mc_saas_ledger_invoices", e: "mc_saas_ledger_entries" };
  if (b.action === "push") {
    const acc = arr(b.accounts).map((x) => ({ ...base, account_id: str(x.id, 30), name: str(x.name), phone: str(x.phone, 80), address: str(x.address), balance_usd: num(x.balance), last_invoice_at: date(x.last_invoice), last_payment_at: date(x.last_payment) })).filter((x) => x.account_id);
    const inv = arr(b.invoices).map((x) => ({ ...base, inv_type: str(x.type, 20), inv_id: num(x.id), type_name: str(x.type_name, 80), number: str(x.number, 60), inv_date: date(x.date), account_id: str(x.account, 30), client_name: str(x.client), subtotal_usd: num(x.subtotal), discount_usd: num(x.discount), vat_usd: num(x.vat), total_usd: num(x.total), rate: num(x.rate), remarks: str(x.remarks, 500),
      lines: arr(x.lines).slice(0, 1000).map((l) => ({ n: str(l.n), u: str(l.u, 40), q: num(l.q), p: num(l.p), d: num(l.d), t: num(l.t) })) }));
    const ent = arr(b.entries).map((x) => ({ ...base, jr_type: str(x.type, 20), jr_id: num(x.id), row_nb: num(x.row), account_id: str(x.account, 30), type_name: str(x.type_name, 80), entry_date: date(x.date), description: str(x.desc, 300), debit_usd: num(x.debit), credit_usd: num(x.credit) }));
    if (inv.some((x) => !x.inv_date || !x.inv_type) || ent.some((x) => !x.entry_date || !x.jr_type)) return json({ error: "A row has no valid date or type." }, 400);
    for (const [t, rows] of [[T.a, acc], [T.i, inv], [T.e, ent]] as const) {
      if (!rows.length) continue;
      const { error } = await db.from(t).upsert(rows as never[]); if (error) return json({ error: error.message }, 500);
    }
    for (const x of arr(b.removed)) {
      const [kind, ty, id, row] = str(x.key, 80).split(":");
      let q = db.from(kind === "a" ? T.a : kind === "i" ? T.i : T.e).delete().eq("business_id", business_id).eq("book", book);
      if (kind === "a") q = q.eq("account_id", ty); else if (kind === "i") q = q.eq("inv_type", ty).eq("inv_id", Number(id)); else if (kind === "e") q = q.eq("jr_type", ty).eq("jr_id", Number(id)).eq("row_nb", Number(row)); else continue;
      const { error } = await q; if (error) return json({ error: error.message }, 500);
    }
    return json({ ok: true, accounts: acc.length, invoices: inv.length, entries: ent.length });
  }
  if (b.action === "finish") {
    // after a complete send, rows that were not part of it no longer exist in the POS
    if (b.full === true) for (const t of Object.values(T)) { const { error } = await db.from(t).delete().eq("business_id", business_id).eq("book", book).neq("run_id", run_id); if (error) return json({ error: error.message }, 500); }
    const { error } = await db.from("mc_saas_ledger_state").update({ latest_book: book, last_sync_at: new Date().toISOString(), counts: b.counts ?? {} }).eq("business_id", business_id);
    return error ? json({ error: error.message }, 500) : json({ ok: true });
  }
  return json({ error: "Unsupported action." }, 400);
});
