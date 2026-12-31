import { cx } from "@/util";

/** Matches TimeRuler's height so the header column and lane column stay row-aligned. */
interface Props {
  className?: string;
}
export function TimeRulerSpacer({ className }: Props) {
  return (
    <div
      className={cx("bg-slate-1000 h-full w-full border-r border-b border-slate-800", className)}
    />
  );
}
