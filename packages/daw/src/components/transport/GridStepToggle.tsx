import type { ComponentPropsWithRef, PropsWithChildren } from "react";
import { ToggleGroup } from "radix-ui";
import { useShallow } from "zustand/shallow";
import { useUIStore } from "@/stores/use-ui-store";
import { ButtonBase } from "@/ui/Button/ButtonBase";
import { cx, GRID_DIVISIONS } from "@/util";

interface GridStepButtonProps extends PropsWithChildren<ComponentPropsWithRef<"button">> {
  // "data-step": number;
  isSelected: boolean;
}

function GridStepButton({ children, className, isSelected, ...props }: GridStepButtonProps) {
  const bg = isSelected ? "bg-yellow-500 hover:bg-yellow-500" : "";
  const text = isSelected ? "text-yellow-950 hover:text-yellow-950" : "";
  return (
    <ButtonBase {...props} className={cx("size-8", bg, text, className)}>
      {children}
    </ButtonBase>
  );
}

export function GridStepToggle() {
  const { gridDivision, setGridDivision } = useUIStore(
    useShallow((s) => ({
      gridDivision: s.gridDivision,
      setGridDivision: s.setGridDivision,
    }))
  );
  return (
    <ToggleGroup.Root type="single" value={`${gridDivision}`}>
      {GRID_DIVISIONS.map((division, dIdx) => {
        const borderRadius =
          dIdx < 1
            ? "rounded-l-md"
            : dIdx === GRID_DIVISIONS.length - 1
              ? "rounded-r-md"
              : "rounded-none";
        const fontVariantNumeric = Number.isInteger(division.value)
          ? "tabular-nums"
          : "diagonal-fractions";
        return (
          <ToggleGroup.Item
            key={division.label}
            value={`${division.value}`}
            onClick={() => setGridDivision(division.value)}
            asChild
          >
            <GridStepButton
              className={cx(borderRadius, fontVariantNumeric)}
              isSelected={gridDivision === division.value}
            >
              {division.label}
            </GridStepButton>
          </ToggleGroup.Item>
        );
      })}
    </ToggleGroup.Root>
  );
}
