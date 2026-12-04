import type { ComponentPropsWithRef, PropsWithChildren } from "react";
import { cx } from "@/util";
import { ButtonBase } from "./ButtonBase";

export type IconButtonProps = Omit<ComponentPropsWithRef<"button">, "children">;

interface Props extends ComponentPropsWithRef<"button"> {
  className?: string;
}
export function ButtonRounded({ children, className, ...props }: PropsWithChildren<Props>) {
  return (
    <ButtonBase className={cx("rounded-full", className)} {...props}>
      {children}
    </ButtonBase>
  );
}
