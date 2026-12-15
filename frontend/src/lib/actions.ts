import { useState } from "react";
import { toast } from "sonner";
import { useAppStore } from "@/stores/store";
import { type BatchResult } from "@/lib/model";
import { useI18n } from "@/lib/i18n";
import { errorMessage } from "@/lib/desktop";

export async function completeMutation(
  action: () => Promise<unknown>,
  onSuccess?: () => void,
  message?: string,
) {
  try {
    await action();
    onSuccess?.();
    if (message) toast.success(message);
  } catch (error) {
    toast.error(errorMessage(error));
  }
}

export function useBatchAction() {
  const [localBusy, setBusy] = useState(false);
  const storeBusy = useAppStore((state) => state.busy);
  const busy = localBusy || storeBusy;
  const { t } = useI18n();
  async function execute(action: () => Promise<BatchResult[]>) {
    if (busy) return;
    setBusy(true);
    try {
      const results = await action();
      const failed = results.filter((result) => !result.success).length;
      if (failed)
        toast.warning(
          t(
            `${results.length} 个连接处理完成，${failed} 个需要重试。`,
            `${results.length} connections processed; ${failed} need attention.`,
          ),
        );
      else
        toast.success(
          t(
            `${results.length} 个连接处理完成。`,
            `${results.length} connections processed.`,
          ),
        );
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setBusy(false);
    }
  }
  return { busy, execute };
}
