function checkAuth(request, env) {
  if (!env.APP_PIN) return true;
  return request.headers.get("X-App-Pin") === env.APP_PIN;
}

export async function onRequestGet({ request, env }) {
  if (!checkAuth(request, env)) {
    return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401 });
  }
  const url = new URL(request.url);
  const ym = url.searchParams.get("ym");

  // 当月の予算を検索
  let { results } = await env.DB.prepare(
    "SELECT category, amount FROM budgets WHERE ym = ?"
  ).bind(ym).all();

  let inherited = false;

  // 当月が未設定なら、それ以前の最新月の予算を引き継ぐ
  if (results.length === 0) {
    const latest = await env.DB.prepare(
      "SELECT ym FROM budgets WHERE ym < ? ORDER BY ym DESC LIMIT 1"
    ).bind(ym).first();

    if (latest) {
      const prev = await env.DB.prepare(
        "SELECT category, amount FROM budgets WHERE ym = ?"
      ).bind(latest.ym).all();
      results = prev.results;
      inherited = true;
    }
  }

  return Response.json({ budgets: results, inherited });
}

export async function onRequestPost({ request, env }) {
  if (!checkAuth(request, env)) {
    return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401 });
  }
  const { ym, items } = await request.json(); // items: [{ category, amount }, ...]

  const stmts = items.map((item) =>
    env.DB.prepare(
      "INSERT INTO budgets (ym, category, amount) VALUES (?, ?, ?) ON CONFLICT(ym, category) DO UPDATE SET amount = excluded.amount"
    ).bind(ym, item.category, Number(item.amount) || 0)
  );

  await env.DB.batch(stmts);
  return Response.json({ ok: true });
}