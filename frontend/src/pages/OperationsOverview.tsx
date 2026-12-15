import { useState } from "react";
import {
  Activity,
  Server,
  Waypoints,
  ScrollText,
  CircleAlert,
  LoaderCircle,
  Network,
  Package,
  Pencil,
  Play,
  RotateCw,
  Square,
} from "lucide-react";
import { useAppStore } from "@/stores/store";
import { type Profile, type Tunnel } from "@/lib/model";
import { useI18n } from "@/lib/i18n";
import { Badge, Button } from "@/components/ui";
import { useBatchAction } from "@/lib/actions";

function ProcessState({ profile }: { profile: Profile }) {
  const { t } = useI18n();
  if (profile.process === "starting" || profile.process === "stopping") {
    return <Badge><LoaderCircle size={12} className="spin" />{profile.process === "starting" ? t("启动中", "Starting") : t("停止中", "Stopping")}</Badge>;
  }
  if (profile.process === "failed") return <Badge tone="danger"><span className="status-dot" />{t("进程异常", "Process failed")}</Badge>;
  return <Badge tone={profile.process === "running" ? "success" : "neutral"}><span className="status-dot" />{profile.process === "running" ? t("进程运行中", "Process running") : t("进程已停止", "Process stopped")}</Badge>;
}

function ServerState({ profile }: { profile: Profile }) {
  const { t } = useI18n();
  if (profile.connection === "confirmed") return <Badge tone="success"><span className="status-dot" />{t("服务端已确认", "Server confirmed")}</Badge>;
  if (profile.connection === "failed") return <Badge tone="danger"><span className="status-dot" />{t("登录失败", "Login failed")}</Badge>;
  if (profile.process === "running") return <Badge tone="warning"><span className="status-dot" />{t("等待服务端确认", "Awaiting server")}</Badge>;
  return <Badge><span className="status-dot" />{t("尚未连接", "Not connected")}</Badge>;
}

