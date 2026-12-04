import { Regular } from "@/ui/icons";
import { cx } from "@/util";
import { ButtonIcon, type IconButtonProps } from "./ButtonIcon";

export function ButtonHelp({ className, ...props }: IconButtonProps) {
  return (
    <ButtonIcon className={cx("size-8 rounded-full", className)} {...props}>
      <Regular.QuestionMark className="size-icon" />
    </ButtonIcon>
  );
}
