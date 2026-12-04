import type { ComponentPropsWithRef, PropsWithChildren } from "react";
import { cx } from "@/util";

interface Props extends ComponentPropsWithRef<"button"> {
  className?: string;
}
export function ButtonBase({ children, ref, className, ...props }: PropsWithChildren<Props>) {
  return (
    <button
      type="button"
      className={cx(
        "cursor-pointer bg-slate-700 text-sm font-medium text-slate-200 hover:bg-slate-600",
        className
      )}
      ref={ref}
      {...props}
    >
      {children}
    </button>
  );
}
