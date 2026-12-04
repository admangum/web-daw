import { Fill } from "@/ui/icons";
import { cx } from "@/util";
import { ButtonBase, type IconButtonProps } from "./ButtonBase";

export function ButtonPause({ className, ...props }: IconButtonProps) {
  return (
    <ButtonBase className={cx("size-12 rounded-full", className)} {...props}>
      <Fill.Pause className="size-6" />
    </ButtonBase>
  );
}
