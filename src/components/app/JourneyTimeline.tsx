import type { JourneyStep } from "@/lib/types";

// Resource-to-Product Journey (vertical timeline)
export default function JourneyTimeline({ steps = [] }: { steps?: JourneyStep[] }) {
  if (!steps.length) return <p className="text-xs text-muted-foreground">No journey steps added for this product yet.</p>;
  const sorted = [...steps].sort((a, b) => a.stepNumber - b.stepNumber);
  return (
    <ol className="relative ml-3 border-l-2 border-forest/30">
      {sorted.map((s) => (
        <li key={s.id} className="mb-4 ml-5">
          <span className="absolute -left-[13px] flex h-6 w-6 items-center justify-center rounded-full bg-gold text-xs font-semibold text-forest-dark">{s.stepNumber}</span>
          <h4 className="text-sm font-semibold text-forest">{s.title}</h4>
          <p className="text-xs text-muted-foreground">{s.description}</p>
        </li>
      ))}
    </ol>
  );
}
