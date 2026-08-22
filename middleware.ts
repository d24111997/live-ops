import { createServerClient } from '@supabase/ssr';
import type { CookieOptions } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';

const ROLE_HOME: Record<string, string> = {
  admin: '/admin',
  manager: '/dashboard',
  staff: '/sessions',
};

const ROLE_PATHS: Record<string, string[]> = {
  admin: ['/admin'],
  manager: ['/dashboard', '/rooms', '/sessions'],
  staff: ['/sessions'],
};

export async function middleware(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet: Array<{ name: string; value: string; options: CookieOptions }>) {
          for (const { name, value } of cookiesToSet) {
            request.cookies.set(name, value);
          }
          response = NextResponse.next({ request });
          for (const { name, value, options } of cookiesToSet) {
            response.cookies.set(name, value, options);
          }
        },
      },
    },
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const pathname = request.nextUrl.pathname;
  const isLoginPath = pathname === '/login';

  // Chưa đăng nhập → bắt buộc /login
  if (!user) {
    if (!isLoginPath) {
      const url = request.nextUrl.clone();
      url.pathname = '/login';
      return NextResponse.redirect(url);
    }
    return response;
  }

  // Đã đăng nhập: role claim
  const rawRole = user.app_metadata?.role as unknown;
  const role = rawRole === 'admin' || rawRole === 'manager' || rawRole === 'staff' ? rawRole : null;

  if (!role) {
    await supabase.auth.signOut();
    const url = request.nextUrl.clone();
    url.pathname = '/login';
    return NextResponse.redirect(url);
  }

  // Đã đăng nhập vào /login hoặc / → về trang của role
  if (isLoginPath || pathname === '/') {
    const url = request.nextUrl.clone();
    url.pathname = ROLE_HOME[role];
    return NextResponse.redirect(url);
  }

  // Kiểm tra quyền truy cập path theo role
  const allowed = ROLE_PATHS[role]?.some((p) => pathname === p || pathname.startsWith(`${p}/`)) ?? false;
  if (!allowed) {
    const url = request.nextUrl.clone();
    url.pathname = ROLE_HOME[role];
    return NextResponse.redirect(url);
  }

  return response;
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|api|.*\\..*).*)'],
};
