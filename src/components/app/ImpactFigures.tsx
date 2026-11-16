import { useQuery } from "@tanstack/react-query";
import { getSite } from "@/lib/api";
import { impactFigures } from "@/lib/rules";
import Icon from "./Icon";

export { IMPACT_SUBTEXT } from "@/lib/cafpi";

// CAFPI's mission figures (staff keep them up to date in Site Content)
export default function ImpactFigures() {
  const { data } = useQuery({ queryKey: ["site"], queryFn: getSite });
  const figs = impactFigures(data?.settings);
  return (
    <div className="grid grid-cols-2 gap-3 text-foreground md:grid-cols-4 md:gap-4">
      {figs.map((f) => (
        <div key={f.key} className="card flex flex-col gap-2 p-4! md:p-5!">
          <Icon name={f.icon} circle size={36} />
          <p className="text-2xl font-bold leading-none text-forest md:text-3xl">{f.value}</p>
          <p className="text-sm font-medium leading-tight text-foreground">{f.label}</p>
          {f.hint && <p className="text-xs text-muted-foreground">{f.hint}</p>}
        </div>
      ))}
    </div>
  );
}
