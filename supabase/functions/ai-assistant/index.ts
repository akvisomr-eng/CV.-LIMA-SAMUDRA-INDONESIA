// =====================================================================
//  Edge Function: ai-assistant
//  Menjawab pertanyaan bahasa natural tentang data perusahaan (read-only).
//  Deploy:  supabase functions deploy ai-assistant
//  Secret:  supabase secrets set OPENAI_API_KEY=sk-...
//  (bisa diganti Gemini/Anthropic — ubah bagian fetch di bawah)
// =====================================================================
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });

  try {
    const { question } = await req.json();
    if (!question) {
      return json({ error: "question wajib diisi" }, 400);
    }

    // ---- koneksi dengan hak user (RLS berlaku) ----
    const authHeader = req.headers.get("Authorization") ?? "";
    const sb = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_ANON_KEY") ?? "",
      { global: { headers: { Authorization: authHeader } } }
    );

    // ---- ambil konteks ringkas dari view analitik ----
    const [kpi, health, lowStock, ar, expiring] = await Promise.all([
      sb.from("v_dashboard_kpi").select("*").single(),
      sb.from("v_project_health").select("*"),
      sb.from("v_low_stock").select("*").limit(20),
      sb.from("v_ar_aging").select("*").limit(30),
      sb.from("v_cert_expiring").select("*").limit(20),
    ]);

    const context = {
      kpi: kpi.data,
      proyek: health.data,
      stok_kritis: lowStock.data,
      piutang: ar.data,
      sertifikat_akan_habis: expiring.data,
    };

    // ---- panggil LLM ----
    const apiKey = Deno.env.get("OPENAI_API_KEY");
    if (!apiKey) {
      // fallback: jawaban terstruktur tanpa LLM
      return json({ answer: fallbackAnswer(question, context), context, mode: "rule-based" });
    }

    const prompt = `Anda asisten data untuk CV. Lima Samudra Indonesia (galangan kapal & general contractor di Sragen, Jawa Tengah).
Jawab dalam Bahasa Indonesia, ringkas, spesifik, pakai angka dari data. Jika data tidak ada, katakan tidak tersedia.

DATA PERUSAHAAN (JSON):
${JSON.stringify(context).slice(0, 12000)}

PERTANYAAN: ${question}`;

    const res = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
      body: JSON.stringify({
        model: Deno.env.get("OPENAI_MODEL") ?? "gpt-4o-mini",
        temperature: 0.2,
        max_tokens: 700,
        messages: [
          { role: "system", content: "Anda analis bisnis yang teliti dan tidak mengarang data." },
          { role: "user", content: prompt },
        ],
      }),
    });

    if (!res.ok) {
      const t = await res.text();
      return json({ answer: fallbackAnswer(question, context), context, mode: "fallback", warning: t }, 200);
    }

    const out = await res.json();
    return json({
      answer: out.choices?.[0]?.message?.content ?? "Tidak ada jawaban.",
      context,
      mode: "llm",
      tokens: out.usage,
    });

    function json(obj, status = 200) {
      return new Response(JSON.stringify(obj), {
        status,
        headers: { ...CORS, "Content-Type": "application/json" },
      });
    }
  } catch (e) {
    return new Response(JSON.stringify({ error: String(e) }), {
      status: 500,
      headers: { ...CORS, "Content-Type": "application/json" },
    });
  }
});

function fallbackAnswer(q, c) {
  const s = q.toLowerCase();
  const m = n => "Rp " + Number(n || 0).toLocaleString("id-ID");
  const lines = [];
  if (s.includes("proyek")) {
    lines.push(`Proyek berjalan: ${c.kpi?.active_projects ?? "-"} dengan nilai kontrak ${m(c.kpi?.active_contract_value)}.`);
    (c.proyek || []).forEach(p => lines.push(`• ${p.name}: progres ${p.progress}%, serapan biaya ${p.cost_absorption_pct}% (${p.health}).`));
  }
  if (s.includes("stok") || s.includes("material")) {
    lines.push(`Material di bawah minimum: ${(c.stok_kritis || []).length} item.`);
    (c.stok_kritis || []).slice(0, 8).forEach(x => lines.push(`• ${x.name}: stok ${x.stock} ${x.unit} (min ${x.min_stock}) → order ${x.reorder_qty}`));
  }
  if (s.includes("ar") || s.includes("piutang") || s.includes("tagih")) {
    const tot = (c.piutang || []).reduce((a, x) => a + Number(x.outstanding || 0), 0);
    lines.push(`Total piutang terbuka: ${m(tot)} dari ${(c.piutang || []).length} invoice.`);
  }
  if (s.includes("sertifikat") || s.includes("k3")) {
    lines.push(`Sertifikat akan kedaluwarsa: ${(c.sertifikat_akan_habis || []).length} item.`);
    (c.sertifikat_akan_habis || []).slice(0, 6).forEach(x => lines.push(`• ${x.full_name} — ${x.certification} (${x.days_left} hari lagi)`));
  }
  if (!lines.length) {
    lines.push("Ringkasan hari ini:");
    lines.push(`• Proyek aktif: ${c.kpi?.active_projects ?? 0} (nilai ${m(c.kpi?.active_contract_value)})`);
    lines.push(`• Total piutang: ${m(c.kpi?.total_ar)}`);
    lines.push(`• Stok kritis: ${c.kpi?.low_stock_items ?? 0} item`);
    lines.push(`• Pipeline tertimbang: ${m(c.kpi?.weighted_pipeline)}`);
  }
  return lines.join("\n");
}
