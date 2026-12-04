import { Regular } from "@/ui/icons";
import { cx } from "@/util";
import { ButtonBase, type IconButtonProps } from "./ButtonBase";

export function ButtonHelp({ className, ...props }: IconButtonProps) {
  return (
    <ButtonBase className={cx("size-8 rounded-full", className)} {...props}>
      <Regular.QuestionMark className="size-icon translate-y-[0px]" />
    </ButtonBase>
  );
}
