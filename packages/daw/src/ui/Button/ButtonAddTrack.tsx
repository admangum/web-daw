import { Fill } from "@/ui/icons";
import { cx } from "@/util";
import { ButtonBase, type IconButtonProps } from "./ButtonBase";

export function ButtonAddTrack({ className, ...props }: IconButtonProps) {
  return (
    <ButtonBase className={cx("size-8 rounded-full", className)} {...props}>
      <Fill.RowsPlusBottom className="size-5" />
    </ButtonBase>
  );
}
