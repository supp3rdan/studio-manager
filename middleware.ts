import { caminhoSeguro } from "@/lib/caminho-seguro";
import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { getSupabaseAnonKey, getSupabaseUrl } from "@/lib/supabase/url";

export async function middleware(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request });

  const pathname = request.nextUrl.pathname;

  // Static / PWA assets pass through without auth check
  if (
    pathname === "/sw.js" ||
    pathname === "/manifest.json" ||
    pathname.startsWith("/icons/")
  ) {
    return supabaseResponse;
  }

  const supabase = createServerClient(
    getSupabaseUrl(),
    getSupabaseAnonKey(),
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet: Array<{ name: string; value: string; options?: any }>) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          );
          supabaseResponse = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  // Refresh session
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const isAuthPage =
    pathname.startsWith("/login") ||
    pathname.startsWith("/register") ||
    pathname.startsWith("/recuperar-senha");

  const isPublicPath =
    isAuthPage ||
    pathname.startsWith("/redefinir-senha") ||
    pathname.startsWith("/email-confirmado") ||
    pathname.startsWith("/p/") ||
    pathname.startsWith("/a/") ||
    pathname.startsWith("/api/cron/") ||
    pathname.startsWith("/buscar") ||
    pathname.startsWith("/api/auth") ||
    pathname.startsWith("/api/agendamentos/publico") ||
    pathname.startsWith("/api/horarios-disponiveis") ||
    pathname === "/";

  // Redirect unauthenticated users to login (RNF02)
  if (!user && !isPublicPath) {
    const redirectUrl = request.nextUrl.clone();
    redirectUrl.pathname = "/login";
    // Preserva o destino (ex.: link "Preciso remarcar" do e-mail)
    redirectUrl.search = "";
    if (!pathname.startsWith("/api/")) {
      redirectUrl.searchParams.set("next", pathname + request.nextUrl.search);
    }
    return NextResponse.redirect(redirectUrl);
  }

  // Redirect authenticated users away from auth pages
  if (user && isAuthPage) {
    const next = request.nextUrl.searchParams.get("next");
    const destino = caminhoSeguro(next) ?? "/dashboard";
    return NextResponse.redirect(new URL(destino, request.url));
  }

  return supabaseResponse;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|manifest.json|sw.js|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
