import { createClient } from "npm:@supabase/supabase-js@2";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const BOT_TOKEN = Deno.env.get("BOT_TOKEN")!;
const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "content-type", "Access-Control-Allow-Methods": "POST, OPTIONS" };
const json = (data: unknown, status = 200) => new Response(JSON.stringify(data), { status, headers: { ...cors, "Content-Type": "application/json" } });

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ success: false, error: "Method not allowed" }, 405);
  try {
    if (!SUPABASE_URL || !SERVICE_ROLE_KEY || !BOT_TOKEN) throw new Error("Server configuration incomplete");
    const db = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, { auth: { autoRefreshToken: false, persistSession: false } });
    const now = new Date().toISOString();

    const { data: due, error: dueError } = await db.from("country_missions")
      .select("id,country_id,target_country_id,origin_type,origin_unit_key,unit_count,destination_type,cargo_points,starts_at,completes_at,duration_seconds")
      .eq("status", "registered").lte("completes_at", now).limit(100);
    if (dueError) throw dueError;

    let completed = 0;
    for (const mission of due || []) {
      const { data: changed, error } = await db.from("country_missions")
        .update({ status: "completed" }).eq("id", mission.id).eq("status", "registered").select("id");
      if (error) throw error;
      if (changed?.length) completed++;
    }

    const { data: unresolved, error: unresolvedError } = await db.from("country_missions")
      .select("id,target_country_id,destination_type,cargo_points,unit_count,origin_unit_key")
      .eq("status", "completed").is("result_data", null).lte("completes_at", now)
      .or("resolved_at.is.null,resolved_at.lt." + new Date(Date.now() - 5 * 60 * 1000).toISOString()).limit(100);
    if (unresolvedError) throw unresolvedError;

    let resolved = 0;
    for (const mission of unresolved || []) {
      const { data: claim, error: claimError } = await db.from("country_missions")
        .update({ resolved_at: new Date().toISOString() }).eq("id", mission.id).eq("status", "completed").is("result_data", null)
        .or("resolved_at.is.null,resolved_at.lt." + new Date(Date.now() - 5 * 60 * 1000).toISOString()).select("id");
      if (claimError) throw claimError;
      if (!claim?.length) continue;

      if (mission.origin_unit_key === "air_mission") {
        const { data: airResult, error: airError } = await db.rpc("waa_resolve_air_mission", { p_mission_id: mission.id });
        if (airError) throw airError;
        if (!airResult) throw new Error("Air mission resolution returned no result: " + mission.id);
        resolved++;
        continue;
      }

      const categories = mission.destination_type === "airfield" ? ["air"]
        : mission.destination_type === "port" ? ["navy"]
        : mission.destination_type === "garrison" ? ["armor", "support"]
        : ["armor", "support", "air", "navy"];
      const { data: defenders, error: defendersError } = await db.from("country_units")
        .select("unit_key,unit_name,category,quantity,defense")
        .eq("country_id", mission.target_country_id).in("category", categories)
        .gt("quantity", 0).order("defense", { ascending: true });
      if (defendersError) throw defendersError;

      // Abstract in-game mission score only: each cargo point contributes 50 game points.
      let remainingScore = Math.max(0, Number(mission.cargo_points || 0)) * 50;
      const losses: Array<{ unit_key: string; unit_name: string; losses: number; remaining: number }> = [];
      for (const unit of defenders || []) {
        if (remainingScore <= 0) break;
        const defense = Math.max(1, Number(unit.defense || 0));
        const available = Number(unit.quantity || 0);
        const lost = Math.min(available, Math.floor(remainingScore / defense));
        if (lost < 1) continue;
        const remaining = available - lost;
        const { error: updateError } = await db.from("country_units")
          .update({ quantity: remaining, updated_at: new Date().toISOString() })
          .eq("country_id", mission.target_country_id).eq("unit_key", unit.unit_key).eq("quantity", available);
        if (updateError) throw updateError;
        remainingScore -= lost * defense;
        losses.push({ unit_key: unit.unit_key, unit_name: unit.unit_name || unit.unit_key, losses: lost, remaining });
      }

      const resultData = {
        game_score: Math.max(0, Number(mission.cargo_points || 0)) * 50,
        losses,
        total_losses: losses.reduce((sum, item) => sum + item.losses, 0),
        destination_type: mission.destination_type,
        resolved_at: new Date().toISOString()
      };
      const { error: finishError } = await db.from("country_missions")
        .update({ status: "completed", result_data: resultData, resolved_at: resultData.resolved_at })
        .eq("id", mission.id).eq("status", "completed");
      if (finishError) throw finishError;
      resolved++;
    }

    const { data: pending, error: pendingError } = await db.from("country_missions")
      .select("id,country_id,target_country_id,origin_type,origin_unit_key,unit_count,destination_type,cargo_points,result_data,mission_data")
      .eq("status", "completed").not("result_data", "is", null).is("notified_at", null).lte("completes_at", now).limit(100);
    if (pendingError) throw pendingError;

    const labels: Record<string, string> = { airfield: "فرودگاه", port: "بندر", capital: "پایگاه زمینی" };
    const destinations: Record<string, string> = { capital: "پایتخت", garrison: "پادگان", airfield: "فرودگاه", port: "بندر" };
    let notified = 0;
    const failures: string[] = [];

    for (const mission of pending || []) {
      const [{ data: owner, error: ownerError }, { data: target, error: targetError }, { data: unit, error: unitError }] = await Promise.all([
        db.from("countries").select("name,player_telegram_id").eq("id", mission.country_id).maybeSingle(),
        db.from("countries").select("name,player_telegram_id").eq("id", mission.target_country_id).maybeSingle(),
        db.from("country_units").select("unit_name").eq("country_id", mission.country_id).eq("unit_key", mission.origin_unit_key).maybeSingle()
      ]);
      if (ownerError) throw ownerError;
      if (targetError) throw targetError;
      if (unitError) throw unitError;

      const attackerChatId = String(owner?.player_telegram_id || "").trim();
      const defenderChatId = String(target?.player_telegram_id || "").trim();
      if (!attackerChatId && !defenderChatId) { failures.push(mission.id + ": no Telegram recipients"); continue; }

      const result = mission.result_data || {};
      const esc = (value: unknown) => String(value ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
      const lossLines = Array.isArray(result.losses) && result.losses.length
        ? result.losses.map((item: any) => "▫️ " + Number(item.losses || 0).toLocaleString("fa-IR") + " عدد " + esc(item.unit_name))
        : ["▫️ در این عملیات تلفاتی ثبت نشد."];
      const commonReport = [
        "━━━━━━━━━━━━━━━━",
        "🌍 <b>کشور مبدأ:</b> " + esc(owner?.name || "نامشخص"),
        "🎯 <b>کشور هدف:</b> " + esc(target?.name || "نامشخص"),
        "✈️ <b>واحد اعزامی:</b> " + esc(mission.origin_unit_key === "air_mission" ? "گروه پروازی" : (unit?.unit_name || mission.origin_unit_key)) + " × " + Number(mission.unit_count || 0).toLocaleString("fa-IR"),
        ...(mission.origin_unit_key === "air_mission" ? [
          "💣 <b>بمب مصرف‌شده:</b> " + Number(mission.mission_data?.bomb_count || 0).toLocaleString("fa-IR"),
          "🔹 <b>گلوله توپ مصرف‌شده:</b> " + Number(mission.mission_data?.shell_count || 0).toLocaleString("fa-IR"),
          "🎯 <b>امتیاز حمله زمینی:</b> " + Number(result.ground_attack_score || 0).toLocaleString("fa-IR"),
          "🛡 <b>امتیاز پشتیبانی:</b> " + Number(result.air_attack_score || 0).toLocaleString("fa-IR"),
          "↩️ <b>هواپیماهای بازگشته:</b> " + (Number(result.aircraft_returned?.fighter || 0) + Number(result.aircraft_returned?.bomber || 0)).toLocaleString("fa-IR"),
          "✨ <b>پاداش ترکیبی:</b> " + (Number(mission.mission_data?.performance_factor || 1) > 1 ? "۱۰٪" : "ندارد")
        ] : []),
        "📍 <b>مبدأ حرکت:</b> " + esc(labels[mission.origin_type] || mission.origin_type),
        "🏁 <b>محل عملیات:</b> " + esc(destinations[mission.destination_type] || mission.destination_type),
        "💥 <b>امتیاز کل عملیات:</b> " + Number(result.game_score || 0).toLocaleString("fa-IR"),
        "━━━━━━━━━━━━━━━━",
        "📊 <b>نتیجه عملیات</b>",
        ...lossLines,
        "",
        "📌 <b>مجموع تلفات ثبت‌شده:</b> " + Number(result.total_losses || 0).toLocaleString("fa-IR"),
        "━━━━━━━━━━━━━━━━",
        "🏅 <b>وضعیت نهایی:</b> پایان‌یافته"
      ];
      const attackerMessage = [
        "🎖 <b>گزارش نهایی عملیات شما</b>",
        "🟢 <b>عملیات تهاجمی به پایان رسید</b>",
        ...commonReport
      ].join("\n");
      const defenderMessage = [
        "🚨 <b>گزارش حمله به کشور شما</b>",
        "🔴 <b>کشور شما هدف عملیات قرار گرفت</b>",
        ...commonReport
      ].join("\n");

      const deliveries = new Map<string, string>();
      if (attackerChatId) deliveries.set(attackerChatId, attackerMessage);
      if (defenderChatId) {
        if (deliveries.has(defenderChatId)) {
          deliveries.set(defenderChatId, attackerMessage + "\n\n━━━━━━━━━━━━━━━━\n" + defenderMessage);
        } else {
          deliveries.set(defenderChatId, defenderMessage);
        }
      }

      // Claim this report before contacting Telegram. This makes delivery at-most-once
      // even if scheduled invocations overlap or Telegram succeeds but the DB update lags.
      const { data: notificationClaim, error: notificationClaimError } = await db.from("country_missions")
        .update({ notified_at: new Date().toISOString() })
        .eq("id", mission.id).is("notified_at", null).select("id");
      if (notificationClaimError) throw notificationClaimError;
      if (!notificationClaim?.length) continue;

      let deliveryFailed = false;
      for (const [chatId, message] of deliveries) {
        try {
          const tg = await fetch("https://api.telegram.org/bot" + BOT_TOKEN + "/sendMessage", {
            method: "POST", headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ chat_id: chatId, text: message, parse_mode: "HTML", disable_web_page_preview: true })
          });
          const tgResult = await tg.json().catch(() => ({}));
          if (!tg.ok || tgResult?.ok !== true) {
            deliveryFailed = true;
            failures.push(mission.id + ": Telegram send failed for " + chatId);
          }
        } catch {
          deliveryFailed = true;
          failures.push(mission.id + ": Telegram request failed for " + chatId);
        }
      }
      if (deliveryFailed) continue;

      if (deliveryFailed) continue;
      notified++;
    }

    return json({ success: true, completed, resolved, notified, pending: (pending || []).length, failures });
  } catch (error) {
    console.error("process-mission-completions:", error);
    return json({ success: false, error: String((error as any)?.message || (error as any)?.details || error || "Unknown error") }, 500);
  }
});