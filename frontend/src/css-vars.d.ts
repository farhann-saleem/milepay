// Allow CSS custom properties (style={{ "--i": 2 }}) in React style objects.
import "react";

declare module "react" {
  interface CSSProperties {
    [key: `--${string}`]: string | number | undefined;
  }
}
