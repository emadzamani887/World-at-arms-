import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

async function hmac(key: Uint8Array, message: string): Promise<Uint8Array> {
  const cryptoKey = await crypto.subtle.importKey("raw", key, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return new Uint8Array(await crypto.subtle.sign("HMAC", cryptoKey, new TextEncoder().encode(message)));
}

function toHex(bytes: Uint8Array) {
  return Array.from(bytes).map((b) => b.toString(16).padStart(2, "0")).join("");
}

async function verifyTelegram(initData: string, botToken: string) {
  if (!initData || initData.length > 10000) return null;
  const params = new URLSearchParams(initData);
  const receivedHash = params.get("hash");
  if (!receivedHash || !/^[a-f0-9]{64}$/i.test(receivedHash)) return null;
  const authDate = Number(params.get("auth_date"));
  const now = Math.floor(Date.now() / 1000);
  if (!Number.isFinite(authDate) || now - authDate > 86400 || authDate > now + 60) return null;
  const entries = Array.from(params.entries()).filter(([key]) => key !== "hash").sort(([a], [b]) => a.localeCompare(b));
  const dataCheckString = entries.map(([key, value]) => key + "=" + value).join("\n");
  const secretKey = await hmac(new TextEncoder().encode("WebAppData"), botToken);
  const calculatedHash = toHex(await hmac(secretKey, dataCheckString));
  if (calculatedHash.length !== receivedHash.length) return null;
  let difference = 0;
  for (let i = 0; i < calculatedHash.length; i++) difference |= calculatedHash.charCodeAt(i) ^ receivedHash.charCodeAt(i);
  if (difference !== 0) return null;
  try {
    const user = JSON.parse(params.get("user") || "null");
    return user?.id ? user : null;
  } catch {
    return null;
  }
}

async function sendWorldMessage(admin: any, botToken: string, worldId: string, message: string) {
  const { data: members, error } = await admin
    .from("countries")
    .select("player_telegram_id")
    .eq("world_id", worldId)
    .not("player_telegram_id", "is", null);
  if (error) throw error;

  const chatIds = [...new Set((members || [])
    .map((member: any) => String(member.player_telegram_id || "").trim())
    .filter((id: string) => /^\d+$/.test(id)))];

  const results = await Promise.all(chatIds.map(async (chatId: string) => {
    try {
      const response = await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ chat_id: chatId, text: message }),
      });
      const result = await response.json().catch(() => null);
      return response.ok && result?.ok === true;
    } catch {
      return false;
    }
  }));

  return {
    recipients: chatIds.length,
    sent: results.filter(Boolean).length,
    failed: results.filter((ok) => !ok).length,
  };
}

function warAnnouncement(attacker: string, target: string, world: string) {
  return [
    "📜 بیانیه رسمی ستاد فرماندهی",
    "━━━━━━━━━━━━━━━━━━",
    "🕊 درخواست اعلان جنگ ثبت شد",
    "",
    `کشور ${attacker} درخواست اعلان جنگ علیه کشور ${target} را ثبت کرد.`,
    "",
    "⏳ مهلت مذاکره: ۱۲ ساعت",
    "در این مدت دو کشور می‌توانند برای صلح مذاکره کنند.",
    "اگر هر دو کشور تأیید شروع جنگ فوری را ثبت کنند، جنگ همان لحظه آغاز می‌شود؛ در غیر این صورت با پایان مهلت، جنگ آغاز خواهد شد.",
    "",
    `🌍 جهان: ${world}`,
    "",
    "🎖 ستاد کل فرماندهی WorldInWar",
  ].join("\n");
}

function immediateWarAnnouncement(attacker: string, target: string, world: string) {
  return [
    "⚔️ بیانیه رسمی ستاد فرماندهی",
    "━━━━━━━━━━━━━━━━━━",
    "🚨 شروع فوری جنگ تأیید شد",
    "",
    `هر دو کشور ${attacker} و ${target} شروع فوری جنگ را تأیید کردند.`,
    "وضعیت جنگ از همین لحظه فعال شد.",
    "",
    `🌍 جهان: ${world}`,
    "",
    "🎖 ستاد کل فرماندهی WorldInWar",
  ].join("\n");
}

