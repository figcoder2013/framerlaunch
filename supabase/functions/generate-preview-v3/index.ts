const BUILD_TAG = "DEPRECATED-generate-preview-v3@410";
const FN = "generate-preview-v3";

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

Deno.serve(async (req: Request): Promise<Response> => {
  const requestId = crypto.randomUUID();
  const cors = getCorsHeaders(req);

  if (req.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: { ...cors, ...noStoreHeaders() } });
  }

  const headers: Record<string, string> = {
    ...cors,
    ...noStoreHeaders(),
    "Content-Type": "application/json",
    "x-request-id": requestId,
    "x-build-tag": BUILD_TAG,
  };

  // Always return 410 so stale bundles are obvious in Network tab
  return new Response(
    JSON.stringify({
      success: false,
      deprecated: true,
      fn: FN,
      build: BUILD_TAG,
      request_id: requestId,
      message: "This endpoint is deprecated. Use /functions/v1/generate-preview",
      use: "generate-preview",
    }),
    { status: 410, headers },
  );
});
