import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

// My Catalogue — AI Studio (v10)
// Actions: chat · generate_image · edit_image · pro_photo (bulk "phone photo → catalogue photo") · try_on (garment → photo of a model wearing it)
// Credits are deducted before the provider call and refunded automatically on failure.
// Real provider cost (from OpenAI usage) is stored on every image job for margin reports.

const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type", "Access-Control-Allow-Methods": "POST, OPTIONS" };
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });
const env = (k: string, d = "") => Deno.env.get(k) || d;
const OPENAI_API_KEY = env("OPENAI_API_KEY");
const SUPABASE_URL = env("SUPABASE_URL");
const SUPABASE_ANON_KEY = env("SUPABASE_ANON_KEY");
const SUPABASE_SERVICE_ROLE_KEY = env("SUPABASE_SERVICE_ROLE_KEY");
// USD per 1M tokens (GPT Image 2.5 list prices; override with secrets if OpenAI changes them)
const RATE_TEXT_IN = Number(env("AI_RATE_TEXT_INPUT_PER_M", "5"));
const RATE_IMAGE_IN = Number(env("AI_RATE_IMAGE_INPUT_PER_M", "8"));
const RATE_IMAGE_OUT = Number(env("AI_RATE_IMAGE_OUTPUT_PER_M", "30"));

const BACKGROUNDS: Record<string, string> = {
  white: "a seamless pure white (#FFFFFF) studio background",
  light: "a seamless soft light-grey studio background",
  warm: "a seamless warm cream studio background",
  studio: "a seamless white studio background with a gentle spotlight gradient",
};

