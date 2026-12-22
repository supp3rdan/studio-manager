import { NextResponse } from "next/server";
import { caminhoSeguro } from "@/lib/caminho-seguro";
import { createClient } from "@/lib/supabase/server";
import type { EmailOtpType } from "@supabase/supabase-js";

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const token_hash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;
  const next = caminhoSeguro(searchParams.get("next")) ?? "/email-confirmado";

  const supabase = await createClient();

  // Handle PKCE authorization code exchange
  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      return NextResponse.redirect(`${origin}${next}`);
    }
  }

  // Handle token_hash verification (common in email confirmation links)
  if (token_hash && type) {
    const { error } = await supabase.auth.verifyOtp({
      type,
      token_hash,
    });
    if (!error) {
      return NextResponse.redirect(`${origin}${next}`);
    }
  }

  // Check if session is already active
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (user) {
    return NextResponse.redirect(`${origin}${next}`);
  }

  // Fallback if verification could not establish session
  const fallback = next.includes("redefinir-senha")
    ? "/recuperar-senha?error=link_expirado"
    : "/email-confirmado?status=erro";
  return NextResponse.redirect(`${origin}${fallback}`);
}
