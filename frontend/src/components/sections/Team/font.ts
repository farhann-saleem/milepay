// The heavy condensed face for the big team names, close to 8x.life's "8x Statement".
// Anton is self-hosted by next/font at build time (no request to Google from the browser).
import { Anton } from "next/font/google";

export const teamFont = Anton({ weight: "400", subsets: ["latin"], display: "swap", variable: "--font-team" });
