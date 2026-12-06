/** Slowly drifting gradient orbs behind everything (pure CSS, theme-aware). */
export default function Ambient() {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
      <div className="orb orb-1" style={{ width: "46vw", height: "46vw", left: "-12vw", top: "-14vw", background: "var(--orb-a)" }} />
      <div className="orb orb-2" style={{ width: "40vw", height: "40vw", right: "-10vw", top: "8vh", background: "var(--orb-b)" }} />
      <div className="orb orb-3" style={{ width: "34vw", height: "34vw", left: "28vw", bottom: "-18vw", background: "var(--orb-c)" }} />
    </div>
  );
}
