import "#shared/ui/styles.css";
import "./theme.css";
import type { CSSProperties, ReactNode } from "react";
import { Manrope, Sora } from "next/font/google";
import { SiteLayout } from "#shared/ui";
import { site } from "../site.config";

// Self-hosted at build time (zero requests to Google Fonts at runtime).
const display = Sora({
  subsets: ["latin", "latin-ext"],
  weight: ["600", "700"],
  variable: "--font-display",
  display: "swap",
});

const body = Manrope({
  subsets: ["latin", "latin-ext", "cyrillic"],
  weight: ["400", "600"],
  variable: "--font-body",
  display: "swap",
});

const theme = site.theme ? ({ "--tk-brand": site.theme.accent } as CSSProperties) : undefined;

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${body.variable} ${display.variable}`} style={theme} suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html:
              "(function(){var m=location.pathname.match(/^\\/(es|pt|hi|ur|id|fr|de|ar|ru|zh)(?:\\/|$)/);if(m){document.documentElement.lang=m[1];if(m[1]==='ar'||m[1]==='ur')document.documentElement.dir='rtl';}})()",
          }}
        />
      </head>
      <body>
        <SiteLayout site={site}>{children}</SiteLayout>
      </body>
    </html>
  );
}