function costOf(usage: any): number | null {
  if (!usage) return null;
  const d = usage.input_tokens_details || {};
  const textIn = Number(d.text_tokens ?? 0), imageIn = Number(d.image_tokens ?? 0);
  const inputOther = Math.max(0, Number(usage.input_tokens ?? 0) - textIn - imageIn);
  const out = Number(usage.output_tokens ?? 0);
  return Math.round(((textIn + inputOther) * RATE_TEXT_IN + imageIn * RATE_IMAGE_IN + out * RATE_IMAGE_OUT) / 1e6 * 100000) / 100000;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);
  if (!OPENAI_API_KEY || !SUPABASE_URL || !SUPABASE_ANON_KEY || !SUPABASE_SERVICE_ROLE_KEY) return json({ error: "AI service is not configured. Ask the platform administrator to configure the Edge Function secrets." }, 503);
  const auth = req.headers.get("Authorization") || "";
  if (!auth.startsWith("Bearer ")) return json({ error: "Sign in is required." }, 401);
  const userClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, { global: { headers: { Authorization: auth } }, auth: { persistSession: false } });
  const admin = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
  const { data: userData, error: userError } = await userClient.auth.getUser();
  if (userError || !userData.user) return json({ error: "Your session is invalid or expired. Sign in again." }, 401);

  let body: Record<string, any>;
  try { body = await req.json(); } catch { return json({ error: "Invalid request body." }, 400); }
  const action = String(body.action || "");
  const businessId = String(body.business_id || "");
  let prompt = String(body.prompt || "").trim();
  if (!["chat", "generate_image", "edit_image", "pro_photo", "try_on"].includes(action)) return json({ error: "Unsupported AI action." }, 400);
  if ((action === "pro_photo" || action === "try_on") && !prompt) prompt = String(body.product_name || "product").slice(0, 200);
  if (!businessId || !prompt || prompt.length > 5000) return json({ error: "Business and prompt are required. Prompts must be under 5,000 characters." }, 400);
  const { data: membership, error: memberError } = await admin.from("mc_saas_members").select("business_id,role").eq("business_id", businessId).eq("user_id", userData.user.id).maybeSingle();
  if (memberError || !membership) return json({ error: "You do not have access to this business." }, 403);
  const { data: business, error: businessError } = await admin.from("mc_saas_businesses").select("company_name,description,currency").eq("id", businessId).maybeSingle();
  if (businessError || !business) return json({ error: "Business not found." }, 404);

  // Image actions stay switched off until the platform owner sets AI_IMAGE_GENERATION_ENABLED=true.
  const imageAction = action !== "chat";
  if (imageAction && env("AI_IMAGE_GENERATION_ENABLED") !== "true") {
    return json({ error: "AI photos are switched off by the platform owner right now. No credits were deducted." }, 503);
  }
  const proQuality = action === "pro_photo" && String(body.quality) === "high" ? "high" : "medium";
  const credits = action === "chat" ? 1
    : action === "generate_image" ? Math.max(1, Number(env("AI_IMAGE_GENERATE_CREDITS", "2")))
    : action === "edit_image" ? Math.max(1, Number(env("AI_IMAGE_EDIT_CREDITS", "3")))
    : action === "try_on" ? Math.max(1, Number(env("AI_TRY_ON_CREDITS", "3"))) + Math.min(2, Array.isArray(body.extra_images) ? body.extra_images.length : 0)
    : proQuality === "high" ? Math.max(1, Number(env("AI_PRO_PHOTO_HIGH_CREDITS", "2"))) : Math.max(1, Number(env("AI_PRO_PHOTO_CREDITS", "1")));

  // Validate the uploaded photo before charging anything
  let binary: Uint8Array | null = null, mime = "image/jpeg";
  if (action === "edit_image" || action === "pro_photo" || action === "try_on") {
    const b64 = String(body.image_base64 || "");
    mime = String(body.image_mime || "image/jpeg");
    if (!b64 || b64.length > 14_000_000 || !["image/jpeg", "image/png", "image/webp"].includes(mime)) return json({ error: "Upload a JPEG, PNG or WebP photo smaller than 10 MB. No credits were deducted." }, 400);
    try { binary = Uint8Array.from(atob(b64), c => c.charCodeAt(0)); } catch { return json({ error: "The photo could not be read. No credits were deducted." }, 400); }
  }
  // try_on: up to 2 more garments worn together (e.g. a shirt under the jacket)
  const extras: { bin: Uint8Array; mime: string }[] = [];
  if (action === "try_on" && Array.isArray(body.extra_images)) {
    for (const x of body.extra_images.slice(0, 2)) {
      const b = String(x?.image_base64 || ""), m = String(x?.image_mime || "image/jpeg");
      if (!b || b.length > 14_000_000 || !["image/jpeg", "image/png", "image/webp"].includes(m)) return json({ error: "Each extra clothing photo must be a JPEG, PNG or WebP under 10 MB. No credits were deducted." }, 400);
      try { extras.push({ bin: Uint8Array.from(atob(b), c => c.charCodeAt(0)), mime: m }); } catch { return json({ error: "An extra photo could not be read. No credits were deducted." }, 400); }
    }
  }

  const { data: job, error: jobError } = await admin.from("mc_saas_ai_jobs").insert({ business_id: businessId, user_id: userData.user.id, job_type: action, status: "processing", prompt: prompt.slice(0, 5000), credits_charged: credits }).select("id").single();
  if (jobError || !job) return json({ error: "Could not create the AI job record." }, 500);
  const { error: consumeError } = await userClient.rpc("mc_saas_ai_consume_credits", { p_business_id: businessId, p_credits: credits, p_action: action, p_reference_id: job.id });
  if (consumeError) { await admin.from("mc_saas_ai_jobs").update({ status: "failed", error_message: consumeError.message, completed_at: new Date().toISOString() }).eq("id", job.id); return json({ error: consumeError.message, credits_needed: credits }, 402); }

  try {
    if (action === "chat") {
      const history = Array.isArray(body.history) ? body.history.slice(-10).filter((m: any) => ["user", "assistant"].includes(m?.role) && typeof m?.content === "string").map((m: any) => ({ role: m.role, content: m.content.slice(0, 3000) })) : [];
      const input = [...history, { role: "user", content: prompt }];
      const response = await fetch("https://api.openai.com/v1/responses", { method: "POST", headers: { Authorization: `Bearer ${OPENAI_API_KEY}`, "Content-Type": "application/json" }, body: JSON.stringify({ model: env("OPENAI_TEXT_MODEL", "gpt-5.5"), instructions: `You are the My Catalogue AI assistant for ${business.company_name}. Help the business owner improve their product catalogue. Give practical, concise, professional advice. Do not claim to have changed products, prices, stock, orders, templates or settings. You may draft product descriptions, suggest categories, translate text, and recommend visual directions. Always ask the user to review and approve changes. Business description: ${business.description || "Not provided"}. Currency: ${business.currency || "USD"}.`, input, max_output_tokens: 700 }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result?.error?.message || `OpenAI request failed (${response.status}).`);
      const answer = String(result.output_text || result.output?.flatMap((o: any) => o.content || []).filter((c: any) => c.type === "output_text").map((c: any) => c.text).join("\n") || "I could not produce a text response.");
      await admin.from("mc_saas_ai_jobs").update({ status: "completed", provider_model: env("OPENAI_TEXT_MODEL", "gpt-5.5"), provider_usage: result.usage ?? null, completed_at: new Date().toISOString() }).eq("id", job.id);
      return json({ answer, job_id: job.id, credits_charged: credits });
    }

    const imageModel = action === "generate_image" ? env("OPENAI_IMAGE_MODEL", "gpt-image-2.5-flare") : env("OPENAI_IMAGE_EDIT_MODEL", "gpt-image-2.5-sunburst");
    let imagePrompt: string, quality = "high";
    if (action === "pro_photo") {
      const bg = BACKGROUNDS[String(body.background)] || BACKGROUNDS.white;
      imagePrompt = `Turn this phone photo into a professional e-commerce catalogue photograph of the SAME product${body.product_name ? ` (${String(body.product_name).slice(0, 120)})` : ""}. ` +
        `Keep the product exactly as it is: identical shape, proportions, colours, materials, packaging, labels, logos and printed text — do not redesign, rename or add anything. ` +
        `Remove the original background and surroundings, hands and clutter. Place the product on ${bg}, centred, filling about 80% of a square frame, ` +
        `with even soft studio lighting, accurate colours, sharp focus and a subtle natural shadow under it. No props, no extra objects, no added text or watermarks.`;
      quality = proQuality;
    } else if (action === "try_on") {
      const pick = (v: unknown, ok: Record<string, string>, d: string) => ok[String(v)] || ok[d];
      const who = pick(body.model, { woman: "an adult woman", man: "an adult man", girl: "a girl about 8 years old", boy: "a boy about 8 years old", plus_woman: "an adult plus-size woman", plus_man: "an adult plus-size man" }, "woman");
      const look = pick(body.look, { mediterranean: "Mediterranean / Middle-Eastern features", fair: "fair skin", medium: "medium olive skin", dark: "dark skin", asian: "East-Asian features" }, "mediterranean");
      const pose = pick(body.pose, { front: "standing, facing the camera, relaxed natural pose", walk: "walking naturally towards the camera", side: "three-quarter angle, one hand on the hip", sit: "sitting on a simple stool" }, "front");
      const bgk = pick(body.background, { studio: "a seamless light-grey photo studio background", white: "a seamless pure white studio background", street: "a softly blurred city street in daylight", boutique: "a softly blurred bright clothing boutique", beach: "a softly blurred sunny beach" }, "studio");
      const framing = String(body.framing) === "half" ? "framed from the head to the hips" : "full body, head to shoes, in frame";
      const kind = String(body.product_name || "").slice(0, 120);
      const outfit = extras.length
        ? `The model is wearing ALL ${extras.length + 1} clothing items shown in the input images together as ONE outfit, layered the way people normally wear them (for example a jacket open over a shirt, a top tucked into trousers)${kind ? `; the main piece is ${kind}` : ""}. Keep EVERY item exactly as photographed: exact colour, fabric texture, pattern, print, logos, buttons, cut, length and details — do not redesign or change any of them. `
        : `The model is wearing EXACTLY the clothing item shown in the input image${kind ? ` (${kind})` : ""}: keep its exact colour, fabric texture, pattern, print, logos, buttons, cut, length and details — do not redesign or change it. `;
      imagePrompt = `Professional fashion e-commerce photograph of ${who} with ${look}, ${pose}, ${framing}, on ${bgk}. ` + outfit +
        `Choose simple neutral matching pieces for anything the item does not cover. Realistic body proportions and natural skin, natural soft studio lighting, sharp focus, photorealistic, magazine quality. ` +
        `The model is fully and modestly dressed. No text, no watermark, no extra people. The person is fictional and must not resemble any real or famous person.`;
      quality = String(body.quality) === "high" ? "high" : "medium";
    } else {
      imagePrompt = `Create a professional ecommerce catalogue photograph. Product brief: ${prompt}. Preserve the real product identity, proportions, packaging, labels and printed text when an input image is supplied. Do not invent brand names, certifications, sizes or claims. Use clean premium commercial lighting, accurate colors, a simple uncluttered background and a square composition suitable for a product catalogue.`;
    }
    let imageResponse: Response;
    if (binary) {
      const form = new FormData(); form.append("model", imageModel); form.append("prompt", imagePrompt); form.append("size", action === "try_on" ? "1024x1536" : "1024x1024"); form.append("quality", quality); form.append("output_format", "webp");
      if (extras.length) {
        form.append("image[]", new Blob([binary as BlobPart], { type: mime }), "item-1." + (mime.split("/")[1] || "jpg"));
        extras.forEach((x, i) => form.append("image[]", new Blob([x.bin as BlobPart], { type: x.mime }), `item-${i + 2}.` + (x.mime.split("/")[1] || "jpg")));
      } else form.append("image", new Blob([binary as BlobPart], { type: mime }), "source-image." + (mime.split("/")[1] || "jpg"));
      imageResponse = await fetch("https://api.openai.com/v1/images/edits", { method: "POST", headers: { Authorization: `Bearer ${OPENAI_API_KEY}` }, body: form });
    } else {
      imageResponse = await fetch("https://api.openai.com/v1/images/generations", { method: "POST", headers: { Authorization: `Bearer ${OPENAI_API_KEY}`, "Content-Type": "application/json" }, body: JSON.stringify({ model: imageModel, prompt: imagePrompt, size: "1024x1024", quality, output_format: "webp", n: 1 }) });
    }
    const imageResult = await imageResponse.json();
    if (!imageResponse.ok) throw new Error(imageResult?.error?.message || `OpenAI image request failed (${imageResponse.status}).`);
    const imageBase64 = imageResult?.data?.[0]?.b64_json;
    if (!imageBase64) throw new Error("The image provider returned no image data.");
    const bytes = Uint8Array.from(atob(imageBase64), c => c.charCodeAt(0));
    const path = `${businessId}/ai/${job.id}.webp`;
    const { error: uploadError } = await admin.storage.from("mc-saas-images").upload(path, bytes, { contentType: "image/webp", upsert: false });
    if (uploadError) throw new Error(`Could not save generated image: ${uploadError.message}`);
    const { data: publicData } = admin.storage.from("mc-saas-images").getPublicUrl(path);
    const cost = costOf(imageResult.usage);
    await admin.from("mc_saas_ai_jobs").update({ status: "completed", result_url: publicData.publicUrl, provider_model: `${imageModel} · ${quality}`, provider_usage: imageResult.usage ?? null, provider_cost_usd: cost, completed_at: new Date().toISOString() }).eq("id", job.id);
    return json({ image_url: publicData.publicUrl, job_id: job.id, credits_charged: credits, model: imageModel, quality });
  } catch (error) {
    const message = error instanceof Error ? error.message : "AI request failed.";
    await admin.rpc("mc_saas_ai_refund_credits", { p_business_id: businessId, p_credits: credits, p_action: `${action}_refund`, p_reference_id: job.id });
    await admin.from("mc_saas_ai_jobs").update({ status: "failed", error_message: message.slice(0, 1000), completed_at: new Date().toISOString() }).eq("id", job.id);
    return json({ error: message, refunded: true }, 502);
  }
});
