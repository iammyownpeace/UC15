import { ClosingTiles } from "@/components/ui/closing-tiles-sphere";

const settings = {
  title: "Let’s build yours",
  ctaLabel: "Book a call",
  ctaSub: "One call, a clear next step",
  speed: 1.3,
  boost: 2.5,
  rows: 10,
  fov: 47,
  fill: 0.9,
  background: "#050505",
};

export default function Demo(props: Partial<typeof settings>) {
  const s = { ...settings, ...props };
  return (
    <div className="h-screen w-full">
      <ClosingTiles
        title={s.title}
        ctaLabel={s.ctaLabel}
        ctaSub={s.ctaSub}
        speed={s.speed}
        boost={s.boost}
        rows={s.rows}
        fov={s.fov}
        fill={s.fill}
        background={s.background}
        height="100%"
      />
    </div>
  );
}