async function activateExpiredNegotiations(admin: any, botToken: string, worldId: string, worldName: string) {
  const cutoff = new Date(Date.now() - 12 * 60 * 60 * 1000).toISOString();
  const { data: expired, error } = await admin
    .from("war_declarations")
    .update({ status: "active" })
    .eq("world_id", worldId)
    .eq("status", "negotiation")
    .lte("created_at", cutoff)
    .select("id,attacker_country_id,target_country_id");
  if (error) throw error;

  for (const war of expired || []) {
    const { data: countries, error: countriesError } = await admin
      .from("countries")
      .select("id,name")
      .in("id", [war.attacker_country_id, war.target_country_id]);
    if (countriesError) throw countriesError;
    const attacker = (countries || []).find((c: any) => c.id === war.attacker_country_id);
    const target = (countries || []).find((c: any) => c.id === war.target_country_id);
    if (attacker && target) {
      await sendWorldMessage(admin, botToken, worldId, [
        "⚔️ بیانیه رسمی ستاد فرماندهی",
        "━━━━━━━━━━━━━━━━━━",
        "⏰ مهلت ۱۲ ساعته مذاکره به پایان رسید",
        `جنگ میان ${attacker.name} و ${target.name} از این لحظه فعال شد.`,
        `🌍 جهان: ${worldName}`,
        "",
        "🎖 ستاد کل فرماندهی WorldInWar",
      ].join("\n"));
    }
  }
  return expired || [];
}

