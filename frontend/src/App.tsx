import { lazy, Suspense, useEffect, useRef, useState } from "react";
import {
  Activity,
  Server,
  Waypoints,
  LayoutDashboard,
  ArrowDownToLine,
  CircleHelp,
  ListFilter,
  LoaderCircle,
  Moon,
  Network,
  Package,
  Plus,
  Settings2,
  Sun,
} from "lucide-react";
import { Toaster } from "sonner";
import appIcon from "../app-icon.svg";
import { appTitle, productName } from "@/lib/brand";
import { useAppStore } from "@/stores/store";
import { makeProfile, makeTunnel, type Page, type Profile, type Tunnel } from "@/lib/model";
import { useI18n } from "@/lib/i18n";
import { Button, Dialog } from "@/components/ui";
import { desktopHost } from "@/lib/desktop";
import { completeMutation } from "@/lib/actions";
import { OperationsOverview } from "@/pages/OperationsOverview";
import { TunnelRegister } from "@/pages/TunnelRegister";
import { ConnectionTable } from "@/pages/ConnectionTable";
import { BatchResults } from "@/components/BatchResults";

const VersionsView = lazy(() => import("./pages/UtilityViews").then((module) => ({ default: module.VersionsView })));
const LogsView = lazy(() => import("./pages/UtilityViews").then((module) => ({ default: module.LogsView })));
const SettingsView = lazy(() => import("./pages/UtilityViews").then((module) => ({ default: module.SettingsView })));
const ProfileEditor = lazy(() => import("./components/Editors").then((module) => ({ default: module.ProfileEditor })));
const TunnelEditor = lazy(() => import("./components/Editors").then((module) => ({ default: module.TunnelEditor })));
const ConfigExchange = lazy(() => import("./components/ConfigExchange").then((module) => ({ default: module.ConfigExchange })));

const pageNames: Record<Page, [string, string]> = {
  overview: ["运行总览", "Overview"],
  connections: ["连接", "Connections"],
  tunnels: ["隧道", "Tunnels"],
  versions: ["版本库", "Versions"],
  logs: ["事件日志", "Event log"],
  settings: ["应用设置", "Settings"],
};

