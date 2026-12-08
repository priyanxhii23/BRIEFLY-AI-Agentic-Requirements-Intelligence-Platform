/* eslint-disable @next/next/no-img-element */
/**
 * The supplied BRIEFLY AI artwork, unaltered apart from background removal.
 * Both versions are in the DOM; CSS shows the one that belongs to the current world,
 * so there is no flash or hydration mismatch when the theme changes.
 */
export default function Logo({ height = 34, className = "" }: { height?: number; className?: string }) {
  return (
    <span className={`inline-flex items-center ${className}`} style={{ height }}>
      <img src="/brand/briefly-light.png" alt="BRIEFLY AI" className="logo-light h-full w-auto select-none" draggable={false} />
      <img src="/brand/briefly-dark.png" alt="BRIEFLY AI" className="logo-dark h-full w-auto select-none" draggable={false} />
    </span>
  );
}
