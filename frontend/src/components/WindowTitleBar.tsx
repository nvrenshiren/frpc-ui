import { useEffect, useState } from "react";
import { Copy, Minus, Square, X } from "lucide-react";
import { getCurrentWindow } from "@tauri-apps/api/window";
import { toast } from "sonner";
import { appTitle } from "../lib/brand";
import { useI18n } from "../lib/i18n";
import { useAppStore } from "../stores/store";

export function WindowTitleBar() {
  const { t, language } = useI18n();
  const [host] = useState(() => getCurrentWindow());
  const [maximized, setMaximized] = useState(false);
  const tray = useAppStore((state) => state.settings.closeToTray);

  useEffect(() => {
    let active = true;
    const refresh = async () => {
      const state = await host.isMaximized();
      if (active) setMaximized(state);
    };
    const sync = () => void refresh().catch(console.error);
    sync();
    const subscription = host.onResized(sync).catch(console.error);
    return () => {
      active = false;
      void subscription.then((off) => off?.());
    };
  }, [host]);

  const run = (action: Promise<void>) => {
    void action.catch(() => toast.error(t("窗口操作失败", "Window action failed")));
  };
  const toggle = maximized ? t("还原", "Restore") : t("最大化", "Maximize");
  const close = tray ? t("关闭到托盘", "Close to tray") : t("关闭", "Close");
  return (
    <div className="window-titlebar">
      <div data-tauri-drag-region>{appTitle(language)}</div>
      <button aria-label={t("最小化", "Minimize")} onClick={() => run(host.minimize())}>
        <Minus size={15} />
      </button>
      <button aria-label={toggle} title={toggle} onClick={() => run(host.toggleMaximize())}>
        {maximized ? <Copy size={13} /> : <Square size={13} />}
      </button>
      <button aria-label={close} title={close} onClick={() => run(host.close())}>
        <X size={16} />
      </button>
    </div>
  );
}
