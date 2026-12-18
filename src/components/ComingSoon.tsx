import { Lock } from "lucide-react";
import { useTranslation } from "react-i18next";

/**
 * Muted placeholder for features whose API returns 501 NOT_IMPLEMENTED.
 * The feature stays visible, with a lock icon and a translated "Coming soon" label.
 */
export function ComingSoon({
  title,
  description,
  className = "",
  compact = false,
}: {
  title?: string;
  description?: string;
  className?: string;
  compact?: boolean;
}) {
  const { t } = useTranslation();
  return (
    <div
      role="status"
      className={`flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-muted/40 text-center text-muted-foreground ${
        compact ? "gap-1.5 p-4" : "gap-2 p-8"
      } ${className}`}
    >
      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-muted text-muted-foreground/80">
        <Lock className="h-4 w-4" aria-hidden="true" />
      </span>
      <p className="text-sm font-semibold text-muted-foreground">
        {title ?? t("common.comingSoon", { defaultValue: "Bientôt disponible" })}
      </p>
      <p className="max-w-sm text-xs text-muted-foreground/80">
        {description ?? t("common.comingSoonDescription", { defaultValue: "Cette fonctionnalité sera disponible prochainement." })}
      </p>
    </div>
  );
}
