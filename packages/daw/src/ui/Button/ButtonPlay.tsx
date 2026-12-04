import { Fill } from "@/ui/icons";
import { cx } from "@/util";
import { ButtonBase, type IconButtonProps } from "./ButtonBase";

export function ButtonPlay({ className, ...props }: IconButtonProps) {
  return (
    <ButtonBase className={cx("size-12 rounded-full", className)} {...props}>
      <Fill.Play className="size-6" />
    </ButtonBase>
  );
}
