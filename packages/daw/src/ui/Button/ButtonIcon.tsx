import type { ComponentPropsWithRef, PropsWithChildren } from "react";
import { cx } from "@/util";
import { ButtonBase } from "./ButtonBase";

export type IconButtonProps = Omit<ComponentPropsWithRef<"button">, "children">;

interface Props extends ComponentPropsWithRef<"button"> {
  className?: string;
}
export function ButtonIcon({ children, className, ...props }: PropsWithChildren<Props>) {
  return (
    <ButtonBase className={cx("flex items-center justify-center", className)} {...props}>
      {children}
    </ButtonBase>
  );
}
