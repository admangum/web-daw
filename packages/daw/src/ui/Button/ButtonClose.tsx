import { Regular } from "@/ui/icons";
import { cx } from "@/util";
import { ButtonIcon, type IconButtonProps } from "./ButtonIcon";

export function ButtonClose({ className, ...props }: IconButtonProps) {
  return (
    <ButtonIcon className={cx("size-8 rounded-full", className)} {...props}>
      <Regular.X className="size-icon" />
    </ButtonIcon>
  );
}
