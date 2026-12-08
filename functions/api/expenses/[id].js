function checkAuth(request, env) {
  if (!env.APP_PIN) return true;
  return request.headers.get("X-App-Pin") === env.APP_PIN;
}

export async function onRequestPut({ request, env, params }) {
  if (!checkAuth(request, env)) {
    return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401 });
  }
  const { date, category, amount, memo } = await request.json();

  await env.DB.prepare(
    "UPDATE expenses SET date = ?, category = ?, amount = ?, memo = ? WHERE id = ?"
  ).bind(date, category, Number(amount), memo || "", params.id).run();

  return Response.json({ ok: true });
}

export async function onRequestDelete({ request, env, params }) {
  if (!checkAuth(request, env)) {
    return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401 });
  }

  await env.DB.prepare("DELETE FROM expenses WHERE id = ?").bind(params.id).run();
  return Response.json({ ok: true });
}