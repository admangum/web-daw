import { Fill } from "@/ui/icons";
import { cx } from "@/util";
import { ButtonIcon, type IconButtonProps } from "./ButtonIcon";

export function ButtonRecord({ className, ...props }: IconButtonProps) {
  return (
    <ButtonIcon
      className={cx("group flex items-center justify-center rounded-full", className)}
      {...props}
    >
      <Fill.Record className="size-icon" />
    </ButtonIcon>
  );
}
