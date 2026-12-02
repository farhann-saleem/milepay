import type { Metadata } from "next";
import localFont from "next/font/local";
import { askEarly, detectOs, signedIn, wideScreenZoom } from "./head-scripts";
import "./globals.css";

// Cal Sans variable font (weights 400-700), same as cal.com.
const calSans = localFont({
  src: "./CalSansVF.woff2",
  variable: "--font-cal-sans",
  weight: "400 700",
  display: "swap",
  adjustFontFallback: "Arial",
});

/**
 * Theme, before paint. Choice comes from the `theme` cookie ("light" | "dark"; none = "system").
 * Sets `.dark`, `color-scheme` and `data-theme-choice` on <html>, then keeps them current when
 * the OS switches (System only), another tab changes the choice (storage event), or the page
 * comes back from the bfcache. Exposes `window.__applyTheme` for the controls and fires
 * `milepay:theme` after every apply. Only a choice made in this page cross-fades (view
 * transition); OS and other-tab changes switch instantly, and never inside an iframe, because
 * Chrome's renderer crashed when a page and its same-origin iframe ran view transitions at once.
 * Names must match src/lib/theme.ts.
 */
const themeScript = `(function(){try{
var q=matchMedia("(prefers-color-scheme: dark)"),still=matchMedia("(prefers-reduced-motion: reduce)"),r=document.documentElement;
function choice(){var m=document.cookie.match(/(?:^|; )theme=(light|dark)(?:;|$)/);return m?m[1]:"system";}
function set(dark){r.classList.toggle("dark",dark);r.style.colorScheme=dark?"dark":"light";}
function done(){try{window.dispatchEvent(new Event("milepay:theme"));}catch(e){}}
function apply(animate){var c=choice(),dark=c==="system"?q.matches:c==="dark";r.setAttribute("data-theme-choice",c);
if(r.classList.contains("dark")===dark)return done();
if(animate!==true||!document.startViewTransition||still.matches||document.hidden||window.top!==window){set(dark);return done();}
r.setAttribute("data-theme-switch","");var end=function(){r.removeAttribute("data-theme-switch");};
var t=document.startViewTransition(function(){set(dark);done();});t.finished.then(end,end);}
var c0=choice();r.setAttribute("data-theme-choice",c0);set(c0==="system"?q.matches:c0==="dark");
q.addEventListener("change",function(){apply();});
window.addEventListener("storage",function(e){if(e.key===null||e.key==="theme")apply();});
window.addEventListener("pageshow",function(e){if(e.persisted)apply();});
window.__applyTheme=function(){apply(true);};}catch(e){}})();`;

export const metadata: Metadata = {
  title: "MilePay | Milestone escrow and tax ledger for freelancers",
  description:
    "MilePay holds the client's money for each milestone, releases it the moment they approve, and works out export vs domestic tax for Pakistan's freelancers and small agencies.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`font-sans ${calSans.variable}`} data-scroll-behavior="smooth" suppressHydrationWarning>
      <head>
        {/* Run before paint: wide-screen zoom, light/dark theme, OS + signed-in flags. */}
        {[wideScreenZoom, signedIn, themeScript, detectOs, askEarly].map((code, i) => (
          <script key={i} dangerouslySetInnerHTML={{ __html: code }} />
        ))}
      </head>
      <body className="bg-(--page-surface) text-foreground antialiased">{children}</body>
    </html>
  );
}
