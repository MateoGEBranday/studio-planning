// Universal viewer sign-in. Accepts either the viewer password (sets a
// viewer cookie) or the admin password (sets both admin + viewer
// cookies, so the user goes straight through to /admin). After login
// the user is sent back to `next` if provided, otherwise to /.

import { redirect } from "next/navigation";
import {
  checkPassword,
  checkViewerPassword,
  isAdmin,
  isViewer,
  makeSessionToken,
  setAdminCookie,
  setViewerCookie,
} from "@/lib/auth";

export const dynamic = "force-dynamic";

async function loginAction(formData: FormData) {
  "use server";
  const pw = String(formData.get("password") || "");
  const nextPath = String(formData.get("next") || "/") || "/";
  const safeNext = nextPath.startsWith("/") && !nextPath.startsWith("//")
    ? nextPath
    : "/";

  if (checkPassword(pw)) {
    // Admin password: unlock both tiers.
    setAdminCookie(makeSessionToken());
    setViewerCookie(makeSessionToken());
    redirect(safeNext === "/" ? "/admin" : safeNext);
  }
  if (checkViewerPassword(pw)) {
    setViewerCookie(makeSessionToken());
    redirect(safeNext);
  }
  const back = `/login?error=1${safeNext !== "/" ? `&next=${encodeURIComponent(safeNext)}` : ""}`;
  redirect(back);
}

export default function ViewerLoginPage({
  searchParams,
}: {
  searchParams: { error?: string; next?: string };
}) {
  if (isAdmin()) redirect("/admin");
  if (isViewer()) redirect(searchParams.next || "/");
  const hasError = !!searchParams.error;
  const nextPath = searchParams.next || "/";
  return (
    <div className="min-h-screen bg-bday-bg text-bday-text flex items-center justify-center px-6">
      <form
        action={loginAction}
        className="w-full max-w-sm bg-bday-surface border border-bday-border rounded-2xl p-8 flex flex-col gap-4"
      >
        <h1 className="text-[20px] font-medium tracking-tight">Studio workload</h1>
        <p className="text-[12px] text-bday-text3 lowercase">
          internal site — password required
        </p>
        <input
          type="password"
          name="password"
          required
          autoFocus
          autoComplete="current-password"
          placeholder="password"
          className="bg-bday-surface2 border border-bday-border rounded-lg px-3 py-2.5 text-[14px] text-bday-text outline-none focus:border-bday-orange transition"
        />
        <input type="hidden" name="next" value={nextPath} />
        {hasError && (
          <p className="text-[12px] text-bday-festive lowercase">incorrect password</p>
        )}
        <button
          type="submit"
          className="bg-bday-orange text-[#0E0E0E] font-semibold rounded-lg py-2.5 hover:opacity-90 transition"
        >
          Enter
        </button>
      </form>
    </div>
  );
}