export function OperationsOverview({ onEdit }: { onEdit: (profile: Profile) => void }) {
  const store = useAppStore();
  const { t } = useI18n();
  const { busy, execute } = useBatchAction();
  const [filter, setFilter] = useState<"all" | "running" | "pending" | "failed">("all");
  const metrics = [
    { id: "all", label: t("全部连接", "All connections"), icon: Network, profiles: store.profiles },
    { id: "running", label: t("进程运行中", "Process running"), icon: Activity,
      profiles: store.profiles.filter((profile) => profile.process === "running") },
    { id: "pending", label: t("配置待应用", "Pending changes"), icon: RotateCw,
      profiles: store.profiles.filter((profile) => profile.pending) },
    { id: "failed", label: t("连接异常", "Needs attention"), icon: CircleAlert,
      profiles: store.profiles.filter((profile) => profile.connection === "failed" || profile.process === "failed") },
  ] as const;
  const active = metrics.find((item) => item.id === filter) ?? metrics[0];
  const confirmed = store.profiles.filter((profile) => profile.connection === "confirmed").length;
  const ratio = store.profiles.length ? confirmed / store.profiles.length : 0;
  const recentLogs = [...store.logs].slice(-5).reverse();
  const recentTunnels = store.tunnels.slice(0, 6);
  const profileName = (id: string) => store.profiles.find((profile) => profile.id === id)?.name ?? t("未知连接", "Unknown connection");
  const tunnelEndpoint = (tunnel: Tunnel) => {
    if (tunnel.type === "tcp" || tunnel.type === "udp") return tunnel.remotePort === 0 ? t("自动分配", "Automatic port") : `:${tunnel.remotePort}`;
    return tunnel.domain || tunnel.serverName || t("私有访问", "Private");
  };

  return (
    <div className="operations-overview">
      <section className="overview-summary" aria-label={t("连接运行概况", "Connection runtime summary")}>
        <div className="overview-summary-heading">
          <svg viewBox="0 0 64 64" aria-hidden="true">
            <circle cx="32" cy="32" r="29" strokeWidth="3" pathLength="48" strokeDasharray="0.5 0.5" />
            <circle cx="32" cy="32" r="23" />
            <circle cx="32" cy="32" r="23" pathLength="100" strokeDasharray={`${ratio * 100} 100`} transform="rotate(-90 32 32)" />
            <Server x="22" y="22" size={20} strokeWidth={1.7} />
          </svg>
          <div>
            <h2>{t("服务端确认", "Server confirmed")}</h2>
            <strong className="mono">{confirmed}<small> / {store.profiles.length}</small></strong>
          </div>
        </div>
        <div className="overview-summary-items" role="group" aria-label={t("按状态筛选连接", "Filter connections by status")}>
          {metrics.map(({ id, label, profiles, icon: Icon }) => (
            <button
              className={`overview-summary-item ${id}`}
              key={id}
              aria-pressed={filter === id}
              aria-controls="ops-fleet"
              onClick={() => setFilter(id)}
            >
              <Icon size={17} aria-hidden="true" />
              <span>{label}</span>
              <strong className="mono">{profiles.length}</strong>
            </button>
          ))}
        </div>
      </section>

      <div className="operations-grid">
        <section id="ops-fleet" className="ops-panel ops-fleet" aria-labelledby="ops-fleet-heading">
          <div className="ops-panel-heading">
            <div><Network size={17} aria-hidden="true" /><h2 id="ops-fleet-heading">{t("连接实例", "Connection instances")}</h2></div>
            <div className="ops-panel-tools">
              <span className="filter-result" role="status">{active.label} · {active.profiles.length}</span>
              <Button size="sm" variant="ghost" onClick={() => store.setPage("connections")}>{t("管理连接", "Manage")}</Button>
            </div>
          </div>
          {store.profiles.length === 0 ? (
            <div className="ops-empty">
              <span className="ops-empty-icon"><Network size={19} aria-hidden="true" /></span>
              <div><strong>{t("还没有连接实例", "No connection instances")}</strong><p>{t("添加服务器连接，并为它选择已安装的 frpc 版本。", "Add a server connection and assign an installed frpc version.")}</p></div>
              <Button variant="primary" size="sm" onClick={() => store.setPage("versions")}><Package size={14} aria-hidden="true" />{t("管理版本", "Manage versions")}</Button>
            </div>
          ) : active.profiles.length === 0 ? (
            <div className="ops-empty">
              <p>{t("当前状态下没有连接。", "No connections with this status.")}</p>
              <Button size="sm" onClick={() => setFilter("all")}>{t("查看全部连接", "Show all connections")}</Button>
            </div>
          ) : (
            <div className="ops-connection-list">
              {active.profiles.map((profile) => {
                const tunnelCount = store.tunnels.filter((tunnel) => tunnel.profileId === profile.id).length;
                const busyState = profile.process === "starting" || profile.process === "stopping";
                return (
                  <article className="ops-connection-row" key={profile.id}>
                    <div className="ops-connection-detail">
                      <div className="ops-connection-main">
                        <button className="ops-connection-name" title={profile.name} onClick={() => onEdit(profile)}>{profile.name}</button>
                        <span className="ops-connection-address mono" title={`${profile.serverAddr}:${profile.serverPort}`}>{profile.serverAddr.includes(":") ? `[${profile.serverAddr}]` : profile.serverAddr}:{profile.serverPort}</span>
                        {profile.lastError && <span className="ops-connection-error" title={profile.lastError}>{profile.lastError}</span>}
                      </div>
                      <div className="ops-connection-state">
                        <ProcessState profile={profile} />
                        <ServerState profile={profile} />
                        {profile.pending && <Badge tone="warning">{t("待应用", "Pending")}</Badge>}
                      </div>
                    </div>
                    <div className="ops-connection-meta">
                      <span><small>{t("版本", "Version")}</small><code>v{profile.version || "—"}</code></span>
                      <span><small>{t("隧道", "Tunnels")}</small><strong className="mono">{tunnelCount}</strong></span>
                      <span><small>{t("运行时长", "Uptime")}</small><strong className="mono">{profile.process === "running" ? profile.uptime : "—"}</strong></span>
                    </div>
                    <div className="ops-row-actions">
                      {profile.pending && (
                        <Button size="sm" variant="ghost" disabled={busy || busyState} onClick={() => execute(() => store.applyProfiles([profile.id]))}>
                          <RotateCw size={13} aria-hidden="true" />{profile.process === "running" ? t("重启并应用", "Restart & apply") : t("验证配置", "Verify")}
                        </Button>
                      )}
                      <Button size="sm" variant={profile.process === "running" ? "outline" : "primary"} disabled={busy || busyState} onClick={() => execute(() => profile.process === "running" ? store.stopProfiles([profile.id]) : store.startProfiles([profile.id]))}>
                        {profile.process === "running" ? <Square size={13} aria-hidden="true" /> : <Play size={13} aria-hidden="true" />}
                        {profile.process === "running" ? t("停止", "Stop") : profile.connection === "failed" ? t("重试", "Retry") : t("启动", "Start")}
                      </Button>
                      <Button size="icon-sm" variant="ghost" aria-label={t(`编辑连接 ${profile.name}`, `Edit connection ${profile.name}`)} onClick={() => onEdit(profile)}><Pencil size={14} aria-hidden="true" /></Button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        <div className="ops-side-column">
          <section className="ops-panel ops-events" aria-labelledby="ops-events-heading">
            <div className="ops-panel-heading">
              <div><ScrollText size={17} aria-hidden="true" /><h2 id="ops-events-heading">{t("运行事件", "Runtime events")}</h2></div>
              <Button size="sm" variant="ghost" onClick={() => store.setPage("logs")}>{t("全部日志", "All logs")}</Button>
            </div>
            {recentLogs.length === 0 ? (
              <p className="ops-quiet-empty">{t("暂无运行事件。启动连接后，frpc 回执会显示在这里。", "No runtime events yet. frpc responses appear here after a connection starts.")}</p>
            ) : (
              <div className="ops-event-list">
                {recentLogs.map((entry) => (
                  <div className={`ops-event-row level-${entry.level}`} key={entry.id}>
                    <span className="ops-event-level">{entry.level.toUpperCase()}</span>
                    <span className="ops-event-copy" title={entry.message}><strong>{profileName(entry.profileId)}</strong><span>{entry.message}</span></span>
                    <time className="mono">{entry.time}</time>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="ops-panel ops-tunnel-summary" aria-labelledby="ops-tunnel-heading">
            <div className="ops-panel-heading">
              <div><Waypoints size={17} aria-hidden="true" /><h2 id="ops-tunnel-heading">{t("隧道摘要", "Tunnel summary")}</h2></div>
              <Button size="sm" variant="ghost" onClick={() => store.setPage("tunnels")}>{t("查看全部", "View all")}</Button>
            </div>
            {recentTunnels.length === 0 ? (
              <p className="ops-quiet-empty">{t("还没有隧道映射。", "No tunnel mappings yet.")}</p>
            ) : (
              <div className="ops-tunnel-list">
                {recentTunnels.map((tunnel) => (
                  <button className="ops-tunnel-row" key={tunnel.id} onClick={() => { store.setScope(tunnel.profileId); store.setPage("tunnels"); }}>
                    <span className="ops-tunnel-type mono">{tunnel.type.toUpperCase()}</span>
                    <span className="ops-tunnel-copy"><strong>{tunnel.name}</strong><small>{profileName(tunnel.profileId)} · {tunnelEndpoint(tunnel)}</small></span>
                    <span className="ops-tunnel-state-label">{tunnel.apply === "failed" ? t("应用失败", "Apply failed") : tunnel.apply === "pending" ? t("待应用", "Pending") : tunnel.enabled ? t("已启用", "Enabled") : t("已停用", "Disabled")}</span>
                    <span className={`ops-tunnel-indicator ${tunnel.apply === "failed" ? "failed" : tunnel.apply === "pending" ? "pending" : tunnel.enabled ? "enabled" : "disabled"}`} aria-hidden="true" />
                  </button>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
