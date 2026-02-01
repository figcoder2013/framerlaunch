import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

// Hash token with SHA-256
async function hashToken(token: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(token);
  const hashBuffer = await crypto.subtle.digest("SHA-256", data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, "0")).join("");
}

// Error page HTML
function getErrorPageHtml(appUrl: string): string {
  return `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Link Expired | FramerLaunch</title>
        <style>
          * { margin: 0; padding: 0; box-sizing: border-box; }
          body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
            min-height: 100vh;
            display: flex;
            align-items: center;
            justify-content: center;
            background-color: #f5f5f5;
            padding: 20px;
          }
          .container {
            max-width: 400px;
            text-align: center;
            background: #ffffff;
            padding: 48px 32px;
            border-radius: 16px;
            box-shadow: 0 4px 12px rgba(0,0,0,0.08);
          }
          h1 {
            font-size: 24px;
            font-weight: 600;
            color: #1a1a1a;
            margin-bottom: 12px;
          }
          p {
            font-size: 16px;
            color: #666666;
            line-height: 1.6;
            margin-bottom: 24px;
          }
          a {
            display: inline-block;
            padding: 14px 28px;
            background-color: #000000;
            color: #ffffff;
            text-decoration: none;
            border-radius: 8px;
            font-weight: 500;
            font-size: 16px;
            transition: background-color 0.2s;
          }
          a:hover {
            background-color: #333333;
          }
        </style>
      </head>
      <body>
        <div class="container">
          <h1>Link expired or invalid</h1>
          <p>This verification link has expired or is no longer valid. Please request a new one to access your website plan.</p>
          <a href="${appUrl}/preview">Get a new link</a>
        </div>
      </body>
    </html>
  `;
}

serve(async (req: Request): Promise<Response> => {
  // Handle CORS preflight
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  if (req.method !== "GET") {
    return new Response("Method not allowed", { status: 405 });
  }

  const appUrl = Deno.env.get("APP_URL") || "";

  try {
    // Extract token from query params
    const url = new URL(req.url);
    const token = url.searchParams.get("token");

    console.log("Verifying token:", token ? `${token.substring(0, 8)}...` : "none");

    if (!token) {
      console.log("No token provided");
      return new Response(getErrorPageHtml(appUrl), {
        status: 400,
        headers: { "Content-Type": "text/html" },
      });
    }

    // Hash the provided token
    const tokenHash = await hashToken(token);
    console.log("Token hash computed:", tokenHash.substring(0, 16) + "...");

    // Initialize Supabase client with service role key
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Find lead with matching hash and valid expiry
    const { data: lead, error: leadError } = await supabase
      .from("leads")
      .select("id, token_expires_at")
      .eq("verification_token_hash", tokenHash)
      .single();

    if (leadError || !lead) {
      console.log("Lead not found or error:", leadError?.message);
      return new Response(getErrorPageHtml(appUrl), {
        status: 400,
        headers: { "Content-Type": "text/html" },
      });
    }

    // Check if token has expired
    const now = new Date();
    const expiresAt = new Date(lead.token_expires_at);

    if (now > expiresAt) {
      console.log("Token expired. Expires at:", expiresAt.toISOString(), "Now:", now.toISOString());
      return new Response(getErrorPageHtml(appUrl), {
        status: 400,
        headers: { "Content-Type": "text/html" },
      });
    }

    console.log("Token valid for lead:", lead.id);

    // Update lead: verified=true, verified_at=now(), stage='verified', clear token hash
    const { error: updateError } = await supabase
      .from("leads")
      .update({
        verified: true,
        verified_at: new Date().toISOString(),
        stage: "verified",
        verification_token_hash: null, // Clear token for security
      })
      .eq("id", lead.id);

    if (updateError) {
      console.error("Failed to update lead:", updateError);
      return new Response(getErrorPageHtml(appUrl), {
        status: 500,
        headers: { "Content-Type": "text/html" },
      });
    }

    console.log("Lead verified successfully:", lead.id);

    // Redirect to /plan?lead=<lead_id>
    const redirectUrl = `${appUrl}/plan?lead=${lead.id}`;
    console.log("Redirecting to:", redirectUrl);

    return new Response(null, {
      status: 302,
      headers: {
        Location: redirectUrl,
      },
    });

  } catch (error) {
    console.error("Unexpected error:", error);
    return new Response(getErrorPageHtml(appUrl), {
      status: 500,
      headers: { "Content-Type": "text/html" },
    });
  }
});
