import { Loader2, Inbox, AlertTriangle, WifiOff } from "lucide-react";
import { Button } from "@/components/Button";
import { useTranslation } from "@/i18n";

export function LoadingSkeleton({ label }: { label?: string }) {
  const t = useTranslation();
  return (
    <div className="flex flex-col items-center justify-center gap-2 py-12 text-gray-500">
      <Loader2 className="h-6 w-6 animate-spin" />
      <p className="text-sm">{label ?? t.common.loading}</p>
    </div>
  );
}

export function EmptyState({ title, description }: { title?: string; description?: string }) {
  const t = useTranslation();
  return (
    <div className="flex flex-col items-center justify-center gap-2 py-12 text-center text-gray-500">
      <Inbox className="h-8 w-8 text-gray-300" />
      <p className="font-medium">{title ?? t.common.noData}</p>
      {description && <p className="max-w-xs text-sm">{description}</p>}
    </div>
  );
}

export function ErrorState({ message, onRetry }: { message?: string; onRetry?: () => void }) {
  const t = useTranslation();
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-12 text-center">
      <AlertTriangle className="h-8 w-8 text-emergency-500" />
      <p className="font-medium text-gray-800">{message ?? t.common.somethingWrong}</p>
      {onRetry && (
        <Button variant="outline" size="sm" onClick={onRetry}>
          {t.common.retry}
        </Button>
      )}
    </div>
  );
}

export function OfflineState() {
  const t = useTranslation();
  return (
    <div className="flex flex-col items-center justify-center gap-2 py-12 text-center text-gray-500">
      <WifiOff className="h-8 w-8 text-gray-300" />
      <p className="font-medium">{t.common.offline}</p>
      <p className="max-w-xs text-sm">Changes made now will be saved on this device and synced automatically once you're back online.</p>
    </div>
  );
}
