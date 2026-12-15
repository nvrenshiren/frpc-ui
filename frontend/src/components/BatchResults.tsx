import { useState } from "react";
import { CheckCircle2, ChevronRight, FileSliders, RotateCw, X } from "lucide-react";
import { useAppStore } from "@/stores/store";
import { useI18n } from "@/lib/i18n";
import { Button } from "@/components/ui";
import { useBatchAction } from "@/lib/actions";

export function BatchResults() {
  const store = useAppStore();
  const { t } = useI18n();
  const { busy, execute } = useBatchAction();
  const [expanded, setExpanded] = useState(true);
  const failed = store.batchResults.filter((r) => !r.success);
  if (store.batchResults.length === 0) return null;
  return (
    <section
      className="batch-results"
      aria-label={t("批量执行结果", "Batch execution results")}
      aria-live="polite"
    >
      <div className="batch-heading">
        <button
          className="batch-title"
          aria-expanded={expanded}
          onClick={() => setExpanded(!expanded)}
        >
          {failed.length ? (
            <FileSliders size={16} />
          ) : (
            <CheckCircle2 size={16} />
          )}{" "}
          {t("执行结果", "Execution results")}
          <span className="muted">
            {store.batchResults.length - failed.length} {t("成功", "succeeded")}{" "}
            / {failed.length} {t("需处理", "need attention")}
          </span>
          <ChevronRight size={15} className={expanded ? "rotated" : ""} />
        </button>
        <Button
          variant="ghost"
          size="icon"
          aria-label={t("清除执行结果", "Dismiss results")}
          onClick={store.clearBatchResults}
        >
          <X size={15} />
        </Button>
      </div>
      {expanded && (
        <div className="batch-list">
          {store.batchResults.map((r) => (
            <div className="batch-row" key={r.profileId}>
              <span className={`dot ${r.success ? "success" : "danger"}`} />
              <strong>
                {store.profiles.find((p) => p.id === r.profileId)?.name ??
                  r.profileId}
              </strong>
              <span>{r.message}</span>
              {!r.success && (
                <Button
                  size="sm"
                  disabled={busy}
                  onClick={() =>
                    execute(() =>
                      r.action === "stop"
                        ? store.stopProfiles([r.profileId])
                        : r.action === "apply"
                          ? store.applyProfiles([r.profileId])
                          : store.startProfiles([r.profileId]),
                    )
                  }
                >
                  <RotateCw size={13} />
                  {t("重试", "Retry")}
                </Button>
              )}
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
