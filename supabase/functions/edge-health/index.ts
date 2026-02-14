const BUILD_TAG = "edge-health@1.0.0";
const FN = "edge-health";

const ALLOWED_ORIGINS = [
  "https://framerlaunch.com",
  "https://www.framerlaunch.com",
  "https://framerlaunch.lovable.app",
  Deno.env.get("FRONTEND_URL"),
].filter(Boolean) as string[];

function getCorsHeaders(req: Request): Record<string, string> {
  const origin = req.headers.get("origin") || "";
  const allowed = ALLOWED_ORIGINS.includes(origin) ? origin : ALLOWED_ORIGINS[0] || "*";
  return {
    "Access-Control-Allow-Origin": allowed,
    Vary: "Origin",
    "Access-Control-Allow-Headers":
      "authorization, x-client-info, apikey, content-type, cache-control, pragma, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
    "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
    "Access-Control-Expose-Headers": "x-build-tag, x-request-id",
  };
}

function noStoreHeaders(): Record<string, string> {
  return {
    "Cache-Control": "no-store, max-age=0",
    Pragma: "no-cache",
    Expires: "0",
  };
}

Deno.serve((req: Request): Response => {
  const requestId = crypto.randomUUID();
  const cors = getCorsHeaders(req);
  const common = {
    ...cors,
    ...noStoreHeaders(),
    "x-build-tag": BUILD_TAG,
    "x-request-id": requestId,
  };

  if (req.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: common });
  }

  if (req.method !== "GET" && req.method !== "POST") {
    return new Response(
      JSON.stringify({ error: "Method not allowed", build: BUILD_TAG }),
      { status: 405, headers: { ...common, "Content-Type": "application/json" } },
    );
  }

  return new Response(
    JSON.stringify({
      ok: true,
      fn: FN,
      build: BUILD_TAG,
      request_id: requestId,
      method: req.method,
      ts: new Date().toISOString(),
    }),
    { status: 200, headers: { ...common, "Content-Type": "application/json" } },
  );
});
