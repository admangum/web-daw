interface Props {
  x: number;
  y: number;
  width: number;
  height: number;
}
export function SoundRect({ x, y, width, height, ...props }: Props) {
  return (
    <rect
      {...props}
      x={x + 1}
      y={y}
      rx="1"
      ry="1"
      width={width - 1}
      height={height}
      fill="var(--color-slate-400)"
      className="pointer-events-none"
    />
  );
}
