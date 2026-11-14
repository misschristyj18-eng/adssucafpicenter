import { useCanGoBack, useNavigate, useRouter } from "@tanstack/react-router";
import { useHome } from "@/lib/auth";
import { cn } from "@/lib/utils";
import Icon from "./Icon";

// "Go Back": returns to the previous page, or to the user's dashboard (home) if there is no history
export default function BackButton({ className = "" }: { className?: string }) {
  const router = useRouter();
  const canGoBack = useCanGoBack();
  const nav = useNavigate();
  const home = useHome();
  const go = () => (canGoBack ? router.history.back() : nav({ to: home as "/" }));
  return (
    <button type="button" onClick={go} className={cn("inline-flex w-max items-center gap-2 rounded-lg px-3 py-1.5 text-sm font-medium text-forest transition-all duration-200 hover:bg-forest/10 active:scale-95", className)}>
      <Icon name="back" size={16} />Go Back
    </button>
  );
}
