import { Fill } from "@/ui/icons";
import { cx } from "@/util";
import { ButtonIcon, type IconButtonProps } from "./ButtonIcon";

export function ButtonStop({ className, ...props }: IconButtonProps) {
  return (
    <ButtonIcon className={cx("size-12 rounded-full", className)} {...props}>
      <Fill.Stop className="size-6" />
    </ButtonIcon>
  );
}
