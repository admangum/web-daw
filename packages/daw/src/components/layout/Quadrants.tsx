import type { ReactNode, Ref } from "react";
import { cx } from "@/util";

interface Props {
  tl: ReactNode;
  tr: ReactNode;
  br: ReactNode;
  bl: ReactNode;
  className?: string;
  ref?: Ref<HTMLDivElement>;
}
export function Quadrants({ tl, tr, br, bl, className, ref }: Props) {
  return (
    <div ref={ref} className={cx("grid h-full w-full scrollbar-none overflow-auto", className)}>
      {/* <!-- Top Left (0,0): Completely frozen --> */}
      <div className="bg-slate-1000 sticky top-0 left-0 z-30">{tl}</div>

      {/* <!-- Top Right (0,1): Sticks vertically, scrolls horizontally --> */}
      <div className="sticky top-0 z-20 bg-slate-900">{tr}</div>

      {/* <!-- Bottom Left (1,0): Sticks horizontally, scrolls vertically --> */}
      <div className="bg-slate-1000 sticky left-0 z-20">{bl}</div>

      {/* <!-- Bottom Right (1,1): Massive contents, free scrolling on both axes --> */}
      <div className="z-10">{br}</div>
    </div>
  );
}
