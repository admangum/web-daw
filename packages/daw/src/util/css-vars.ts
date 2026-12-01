import type { CSSProperties } from "react";

type CSSVars = Record<`--${string}`, string | number | undefined>;

export function cssVars(vars: CSSVars): CSSProperties {
  return vars as CSSProperties;
}