function peaceAnnouncement(first: string, second: string, world: string) {
  return [
    "🕊 بیانیه رسمی صلح",
    "━━━━━━━━━━━━━━━━━━",
    "🏳️ پایان وضعیت جنگ",
    "",
    `با توافق دیپلماتیک میان کشورهای ${first} و ${second}، جنگ میان دو کشور رسماً پایان یافت.`,
    "🤝 روابط دو کشور وارد مرحله صلح شد.",
    "",
    `🌍 جهان: ${world}`,
    "",
    "🎖 ستاد کل فرماندهی WorldInWar",
  ].join("\n");
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ success: false, error: "Method not allowed" }, 405);

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    const botToken = Deno.env.get("BOT_TOKEN");
    if (!supabaseUrl || !serviceKey || !botToken) {
      return json({ success: false, error: "پیکربندی امن سرور کامل نیست." }, 500);
    }

    const body = await req.json();
    const initData = String(body?.initData || "");
     const user = await verifyTelegram(initData, botToken);
    if (!user) {
      return json({ success: false, error: "اعتبار ورود تلگرام تأیید نشد؛ مینی‌اپ را دوباره باز کن." }, 401);
    }

    const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    const countryId = String(body?.country_id || "");
    if (!uuidPattern.test(countryId)) return json({ success: false, error: "کشور انتخاب‌شده معتبر نیست." }, 400);

    const admin = createClient(supabaseUrl, serviceKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    const { data: country, error: countryError } = await admin
      .from("countries")
      .select("id,world_id,name,player_telegram_id")
      .eq("id", countryId)
      .maybeSingle();
    if (countryError) throw countryError;
    if (!country || String(country.player_telegram_id || "") !== String(user.id)) {
      return json({ success: false, error: "این کشور متعلق به حساب تلگرام شما نیست." }, 403);
    }

    const { data: world, error: worldError } = await admin
      .from("worlds")
      .select("id,name,status")
      .eq("id", country.world_id)
      .eq("status", "active")
      .maybeSingle();
    if (worldError) throw worldError;
    if (!world) return json({ success: false, error: "این جهان فعال نیست." }, 409);

    const expiredWars = await activateExpiredNegotiations(admin, botToken, world.id, world.name);
    if (body?.action === "sync") {
      return json({ success: true, activated: expiredWars.length });
    }

    if (body?.action === "start_immediate") {
      const declarationId = String(body?.declaration_id || "");
      if (!uuidPattern.test(declarationId)) return json({ success: false, error: "شناسه درخواست جنگ معتبر نیست." }, 400);

      const { data: war, error: warError } = await admin
        .from("war_declarations")
        .select("id,world_id,attacker_country_id,target_country_id,status,attacker_immediate_approved_at,target_immediate_approved_at")
        .eq("id", declarationId)
        .eq("world_id", world.id)
        .maybeSingle();
      if (warError) throw warError;
      if (!war) return json({ success: false, error: "درخواست جنگ پیدا نشد." }, 404);
      if (war.attacker_country_id !== countryId && war.target_country_id !== countryId) {
        return json({ success: false, error: "فقط دو کشور درگیر می‌توانند شروع فوری جنگ را تأیید کنند." }, 403);
      }
      if (war.status === "active") return json({ success: true, status: "active", message: "جنگ از قبل آغاز شده است." });
      if (war.status !== "negotiation") return json({ success: false, error: "این درخواست دیگر در مرحله مذاکره نیست." }, 409);

      const approvalColumn = war.attacker_country_id === countryId
        ? "attacker_immediate_approved_at"
        : "target_immediate_approved_at";
      if (!war[approvalColumn]) {
        const { error: approvalError } = await admin
          .from("war_declarations")
          .update({ [approvalColumn]: new Date().toISOString() })
          .eq("id", declarationId)
          .eq("status", "negotiation")
          .is(approvalColumn, null);
        if (approvalError) throw approvalError;
      }

      const { data: latest, error: latestError } = await admin
        .from("war_declarations")
        .select("id,status,attacker_country_id,target_country_id,attacker_immediate_approved_at,target_immediate_approved_at")
        .eq("id", declarationId)
        .maybeSingle();
      if (latestError) throw latestError;
      if (!latest) return json({ success: false, error: "وضعیت درخواست جنگ پیدا نشد." }, 404);
      if (latest.status === "active") return json({ success: true, status: "active" });

      if (latest.attacker_immediate_approved_at && latest.target_immediate_approved_at) {
        const { data: started, error: startError } = await admin
          .from("war_declarations")
          .update({ status: "active" })
          .eq("id", declarationId)
          .eq("status", "negotiation")
          .not("attacker_immediate_approved_at", "is", null)
          .not("target_immediate_approved_at", "is", null)
          .select("id")
          .maybeSingle();
        if (startError) throw startError;
        if (started) {
          const { data: countries, error: countriesError } = await admin
            .from("countries")
            .select("id,name")
            .in("id", [latest.attacker_country_id, latest.target_country_id]);
          if (countriesError) throw countriesError;
          const attacker = (countries || []).find((c: any) => c.id === latest.attacker_country_id);
          const target = (countries || []).find((c: any) => c.id === latest.target_country_id);
          if (attacker && target) {
            const delivery = await sendWorldMessage(admin, botToken, world.id,
              immediateWarAnnouncement(attacker.name, target.name, world.name));
            return json({ success: true, status: "active", delivery });
          }
          return json({ success: true, status: "active" });
        }
        const { data: afterRace, error: raceError } = await admin
          .from("war_declarations")
          .select("status")
          .eq("id", declarationId)
          .maybeSingle();
        if (raceError) throw raceError;
        if (afterRace?.status === "active") return json({ success: true, status: "active" });
      }

      return json({
        success: true,
        status: "approval_pending",
        own_approved: true,
        message: "تأیید شما ثبت شد؛ برای شروع فوری، کشور مقابل هم باید تأیید کند.",
      });
    }

    if (body?.action === "cancel_peace") {
      const declarationId = String(body?.declaration_id || "");
      if (!uuidPattern.test(declarationId)) return json({ success: false, error: "شناسه جنگ معتبر نیست." }, 400);

      const { data: war, error: warError } = await admin
        .from("war_declarations")
        .select("id,world_id,attacker_country_id,target_country_id,status,peace_proposed_by_country_id")
        .eq("id", declarationId)
        .eq("world_id", world.id)
        .maybeSingle();
      if (warError) throw warError;
      if (!war) return json({ success: false, error: "وضعیت جنگ پیدا نشد." }, 404);
      if (war.attacker_country_id !== countryId && war.target_country_id !== countryId) {
        return json({ success: false, error: "فقط دو کشور درگیر جنگ می‌توانند پیشنهاد صلح را مدیریت کنند." }, 403);
      }
      if (war.status !== "active") {
        return json({ success: false, error: "این جنگ دیگر فعال نیست." }, 409);
      }
      if (war.peace_proposed_by_country_id !== countryId) {
        return json({ success: false, error: "فقط کشوری که پیشنهاد صلح داده می‌تواند آن را لغو کند." }, 403);
      }

      const { data: cancelled, error: cancelError } = await admin
        .from("war_declarations")
        .update({ peace_proposed_by_country_id: null, peace_proposed_at: null })
        .eq("id", declarationId)
        .eq("world_id", world.id)
        .eq("status", "active")
        .eq("peace_proposed_by_country_id", countryId)
        .select("id")
        .maybeSingle();
      if (cancelError) throw cancelError;
      if (!cancelled) {
        return json({ success: false, error: "کشور مقابل هم‌زمان پیشنهاد صلح را پذیرفته یا وضعیت جنگ تغییر کرده است؛ اتاق جنگ را تازه‌سازی کن." }, 409);
      }

      return json({
        success: true,
        status: "proposal_cancelled",
        message: "پیشنهاد صلح با موفقیت لغو شد؛ جنگ همچنان ادامه دارد.",
      });
    }

    if (body?.action === "peace") {
      const declarationId = String(body?.declaration_id || "");
      if (!uuidPattern.test(declarationId)) return json({ success: false, error: "شناسه جنگ معتبر نیست." }, 400);

      const { data: war, error: warError } = await admin
        .from("war_declarations")
        .select("id,world_id,attacker_country_id,target_country_id,status,peace_proposed_by_country_id,peace_proposed_at")
        .eq("id", declarationId)
        .eq("world_id", world.id)
        .maybeSingle();
      if (warError) throw warError;
      if (!war) return json({ success: false, error: "وضعیت جنگ پیدا نشد." }, 404);
      if (war.attacker_country_id !== countryId && war.target_country_id !== countryId) {
        return json({ success: false, error: "فقط دو کشور درگیر جنگ می‌توانند درباره صلح تصمیم بگیرند." }, 403);
      }
      if (war.status !== "active" && war.status !== "negotiation") return json({ success: false, error: "این جنگ قبلاً پایان یافته است." }, 409);

      const proposerId = war.peace_proposed_by_country_id;
      if (!proposerId) {
        const { data: proposed, error: proposeError } = await admin
          .from("war_declarations")
          .update({
            peace_proposed_by_country_id: countryId,
            peace_proposed_at: new Date().toISOString(),
          })
          .eq("id", declarationId)
          .eq("status", "active")
          .is("peace_proposed_by_country_id", null)
          .select("id")
          .maybeSingle();
        if (proposeError) throw proposeError;

        if (proposed) {
          return json({
            success: true,
            status: "proposal_pending",
            proposed_by_country_id: countryId,
            message: "پیشنهاد صلح ثبت شد؛ اکنون کشور مقابل باید آن را بپذیرد.",
          });
        }

        const { data: latest, error: latestError } = await admin
          .from("war_declarations")
          .select("status,peace_proposed_by_country_id")
          .eq("id", declarationId)
          .maybeSingle();
        if (latestError) throw latestError;
        if (!latest || latest.status !== "active") return json({ success: false, error: "وضعیت جنگ تغییر کرده است؛ صفحه را تازه‌سازی کن." }, 409);
        if (!latest.peace_proposed_by_country_id) return json({ success: false, error: "ثبت پیشنهاد صلح انجام نشد؛ دوباره تلاش کن." }, 409);
        if (latest.peace_proposed_by_country_id === countryId) {
          return json({ success: true, status: "proposal_pending", proposed_by_country_id: countryId, message: "پیشنهاد صلح شما در انتظار پاسخ کشور مقابل است." });
        }
        // طرف مقابل هم‌زمان پیشنهاد داده؛ ادامه به مرحله پذیرش می‌رود.
      } else if (proposerId === countryId) {
        return json({
          success: true,
          status: "proposal_pending",
          proposed_by_country_id: countryId,
          message: "پیشنهاد صلح شما قبلاً ثبت شده و در انتظار پاسخ کشور مقابل است.",
        });
      }

      const { data: endedWar, error: endError } = await admin
        .from("war_declarations")
        .update({ status: "ended" })
        .eq("id", declarationId)
        .eq("status", "active")
        .eq("peace_proposed_by_country_id", proposerId || (countryId === war.attacker_country_id ? war.target_country_id : war.attacker_country_id))
        .select("id")
        .maybeSingle();
      if (endError) throw endError;
      if (!endedWar) return json({ success: false, error: "پیشنهاد صلح تغییر کرده یا جنگ قبلاً پایان یافته است؛ صفحه را تازه‌سازی کن." }, 409);

      const otherId = war.attacker_country_id === countryId ? war.target_country_id : war.attacker_country_id;
      const { data: other, error: otherError } = await admin
        .from("countries")
        .select("id,name")
        .eq("id", otherId)
        .eq("world_id", world.id)
        .maybeSingle();
      if (otherError) throw otherError;
      if (!other) throw new Error("اطلاعات کشور دوم پیدا نشد.");

      const announcement = peaceAnnouncement(country.name, other.name, world.name);
      const delivery = await sendWorldMessage(admin, botToken, world.id, announcement);
      return json({ success: true, status: "ended", delivery });
    }

    const targetId = String(body?.target_country_id || "");
    if (!uuidPattern.test(targetId) || countryId === targetId) {
      return json({ success: false, error: "کشور هدف معتبر نیست." }, 400);
    }

    const { data: target, error: targetError } = await admin
      .from("countries")
      .select("id,world_id,name")
      .eq("id", targetId)
      .eq("world_id", country.world_id)
      .maybeSingle();
    if (targetError) throw targetError;
    if (!target) return json({ success: false, error: "کشور هدف در جهان شما پیدا نشد." }, 404);

    const { data: activeWars, error: activeError } = await admin
      .from("war_declarations")
      .select("id,attacker_country_id,target_country_id")
      .eq("world_id", world.id)
      .in("status", ["negotiation", "active"]);
    if (activeError) throw activeError;
    const targetAlreadyAtWar = (activeWars || []).some((war: any) =>
      war.attacker_country_id === targetId || war.target_country_id === targetId
    );
    if (targetAlreadyAtWar) {
      return json({ success: false, error: "این کشور در حال حاضر درگیر جنگ است و نمی‌توان دوباره به آن اعلان جنگ داد." }, 409);
    }

    const { data: declaration, error: insertError } = await admin
      .from("war_declarations")
      .insert({
        world_id: world.id,
        attacker_country_id: countryId,
        target_country_id: targetId,
        status: "negotiation",
        created_by_telegram_id: String(user.id),
      })
      .select("id,world_id,attacker_country_id,target_country_id,status,created_at")
      .single();
    if (insertError) throw insertError;

    const announcement = warAnnouncement(country.name, target.name, world.name);
    const delivery = await sendWorldMessage(admin, botToken, world.id, announcement);
    return json({
      success: true,
      declaration,
      status: "negotiation",
      target_name: target.name,
      negotiation_hours: 12,
      delivery,
    });
  } catch (error) {
    console.error("war-command:", error);
    const dbError = error as { code?: string };
    if (dbError?.code === "23505") {
      return json({
        success: false,
        error: "بین این دو کشور جنگ فعالی ثبت شده است؛ اتاق جنگ را تازه‌سازی کن.",
      }, 409);
    }
    return json({
      success: false,
      error: error instanceof Error ? error.message : "خطای ناشناخته سرور.",
    }, 500);
  }
});