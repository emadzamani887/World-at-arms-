import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });
}
async function hmac(key: Uint8Array, message: string): Promise<Uint8Array> {
  const cryptoKey = await crypto.subtle.importKey("raw", key, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return new Uint8Array(await crypto.subtle.sign("HMAC", cryptoKey, new TextEncoder().encode(message)));
}
function toHex(bytes: Uint8Array) { return Array.from(bytes).map((b) => b.toString(16).padStart(2, "0")).join(""); }
async function verifyTelegram(initData: string, botToken: string) {
  if (!initData || initData.length > 10000) return null;
  const params = new URLSearchParams(initData);
  const receivedHash = params.get("hash");
  if (!receivedHash || !/^[a-f0-9]{64}$/i.test(receivedHash)) return null;
  const authDate = Number(params.get("auth_date")), now = Math.floor(Date.now() / 1000);
  if (!Number.isFinite(authDate) || now - authDate > 86400 || authDate > now + 60) return null;
  const entries = Array.from(params.entries()).filter(([key]) => key !== "hash").sort(([a], [b]) => a.localeCompare(b));
  const check = entries.map(([key, value]) => key + "=" + value).join("\n");
  const secret = await hmac(new TextEncoder().encode("WebAppData"), botToken);
  const calculated = toHex(await hmac(secret, check));
  if (calculated.length !== receivedHash.length) return null;
  let diff = 0;
  for (let i = 0; i < calculated.length; i++) diff |= calculated.charCodeAt(i) ^ receivedHash.charCodeAt(i);
  if (diff !== 0) return null;
  try { const user = JSON.parse(params.get("user") || "null"); return user?.id ? user : null; } catch { return null; }
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ success: false, error: "Method not allowed" }, 405);
  try {
    const url = Deno.env.get("SUPABASE_URL"), key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY"), token = Deno.env.get("BOT_TOKEN");
    if (!url || !key || !token) return json({ success: false, error: "پیکربندی امن سرور کامل نیست." }, 500);
    const body = await req.json();
    const initData = String(body?.initData || "");
     const user = await verifyTelegram(initData, token);
    if (!user) return json({ success: false, error: "اعتبار ورود تلگرام تأیید نشد؛ مینی‌اپ را دوباره باز کن." }, 401);
    const countryId = String(body?.country_id || "");
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(countryId)) return json({ success: false, error: "کشور معتبر نیست." }, 400);
    const db = createClient(url, key, { auth: { autoRefreshToken: false, persistSession: false } });
    const { data: country, error: countryError } = await db.from("countries").select("id,name,world_id,player_telegram_id,flag_emoji").eq("id", countryId).maybeSingle();
    if (countryError) throw countryError;
    if (!country || String(country.player_telegram_id || "") !== String(user.id)) return json({ success: false, error: "این کشور متعلق به حساب تلگرام شما نیست." }, 403);
    const { data: world, error: worldError } = await db.from("worlds").select("id,status").eq("id", country.world_id).eq("status", "active").maybeSingle();
    if (worldError) throw worldError;
    if (!world) return json({ success: false, error: "جهان فعال نیست." }, 409);

    const action = String(body?.action || "state");
    if (action === "state") {
      const [warnings, resolutions, alliances, membership] = await Promise.all([
        db.from("admin_warnings").select("id,level,message,status,created_at").eq("world_id", country.world_id).eq("country_id", countryId).order("created_at", { ascending: false }).limit(100),
        db.from("resolutions").select("id,title,description,status,background_key,created_at,country:countries!resolutions_country_id_fkey(name,flag_emoji)").eq("world_id", country.world_id).order("created_at", { ascending: false }).limit(100),
        db.from("alliances").select("id,name,description,status,created_at,founder:countries!alliances_founder_country_id_fkey(name,flag_emoji)").eq("world_id", country.world_id).eq("status", "active").order("created_at", { ascending: false }).limit(100),
        db.from("alliance_members").select("alliance_id").eq("country_id", countryId).maybeSingle()
      ]);
      for (const result of [warnings, resolutions, alliances, membership]) if (result.error) throw result.error;
      const resolutionIds = (resolutions.data || []).map((r: any) => r.id);
      let resolutionVotes: any[] = [];
      if (resolutionIds.length) {
        const { data, error } = await db.from("resolution_votes")
          .select("id,resolution_id,country_id,vote,created_at,country:countries!resolution_votes_country_id_fkey(name,flag_emoji)")
          .in("resolution_id", resolutionIds).order("created_at", { ascending: true });
        if (error) throw error;
        resolutionVotes = data || [];
      }
      const votesByResolution: Record<string, any[]> = {};
      for (const vote of resolutionVotes) {
        if (!votesByResolution[vote.resolution_id]) votesByResolution[vote.resolution_id] = [];
        votesByResolution[vote.resolution_id].push(vote);
      }
      const resolutionsWithVotes = (resolutions.data || []).map((r: any) => {
        const votes = votesByResolution[r.id] || [];
        return { ...r, votes, my_vote: votes.find((v: any) => v.country_id === countryId)?.vote || null };
      });
      const allianceIds = (alliances.data || []).map((a: any) => a.id);
      let members: any[] = [];
      if (allianceIds.length) {
        const { data, error } = await db.from("alliance_members").select("alliance_id,country_id,country:countries!alliance_members_country_id_fkey(name,flag_emoji)").in("alliance_id", allianceIds);
        if (error) throw error;
        members = data || [];
      }
      const counts: Record<string, number> = {};
      const membersByAlliance: Record<string, any[]> = {};
      for (const m of members) {
        counts[m.alliance_id] = (counts[m.alliance_id] || 0) + 1;
        if (!membersByAlliance[m.alliance_id]) membersByAlliance[m.alliance_id] = [];
        if (m.country) membersByAlliance[m.alliance_id].push(m.country);
      }
      return json({ success: true, country: { name: country.name, flag_emoji: country.flag_emoji }, warnings: warnings.data || [], resolutions: resolutionsWithVotes, alliances: (alliances.data || []).map((a: any) => ({ ...a, member_count: counts[a.id] || 0, members: membersByAlliance[a.id] || [] })), my_alliance_id: membership.data?.alliance_id || null });
    }

    if (action === "submit_resolution") {
      const title = String(body?.title || "").trim(), description = String(body?.description || "").trim();
      const background = String(body?.background_key || "assembly");
      if (!title || !description) return json({ success: false, error: "عنوان و متن قطعنامه را وارد کنید." }, 400);
      const isBuiltInBackground = ["assembly", "montreux", "parchment", "council"].includes(background);
      const isHistoricalCountryBackground = /^hist_(iran|germany|usa|ussr|austria|spain|italy|uk|belgium|bulgaria|turkey|czechoslovakia|china|denmark|romania|japan|france|finland|canada|poland|hungary|norway|netherlands|yugoslavia|greece)_[1234]$/.test(background);
      const customPrefix = "data:image/jpeg;base64,";
      const isCustomJpeg = background.length <= 420000 && background.startsWith(customPrefix) && /^[A-Za-z0-9+/]+=*$/.test(background.slice(customPrefix.length));
      if (!isBuiltInBackground && !isHistoricalCountryBackground && !isCustomJpeg) return json({ success: false, error: "پس‌زمینه انتخاب‌شده معتبر نیست یا حجم تصویر زیاد است." }, 400);
      if (isCustomJpeg) {
        const { data: premium, error: premiumError } = await db.from("premium_accounts")
          .select("active_until").eq("telegram_id", String(user.id)).maybeSingle();
        if (premiumError) throw premiumError;
        if (!premium?.active_until || new Date(premium.active_until).getTime() <= Date.now()) {
          return json({ success: false, error: "انتخاب پس‌زمینه از گالری فقط برای حساب پرمیوم فعال است." }, 403);
        }
      }
      const { data, error } = await db.from("resolutions").insert({ world_id: country.world_id, country_id: countryId, title, description, background_key: background, status: "approved" }).select("id,title,description,status,background_key,created_at").single();
      if (error) throw error;

      // Notify only commanders whose countries belong to this same world.
      let notification = { sent: 0, failed: 0 };
      try {
        const { data: recipients, error: recipientsError } = await db
          .from("countries")
          .select("player_telegram_id")
          .eq("world_id", country.world_id)
          .not("player_telegram_id", "is", null);
        if (recipientsError) throw recipientsError;

        const chatIds = Array.from(new Set((recipients || [])
          .map((row: any) => String(row.player_telegram_id || "").trim())
          .filter((id: string) => /^\d+$/.test(id))));
        const message = [
          "📜 پیام رسمی شورای جهانی",
          "━━━━━━━━━━━━━━━━━━━━",
          "",
          "🌍 قطعنامه‌ای جدید در جهان WorldInWar به ثبت رسید.",
          "",
          "🏛️ کشور پیشنهاددهنده: " + String(country.name || "نامشخص"),
          "📌 عنوان قطعنامه: " + title,
          "",
          "🗳️ فرماندهان محترم این ورلد می‌توانند از بخش ارتباطات، متن قطعنامه را مطالعه و رأی خود را ثبت کنند.",
          "",
          "━━━━━━━━━━━━━━━━━━━━",
          "🏢 دبیرخانه شورای جهانی",
          "🌐 WorldInWar | 1936"
        ].join("\n");

        for (const chatId of chatIds) {
          try {
            const telegramResponse = await fetch("https://api.telegram.org/bot" + token + "/sendMessage", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ chat_id: chatId, text: message })
            });
            const telegramResult = await telegramResponse.json();
            if (telegramResponse.ok && telegramResult?.ok === true) notification.sent++;
            else notification.failed++;
          } catch {
            notification.failed++;
          }
        }
      } catch (notifyError) {
        console.error("resolution notification error:", notifyError);
        notification.failed++;
      }
      return json({ success: true, resolution: data, notification });
    }

    if (action === "vote_resolution") {
      const resolutionId = String(body?.resolution_id || "");
      const vote = String(body?.vote || "");
      if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(resolutionId)) return json({ success: false, error: "قطعنامه معتبر نیست." }, 400);
      if (!["positive", "abstain", "negative"].includes(vote)) return json({ success: false, error: "نوع رأی معتبر نیست." }, 400);
      const { data: resolution, error: resolutionError } = await db.from("resolutions")
        .select("id,world_id").eq("id", resolutionId).eq("world_id", country.world_id).maybeSingle();
      if (resolutionError) throw resolutionError;
      if (!resolution) return json({ success: false, error: "این قطعنامه در جهان کشور شما وجود ندارد." }, 404);
      const { error } = await db.from("resolution_votes").insert(
        { resolution_id: resolutionId, country_id: countryId, vote }
      );
      if (error?.code === "23505") return json({ success: false, error: "رأی شما قبلاً برای این قطعنامه ثبت شده و امکان تغییر آن وجود ندارد." }, 409);
      if (error) throw error;
      return json({ success: true, vote });
    }

    if (action === "create_alliance") {
      const name = String(body?.name || "").trim(), description = String(body?.description || "").trim();
      if (name.length < 2 || name.length > 48 || description.length > 500) return json({ success: false, error: "نام اتحادیه باید ۲ تا ۴۸ نویسه و توضیحات حداکثر ۵۰۰ نویسه باشد." }, 400);
      const { data: existing } = await db.from("alliance_members").select("id").eq("country_id", countryId).maybeSingle();
      if (existing) return json({ success: false, error: "کشور شما هم‌اکنون عضو یک اتحادیه است." }, 409);
      const { data: alliance, error } = await db.from("alliances").insert({ world_id: country.world_id, name, description, founder_country_id: countryId }).select("id,name,description,status,created_at").single();
      if (error) throw error;
      const { error: memberError } = await db.from("alliance_members").insert({ alliance_id: alliance.id, country_id: countryId });
      if (memberError) { await db.from("alliances").delete().eq("id", alliance.id); throw memberError; }
      return json({ success: true, alliance });
    }

    if (action === "join_alliance") {
      return json({ success: false, error: "پیوستن مستقیم به اتحادیه‌های دیگر غیرفعال است؛ هر کشور فقط از طریق تأسیس اتحادیه می‌تواند عضو یک اتحادیه باشد." }, 403);
      const allianceId = String(body?.alliance_id || "");
      if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(allianceId)) return json({ success: false, error: "اتحادیه معتبر نیست." }, 400);
      const { data: existing } = await db.from("alliance_members").select("id").eq("country_id", countryId).maybeSingle();
      if (existing) return json({ success: false, error: "کشور شما هم‌اکنون عضو یک اتحادیه است." }, 409);
      const { data: alliance, error: allianceError } = await db.from("alliances").select("id,world_id,status").eq("id", allianceId).eq("world_id", country.world_id).eq("status", "active").maybeSingle();
      if (allianceError) throw allianceError;
      if (!alliance) return json({ success: false, error: "این اتحادیه در جهان شما فعال نیست." }, 404);
      const { error } = await db.from("alliance_members").insert({ alliance_id: allianceId, country_id: countryId });
      if (error) throw error;
      return json({ success: true });
    }

    return json({ success: false, error: "درخواست ناشناخته است." }, 400);
  } catch (error) {
    console.error("communications-command:", error);
    return json({ success: false, error: error instanceof Error ? error.message : "خطای ناشناخته سرور." }, 500);
  }
});