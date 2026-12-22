// Password gate. Accepts either the viewer or admin password; redirects to
// `next` (or / if not provided). This app is admin-first, so VIEWER_PASSWORD
// can be unset — admin cookie implies viewer access.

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
  const safeNext =
    nextPath.startsWith("/") && !nextPath.startsWith("//") ? nextPath : "/";

  if (checkPassword(pw)) {
    setAdminCookie(makeSessionToken());
    setViewerCookie(makeSessionToken());
    redirect(safeNext);
  }
  if (checkViewerPassword(pw)) {
    setViewerCookie(makeSessionToken());
    redirect(safeNext);
  }
  const back = `/login?error=1${
    safeNext !== "/" ? `&next=${encodeURIComponent(safeNext)}` : ""
  }`;
  redirect(back);
}

export default function LoginPage({
  searchParams,
}: {
  searchParams: { error?: string; next?: string };
}) {
  if (isAdmin()) redirect("/");
  if (isViewer()) redirect(searchParams.next || "/");
  const hasError = !!searchParams.error;
  const nextPath = searchParams.next || "/";

  return (
    <div
      style={{
        minHeight: "100vh",
        background: "#1B79BC",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "24px",
        fontFamily:
          '"Geist", ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif',
        color: "#0D3C5D",
      }}
    >
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 28, maxWidth: 420, width: "100%" }}>
        {/* Branday lockup */}
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <svg viewBox="0 0 851 586" width="130" height="90" aria-hidden="true">
            <g clipPath="url(#lcp0)">
              <path d="M669.468 61.0766C658.515 58.8687 647.83 61.7288 640.61 64.1714C625.389 69.3204 605.515 80.0733 584.605 91.272C540.809 114.728 481.95 146.152 410.532 165.262L417.345 190.654L420.836 189.708C568.191 149.271 662.465 59.7468 671.753 94.3638C681.078 129.118 596.716 278.678 453.336 318.035L451.647 318.493C307.804 356.983 159.335 269.868 148.925 234.705L148.809 234.294C139.447 199.404 267.119 230.852 417.345 190.654L410.532 165.262C338.675 184.489 271.957 186.664 222.421 188.188C198.777 188.916 176.248 189.504 160.55 192.627C153.103 194.109 142.412 196.963 134.034 204.38C129.301 208.571 125.192 214.323 123.213 221.658C121.283 228.815 121.896 235.561 123.382 241.098C126.199 251.596 132.968 260.574 139.268 267.37C146.053 274.691 154.669 281.986 164.444 288.976C184.04 302.989 210.108 317.065 240.203 328.529C300.17 351.373 379.382 365.045 458.46 343.886C537.537 322.726 599.291 271.334 639.786 221.608C660.109 196.653 675.637 171.447 685.592 149.527C690.557 138.593 694.366 127.973 696.577 118.245C698.566 109.496 699.911 98.7536 697.433 88.5459L697.18 87.56L697.036 87.036C695.505 81.6065 692.651 75.6585 687.525 70.5844C682.109 65.225 675.653 62.3232 669.468 61.0766Z" fill="url(#lp0)"/>
              <mask id="lmask0" style={{maskType:"alpha"}} maskUnits="userSpaceOnUse" x="147" y="0" width="526" height="329">
                <path fillRule="evenodd" clipRule="evenodd" d="M368.59 9.61867C509.753 -28.1539 655.369 55.0424 670.585 91.39C671.062 92.2556 671.452 93.2445 671.752 94.3639C681.077 129.118 596.716 278.678 453.336 318.035L451.646 318.493C310.477 356.267 164.854 273.063 149.648 236.718C149.172 235.853 148.783 234.865 148.483 233.748C139.16 198.993 223.521 49.434 366.9 10.0766L368.59 9.61867Z" fill="#FFC300"/>
              </mask>
              <g mask="url(#lmask0)"><g mask="url(#lorb)"><circle cx="429.986" cy="239.231" r="197.67" transform="rotate(-15 429.986 239.231)" fill="url(#lp1)"/></g></g>
              <path d="M154.654 445.047C161.137 430.352 169.393 423.746 197.875 423.746V450.955C179.886 450.955 169.672 455.75 163.624 461.449C158.458 466.318 154.654 473.158 154.654 482.609V540.327H129.918V425.807H154.654V445.047Z" fill="#FFFBF5"/>
              <path d="M790.03 425.807H816.369L772.394 543.99C761.629 573.078 742.848 587.737 716.508 586.133V563.001C732.541 563.917 741.245 555.671 746.971 540.555L748.116 538.264L699.56 425.807H726.586L760.713 508.948L790.03 425.807Z" fill="#FFFBF5"/>
              <path d="M666.756 425.808H691.492V540.327H666.756V523.836C658.052 535.975 644.539 543.304 626.674 543.304C595.525 543.304 569.644 516.965 569.644 483.067C569.644 448.94 595.525 422.83 626.674 422.83C644.539 422.83 658.052 430.159 666.756 442.069V425.808ZM630.568 519.713C651.181 519.713 666.756 504.368 666.756 483.067C666.756 461.767 651.181 446.421 630.568 446.421C609.954 446.421 594.38 461.767 594.38 483.067C594.38 504.368 609.954 519.713 630.568 519.713Z" fill="#FFFBF5"/>
              <path d="M536.836 380H561.572V540.327H536.836V523.836C528.133 535.975 514.619 543.304 496.754 543.304C465.605 543.304 439.724 516.965 439.724 483.067C439.724 448.941 465.605 422.83 496.754 422.83C514.619 422.83 528.133 430.159 536.836 442.069V380ZM500.648 519.713C521.261 519.713 536.836 504.368 536.836 483.067C536.836 461.767 521.261 446.421 500.648 446.421C480.034 446.421 464.46 461.767 464.46 483.067C464.46 504.368 480.034 519.713 500.648 519.713Z" fill="#FFFBF5"/>
              <path d="M388.033 424.738C413.685 424.738 432.008 442.145 432.008 471.92V542.235H407.272V474.44C407.272 457.033 397.195 447.871 381.62 447.871C365.358 447.871 352.532 457.491 352.532 480.853V542.235H327.796V427.716H352.532V442.374C360.09 430.464 372.458 424.738 388.033 424.738Z" fill="#FFFBF5"/>
              <path d="M294.988 425.808H319.724V540.327H294.988V523.836C286.285 535.975 272.772 543.304 254.907 543.304C223.757 543.304 197.876 516.965 197.876 483.067C197.876 448.94 223.757 422.83 254.907 422.83C272.772 422.83 286.285 430.159 294.988 442.069V425.808ZM258.8 519.713C279.414 519.713 294.988 504.368 294.988 483.067C294.988 461.767 279.414 446.421 258.8 446.421C238.187 446.421 222.612 461.767 222.612 483.067C222.612 504.368 238.187 519.713 258.8 519.713Z" fill="#FFFBF5"/>
              <path d="M64.8179 422.83C95.9671 422.83 121.848 448.941 121.848 483.067C121.848 516.965 95.9671 543.304 64.8179 543.304C46.9529 543.304 33.4396 535.975 24.7362 523.836V540.327H0V380H24.7362V442.069C33.4396 430.159 46.9529 422.83 64.8179 422.83ZM60.9242 519.713C81.5377 519.713 97.1123 504.368 97.1123 483.067C97.1123 461.767 81.5377 446.421 60.9242 446.421C40.3108 446.421 24.7362 461.767 24.7362 483.067C24.7362 504.368 40.3108 519.713 60.9242 519.713Z" fill="#FFFBF5"/>
              <path d="M833.821 414.515C823.982 414.515 816.485 407.063 816.485 397.257C816.485 387.53 824.06 380 833.821 380C843.66 380 851 387.374 851 397.257C851 407.141 843.66 414.515 833.821 414.515ZM833.821 411.22C841.708 411.22 847.486 405.337 847.486 397.257C847.486 389.178 841.708 383.295 833.821 383.295C825.856 383.295 819.999 389.256 819.999 397.257C819.999 405.337 825.856 411.22 833.821 411.22ZM830.151 406.749H826.637V387.217H834.758C839.131 387.217 842.02 389.413 842.02 393.1C842.02 395.689 840.536 397.885 838.116 398.905L842.254 406.749H838.428L834.914 399.846H830.151V406.749ZM838.272 393.492C838.272 391.531 837.022 390.59 834.68 390.59H830.151V396.63H834.68C836.944 396.63 838.272 395.375 838.272 393.492Z" fill="#FFFBF5"/>
            </g>
            <defs>
              <mask id="lorb" maskUnits="userSpaceOnUse" x="0" y="0" width="851" height="586">
                <rect x="0" y="0" width="851" height="586" fill="url(#lorbg)"/>
              </mask>
              <radialGradient id="lorbg" cx="445" cy="295" r="264" gradientUnits="userSpaceOnUse">
                <stop offset="0.84" stopColor="white"/>
                <stop offset="0.92" stopColor="white" stopOpacity="0.55"/>
                <stop offset="1" stopColor="white" stopOpacity="0"/>
              </radialGradient>
              <radialGradient id="lp0" cx="296" cy="354" r="485" gradientUnits="userSpaceOnUse">
                <stop stopColor="#FFFBF5"/>
                <stop offset="0.3" stopColor="#FFEBA6"/>
                <stop offset="0.42" stopColor="#FFDD73"/>
                <stop offset="0.73" stopColor="#FFC300"/>
                <stop offset="0.86" stopColor="#FF961E"/>
                <stop offset="0.96" stopColor="#FF6A00"/>
              </radialGradient>
              <linearGradient id="lp1" x1="610" y1="70" x2="300" y2="355" gradientUnits="userSpaceOnUse">
                <stop offset="0.05" stopColor="#FF6A00"/>
                <stop offset="0.5" stopColor="#FFC300"/>
                <stop offset="0.92" stopColor="#FFFBF5"/>
              </linearGradient>
              <clipPath id="lcp0"><rect width="851" height="586" fill="white"/></clipPath>
            </defs>
          </svg>
          <div style={{ paddingLeft: 16, borderLeft: "1px solid rgba(255,255,255,0.3)", color: "#FFF", fontSize: 18, fontWeight: 500, letterSpacing: "-0.01em", lineHeight: 1.1 }}>
            make{" "}
            <span style={{ fontFamily: '"Newsreader", Georgia, serif', fontStyle: "italic", fontWeight: 500 }}>sparks</span>
            <br />
            happen
          </div>
        </div>

        <div style={{ color: "rgba(255,255,255,0.85)", fontSize: 11, textTransform: "uppercase", letterSpacing: "0.22em", fontWeight: 500 }}>
          Studio Planning · Admin
        </div>

        {/* Password card */}
        <form
          action={loginAction}
          style={{
            width: "100%",
            background: "#FFFFFF",
            border: "1px solid #CDE4F3",
            borderRadius: 16,
            padding: 28,
            display: "flex",
            flexDirection: "column",
            gap: 14,
            boxShadow: "0 10px 40px rgba(13,60,93,0.2)",
          }}
        >
          <label
            htmlFor="password"
            style={{
              fontSize: 11,
              textTransform: "uppercase",
              letterSpacing: "0.1em",
              color: "#6B8AA6",
              fontWeight: 500,
            }}
          >
            Enter password
          </label>
          <input
            id="password"
            type="password"
            name="password"
            required
            autoFocus
            autoComplete="current-password"
            placeholder="••••••••"
            style={{
              fontFamily: "inherit",
              fontSize: 15,
              padding: "12px 14px",
              border: "1px solid #CDE4F3",
              borderRadius: 10,
              background: "#F3F9FD",
              color: "#0D3C5D",
              outline: "none",
            }}
          />
          <input type="hidden" name="next" value={nextPath} />
          {hasError && (
            <p style={{ margin: 0, fontSize: 12, color: "#D13A2E", fontWeight: 500 }}>
              Wrong password — try again
            </p>
          )}
          <button
            type="submit"
            style={{
              marginTop: 4,
              height: 44,
              background: "#FFC300",
              color: "#3B2E05",
              fontWeight: 600,
              fontFamily: "inherit",
              fontSize: 14,
              border: "none",
              borderRadius: 999,
              cursor: "pointer",
              letterSpacing: "0.01em",
              boxShadow: "0 1px 2px rgba(13,60,93,0.15)",
            }}
          >
            Enter →
          </button>
        </form>

        <div style={{ color: "rgba(255,255,255,0.7)", fontSize: 11, textAlign: "center" }}>
          Private · Branday creative team
        </div>
      </div>
    </div>
  );
}
