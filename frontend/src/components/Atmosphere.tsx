/**
 * Full-viewport environment behind everything: a sky for each world (crossfaded on theme change),
 * a sun (light) or moon glow (dark), drifting light pools, soft haze bands and a horizon glow.
 * Pure CSS, theme-aware, still under reduced motion. No dot patterns, no particles.
 */
export default function Atmosphere() {
  return (
    <div aria-hidden className="atmo pointer-events-none fixed inset-0 z-0 overflow-hidden">
      <div className="atmo-sky atmo-sky-light absolute inset-0" />
      <div className="atmo-sky atmo-sky-dark absolute inset-0" />
      <div className="atmo-sun absolute" />
      <div className="orb orb-1" style={{ width: "48vw", height: "48vw", left: "-14vw", top: "-16vw", background: "var(--orb-a)" }} />
      <div className="orb orb-2" style={{ width: "42vw", height: "42vw", right: "-12vw", top: "10vh", background: "var(--orb-b)" }} />
      <div className="orb orb-3" style={{ width: "36vw", height: "36vw", left: "26vw", bottom: "-20vw", background: "var(--orb-c)" }} />
      <div className="atmo-haze atmo-haze-1 absolute" />
      <div className="atmo-haze atmo-haze-2 absolute" />
      <div className="atmo-horizon absolute inset-x-0 bottom-0" />
    </div>
  );
}
