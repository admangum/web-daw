import type { MouseEvent } from "react";
import type { SoundData } from "@/stores/types";

interface Pos {
  x: number;
  y: number;
}

interface Size {
  width: number;
}

interface Props {
  sound: SoundData;
  onClick: (e: MouseEvent<HTMLDivElement>, sound: SoundData) => void;
  pos: Pos;
  size: Size;
}
export function Sound({ sound, onClick, pos, size, ...props }: Props) {
  return (
    <div
      {...props}
      onClick={(e) => onClick(e, sound)}
      className="absolute box-border h-full cursor-pointer overflow-hidden px-[1px]"
      style={{
        translate: `${pos.x}px var(--tw-translate-y)`,
        width: size.width,
      }}
    >
      <div className="h-full w-full bg-slate-400 transition-colors duration-300 hover:bg-slate-300 active:bg-slate-300" />
    </div>
  );
}
