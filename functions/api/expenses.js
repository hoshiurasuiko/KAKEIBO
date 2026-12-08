function checkAuth(request, env) {
  if (!env.APP_PIN) return true;
  return request.headers.get("X-App-Pin") === env.APP_PIN;
}

export async function onRequestGet({ request, env }) {
  if (!checkAuth(request, env)) {
    return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401 });
  }
  const url = new URL(request.url);
  const ym = url.searchParams.get("ym"); // 例: 2026-12

  const { results } = await env.DB.prepare(
    "SELECT * FROM expenses WHERE date LIKE ? ORDER BY date DESC, id DESC"
  ).bind(`${ym}%`).all();

  return Response.json(results);
}

export async function onRequestPost({ request, env }) {
  if (!checkAuth(request, env)) {
    return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401 });
  }
  const { date, category, amount, memo } = await request.json();

  await env.DB.prepare(
    "INSERT INTO expenses (date, category, amount, memo) VALUES (?, ?, ?, ?)"
  ).bind(date, category, Number(amount), memo || "").run();

  return Response.json({ ok: true });
}