export default function App() {
  const store = useAppStore();
  const { t, language } = useI18n();
  const pageHeadingRef = useRef<HTMLHeadingElement>(null);
  const previousPageRef = useRef(store.page);
  const [profileEdit, setProfileEdit] = useState<Profile | null>(null);
  const [tunnelEdit, setTunnelEdit] = useState<Tunnel | null>(null);
  const [exchange, setExchange] = useState<Profile | null>(null);
  const [exchangeImport, setExchangeImport] = useState(false);
  const [help, setHelp] = useState(false);
  const [systemDark, setSystemDark] = useState(
    () => window.matchMedia("(prefers-color-scheme: dark)").matches,
  );
  const dark =
    store.settings.theme === "dark" ||
    (store.settings.theme === "system" && systemDark);
  useEffect(() => {
    void useAppStore.getState().bootstrap();
    if (!desktopHost) return;
    const interval = window.setInterval(() => {
      void useAppStore.getState().refresh();
    }, 1000);
    return () => window.clearInterval(interval);
  }, []);
  useEffect(() => {
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const listener = () => setSystemDark(media.matches);
    media.addEventListener("change", listener);
    return () => media.removeEventListener("change", listener);
  }, []);
  useEffect(() => {
    document.documentElement.classList.toggle("light", !dark);
    document.documentElement.dataset.theme = dark ? "dark" : "light";
    document.documentElement.lang = language === "zh" ? "zh-CN" : "en";
    document.title = appTitle(language);
  }, [dark, language]);
  useEffect(() => {
    if (previousPageRef.current === store.page) return;
    previousPageRef.current = store.page;
    pageHeadingRef.current?.focus();
  }, [store.page]);
  const currentScope = store.profiles.find((p) => p.id === store.scope);
  const scopedProfiles = currentScope ? [currentScope] : store.profiles;
  const failed = store.profiles.filter(
    (p) => p.connection === "failed" || p.process === "failed",
  ).length;
  const confirmed = store.profiles.filter(
    (profile) => profile.connection === "confirmed",
  ).length;
  const newProfile = () => {
    setProfileEdit(
      makeProfile({
        name: t("新建连接", "New connection"),
        version: store.versions.find((v) => v.installed)?.version ?? "",
      }),
    );
  };
  const newTunnel = () =>
    setTunnelEdit(
      makeTunnel({
        name: t("新建隧道", "New tunnel"),
        profileId: currentScope?.id ?? store.profiles[0]?.id ?? "",
      }),
    );
  const importConfiguration = () => {
    setExchangeImport(true);
    setExchange(
      makeProfile({
        name: t("导入连接", "Imported connection"),
        version:
          store.versions.find((version) => version.installed)?.version ?? "",
      }),
    );
  };
  if (!store.ready)
    return (
      <div className="app-shell app-shell-loading">
        <main className="workspace">
          <div className="empty-state" aria-live="polite">
            <img src={appIcon} width={40} height={40} draggable={false} alt="" />
            <h1>{appTitle(language)}</h1>
            {store.loadError ? (
              <>
                <p role="alert">{store.loadError}</p>
                <Button onClick={() => void store.retryLoading()}>
                  {t("重新加载", "Retry loading")}
                </Button>
              </>
            ) : (
              <p>
                <LoaderCircle size={16} className="spin" />{" "}
                {t("正在读取本机配置…", "Loading local configuration…")}
              </p>
            )}
          </div>
        </main>
      </div>
    );
  return (
    <div className="app-shell">
      <a href="#main" className="skip-link">
        {t("跳到主要内容", "Skip to main content")}
      </a>
      <header className="app-topbar">
        <div className="topbar-brand">
          <img className="topbar-brand-mark" src={appIcon} draggable={false} alt="" />
          <span className="topbar-brand-copy">
            <strong>{productName}</strong>
            <small>逐科 / whzhuke</small>
          </span>
        </div>
        <nav className="primary-nav" aria-label={t("主导航", "Main navigation")}>
          <button
            className={store.page === "overview" ? "primary-nav-item active" : "primary-nav-item"}
            aria-current={store.page === "overview" ? "page" : undefined}
            onClick={() => store.setPage("overview")}
          ><LayoutDashboard size={15} aria-hidden="true" />{t("总览", "Overview")}</button>
          <button
            className={store.page === "connections" || store.page === "tunnels" ? "primary-nav-item active" : "primary-nav-item"}
            aria-current={store.page === "connections" || store.page === "tunnels" ? "page" : undefined}
            onClick={() => store.setPage("connections")}
          >
            <Waypoints size={15} aria-hidden="true" />{t("资源", "Resources")}
            <span className="primary-nav-count">{store.profiles.length + store.tunnels.length}</span>
          </button>
          <button
            className={store.page === "logs" ? "primary-nav-item active" : "primary-nav-item"}
            aria-current={store.page === "logs" ? "page" : undefined}
            onClick={() => store.setPage("logs")}
          >
            <Activity size={15} aria-hidden="true" />{t("诊断", "Diagnostics")}
            {failed > 0 && <span className="primary-nav-alert">{failed > 9 ? "9+" : failed}</span>}
          </button>
          <button
            className={store.page === "versions" ? "primary-nav-item active" : "primary-nav-item"}
            aria-current={store.page === "versions" ? "page" : undefined}
            onClick={() => store.setPage("versions")}
          ><Package size={15} aria-hidden="true" />{t("版本", "Versions")}</button>
        </nav>
        <div className="topbar-right">
          {store.page !== "overview" && <div
            className={`runtime-summary${confirmed > 0 ? " is-live" : ""}`}
            role="status"
            aria-label={t(
              `${confirmed} 个连接已由服务端确认，共 ${store.profiles.length} 个连接。${failed > 0 ? `${failed} 个连接异常。` : ""}`,
              `${confirmed} of ${store.profiles.length} connections are confirmed by the server.${failed > 0 ? ` ${failed} need attention.` : ""}`,
            )}
          >
            <Server size={14} aria-hidden="true" />
            <span className="runtime-summary-count mono">{confirmed}<small> / {store.profiles.length}</small></span>
            <span className="runtime-summary-label">{t("服务端确认", "Confirmed")}</span>
          </div>}
          <div className="topbar-tools">
            <Button
              variant="ghost"
              size="icon"
              aria-label={t("应用设置", "Application settings")}
              aria-current={store.page === "settings" ? "page" : undefined}
              onClick={() => store.setPage("settings")}
            ><Settings2 size={17} aria-hidden="true" /></Button>
            <Button
              variant="ghost"
              size="icon"
              disabled={store.busy}
              aria-label={dark ? t("切换亮色", "Switch to light theme") : t("切换暗色", "Switch to dark theme")}
              onClick={() => completeMutation(() => store.updateSettings({ theme: dark ? "light" : "dark" }))}
            >{dark ? <Sun size={17} aria-hidden="true" /> : <Moon size={17} aria-hidden="true" />}</Button>
            <Button
              variant="ghost"
              size="sm"
              disabled={store.busy}
              aria-label={t("切换英文", "Switch to Chinese")}
              onClick={() => completeMutation(() => store.updateSettings({ language: language === "zh" ? "en" : "zh" }))}
            >{language === "zh" ? "EN" : "中文"}</Button>
            <Button variant="ghost" size="icon" aria-label={t("使用说明", "User guide")} onClick={() => setHelp(true)}>
              <CircleHelp size={17} aria-hidden="true" />
            </Button>
          </div>
        </div>
      </header>
      <div className="app-content">
        <main id="main" className="workspace">
          {store.loadError && (
            <div className="prototype-note" role="alert">
              <p>{t("状态刷新失败：", "Status refresh failed: ")}{store.loadError}</p>
              <Button size="sm" onClick={() => void store.retryLoading()}>{t("重试", "Retry")}</Button>
            </div>
          )}
          <div className="page-heading">
            <div>
              <h1 ref={pageHeadingRef} tabIndex={-1}>
                {store.page === "overview"
                  ? t("连接总览", "Connection overview")
                  : store.page === "connections" || store.page === "tunnels"
                    ? t("资源中心", "Resources")
                    : t(...pageNames[store.page])}
                {!desktopHost && <span className="demo-label">{t("演示模式", "Demo mode")}</span>}
              </h1>
              <p>
                {store.page === "overview"
                  ? t("选择运行状态，筛选下方的连接实例。", "Select a status to filter the connections below.")
                  : store.page === "connections" || store.page === "tunnels"
                    ? t("管理连接配置、隧道映射和批量操作。", "Manage connection profiles, tunnel mappings and batch actions.")
                    : store.page === "versions"
                      ? t("管理本机 frpc 版本及其连接分配。", "Manage local frpc versions and their connection assignments.")
                      : store.page === "logs"
                        ? t("暂停显示可保留当前快照，恢复后显示新记录。", "Pause to keep a snapshot. Resume to see new entries.")
                        : t("桌面行为、语言与显示偏好。", "Desktop behavior, language and display preferences.")}
              </p>
            </div>
            <div className="heading-actions">
              {(store.page === "overview" || store.page === "connections") && (
                <Button onClick={importConfiguration}>
                  <ArrowDownToLine size={16} aria-hidden="true" />
                  {t("导入配置", "Import config")}
                </Button>
              )}
              {(store.page === "overview" || store.page === "connections") && (
                <Button variant="primary" onClick={newProfile}>
                  <Plus size={16} aria-hidden="true" />
                  {t("添加连接", "Add connection")}
                </Button>
              )}
              {store.page === "tunnels" && (
                <Button variant="primary" onClick={newTunnel} disabled={store.profiles.length === 0}>
                  <Plus size={16} aria-hidden="true" />
                  {t("添加隧道", "Add tunnel")}
                </Button>
              )}
            </div>
          </div>
          {(store.page === "connections" || store.page === "tunnels") && (
            <nav className="resource-tabs" aria-label={t("资源类型", "Resource type")}>
              <button className={store.page === "connections" ? "resource-tab active" : "resource-tab"} aria-current={store.page === "connections" ? "page" : undefined} onClick={() => store.setPage("connections")}>
                <Network size={15} aria-hidden="true" /> {t("连接", "Connections")} <span>{store.profiles.length}</span>
              </button>
              <button className={store.page === "tunnels" ? "resource-tab active" : "resource-tab"} aria-current={store.page === "tunnels" ? "page" : undefined} onClick={() => store.setPage("tunnels")}>
                <ListFilter size={15} aria-hidden="true" /> {t("隧道", "Tunnels")} <span>{store.tunnels.length}</span>
              </button>
            </nav>
          )}
          {store.page === "overview" && <OperationsOverview onEdit={setProfileEdit} />}
          {store.page === "tunnels" && <TunnelRegister key={store.page} onEdit={setTunnelEdit} onAdd={newTunnel} />}
          {store.page === "connections" && (
            <ConnectionTable
              profiles={scopedProfiles}
              onEdit={setProfileEdit}
              onExchange={(profile) => {
                setExchangeImport(false);
                setExchange(profile);
              }}
            />
          )}
          <Suspense fallback={<p role="status">{t("正在加载…", "Loading…")}</p>}>
            {store.page === "versions" && <VersionsView />}
            {store.page === "logs" && <LogsView />}
            {store.page === "settings" && <SettingsView />}
          </Suspense>
          <BatchResults />
          <footer className="workspace-footer">
            <span>{t(
              desktopHost
                ? "运行状态来自本机 frpc；保存的修改需要应用后才会生效。"
                : "浏览器为演示模式；真实连接和持久配置请使用桌面应用。",
              desktopHost
                ? "Runtime state comes from local frpc. Saved changes take effect after apply."
                : "The browser is in demo mode. Use the desktop app for live connections and persistent configuration.",
            )}</span>
            <span className="mono">{desktopHost ? "LOCAL / TAURI" : "DEMO / BROWSER"}</span>
          </footer>
        </main>
      </div>
      <Suspense fallback={null}>
        {profileEdit && <ProfileEditor
          profile={profileEdit}
          onClose={() => setProfileEdit(null)}
        />}
        {tunnelEdit && <TunnelEditor tunnel={tunnelEdit} onClose={() => setTunnelEdit(null)} />}
        {exchange && <ConfigExchange
          profile={exchange}
          initialMode={exchangeImport ? "import" : "export"}
          onClose={() => setExchange(null)}
        />}
      </Suspense>
      <Dialog
        open={help}
        onOpenChange={setHelp}
        title={t("使用说明", "User guide")}
        description={t(
          "可直接检查的主要流程",
          "Key workflows available to review",
        )}
      >
        <div className="help-content">
          <ol>
            <li>
              {t(
                "在总览查看服务器连接。进入资源中的隧道页，按连接筛选后可批量启用或停用隧道。",
                "Review connections in Overview. In Resources, open Tunnels and filter by connection to enable or disable tunnels in bulk.",
              )}
            </li>
            <li>
              {t(
                "修改后显示待应用。选择连接并重启应用配置，检查逐项执行结果。",
                "Edits are marked pending. Restart selected connections to apply configuration, then inspect per-connection outcomes.",
              )}
            </li>
            <li>
              {t(
                "启动进程后，等待服务器登录确认；失败时查看日志并重试原操作。",
                "After starting the process, wait for server login confirmation. Inspect logs on failure and retry the original action.",
              )}
            </li>
            <li>
              {t(
                "连接页编辑和交换配置；版本库查看逐版本配置清单。编辑器只显示该版本支持的参数，引用中的版本不可删除。",
                "Edit and exchange configuration in Connections. Review release inventories in Versions; editors show supported options and assigned versions cannot be deleted.",
              )}
            </li>
          </ol>
          <p className="notice">
            {t(
              desktopHost
                ? "配置与设置保存到本机应用数据目录。退出应用将停止由应用管理的 frpc 进程。"
                : "浏览器演示配置与凭据仅在内存；刷新后恢复演示数据。界面偏好保存在浏览器。",
              desktopHost
                ? "Configuration and settings are saved in the local application data directory. Quitting stops frpc processes managed by the app."
                : "Browser demo configuration and credentials remain in memory. Reloading restores demo data; interface preferences persist in the browser.",
            )}
          </p>
        </div>
      </Dialog>
      <Toaster
        theme={dark ? "dark" : "light"}
        position="bottom-right"
        richColors
        closeButton
      />
    </div>
  );
}
