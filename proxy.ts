import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!supabaseUrl || !supabaseKey) {
    const pathname = request.nextUrl.pathname;
    const protectedRoute = ["/dashboard", "/income", "/expenses", "/budgets", "/savings", "/accounts", "/recurring", "/calendar", "/reports", "/debts", "/settings"].some((route) => pathname === route || pathname.startsWith(`${route}/`));
    return protectedRoute ? NextResponse.redirect(new URL("/login?configuration=missing", request.url)) : response;
  }
  const supabase = createServerClient(supabaseUrl, supabaseKey, { cookies: { getAll: () => request.cookies.getAll(), setAll: (cookiesToSet: { name: string; value: string; options?: any }[]) => cookiesToSet.forEach(({ name, value, options }) => { response.cookies.set(name, value, options); }) } });
  const { data: { user } } = await supabase.auth.getUser();
  const pathname = request.nextUrl.pathname;
  const authRoute = ["/login", "/register", "/forgot-password", "/reset-password"].includes(pathname);
  const protectedRoute = ["/dashboard", "/income", "/expenses", "/budgets", "/savings", "/accounts", "/recurring", "/calendar", "/reports", "/debts", "/settings"].some((route) => pathname === route || pathname.startsWith(`${route}/`));
  if (!user && protectedRoute) return NextResponse.redirect(new URL(`/login?next=${encodeURIComponent(pathname)}`, request.url));
  if (user && authRoute && pathname !== "/reset-password") return NextResponse.redirect(new URL("/dashboard", request.url));
  return response;
}

export const config = { matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"] };
