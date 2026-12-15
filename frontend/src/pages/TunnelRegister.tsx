import { useState } from "react";
import {
  ListFilter,
  Pencil,
  Play,
  RotateCw,
  Search,
  Square,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { useAppStore } from "@/stores/store";
import { type Tunnel } from "@/lib/model";
import { useI18n } from "@/lib/i18n";
import {
  Badge,
  Button,
  Checkbox,
  Dialog,
  Input,
  Select,
} from "@/components/ui";
import { completeMutation, useBatchAction } from "@/lib/actions";

export function TunnelRegister({
  onEdit,
  onAdd,
}: {
  onEdit: (tunnel: Tunnel) => void;
  onAdd: () => void;
}) {
  const store = useAppStore();
  const { t } = useI18n();
  const { busy, execute } = useBatchAction();
  const [search, setSearch] = useState("");
  const [type, setType] = useState("all");
  const [state, setState] = useState("all");
  const [selected, setSelected] = useState<string[]>([]);
  const [remove, setRemove] = useState(false);
  const tunnels = store.tunnels.filter((tunnel) => {
    const profile = store.profiles.find((p) => p.id === tunnel.profileId);
    return (
      (store.scope === "all" || tunnel.profileId === store.scope) &&
      (type === "all" || type === tunnel.type) &&
      (state === "all" ||
        (state === "pending" && tunnel.apply !== "applied") ||
        (state === "enabled" && tunnel.enabled) ||
        (state === "disabled" && !tunnel.enabled)) &&
      `${tunnel.name} ${profile?.name} ${tunnel.localIP} ${tunnel.localPort} ${tunnel.remotePort} ${tunnel.domain} ${String(tunnel.advanced?.subdomain ?? "")} ${Array.isArray(tunnel.advanced?.customDomains) ? tunnel.advanced.customDomains.join(" ") : ""}`
        .toLowerCase()
        .includes(search.toLowerCase())
    );
  });
  const visibleIds = tunnels.map((v) => v.id);
  const chosen = selected.filter((id) => visibleIds.includes(id));
  const chosenTunnels = tunnels.filter((v) => chosen.includes(v.id));
  const profileIds = [...new Set(chosenTunnels.map((v) => v.profileId))];
  const pendingProfiles = store.profiles.filter(
    (p) => p.pending && (store.scope === "all" || p.id === store.scope),
  );
  const toggle = (id: string, checked: boolean) =>
    setSelected((ids) =>
      checked ? [...new Set([...ids, id])] : ids.filter((v) => v !== id),
    );
  function changeFilter(action: () => void) {
    setSelected([]);
    action();
  }
  return (
    <section
      className="register-panel"
      aria-label={t("隧道列表", "Tunnel list")}
    >
      <div className="view-toolbar">
        <div className="search-field">
          <Search size={16} />
          <Input
            aria-label={t("搜索隧道", "Search tunnels")}
            placeholder={t(
              "搜索名称、地址或端口…",
              "Search names, addresses or ports…",
            )}
            value={search}
            onChange={(e) => changeFilter(() => setSearch(e.target.value))}
          />
        </div>
        <Select
          aria-label={t("筛选连接", "Filter connection")}
          value={store.scope}
          onValueChange={(value) => changeFilter(() => store.setScope(value))}
          options={[
            { value: "all", label: t("所有连接", "All connections") },
            ...store.profiles.map((profile) => ({
              value: profile.id,
              label: profile.name,
            })),
          ]}
        />
        <Select
          aria-label={t("筛选协议", "Filter protocol")}
          value={type}
          onValueChange={(value) => changeFilter(() => setType(value))}
          options={[
            { value: "all", label: t("所有协议", "All protocols") },
            ...["tcp", "udp", "http", "https", "stcp", "sudp", "xtcp", "tcpmux"].map(
              (value) => ({ value, label: value.toUpperCase() }),
            ),
          ]}
        />
        <Select
          aria-label={t("筛选配置状态", "Filter configuration state")}
          value={state}
          onValueChange={(value) => changeFilter(() => setState(value))}
          options={[
            { value: "all", label: t("所有状态", "All states") },
            { value: "pending", label: t("待应用 / 失败", "Pending / failed") },
            { value: "enabled", label: t("已启用", "Enabled") },
            { value: "disabled", label: t("已停用", "Disabled") },
          ]}
        />
        <Button
          size="sm"
          disabled={busy || pendingProfiles.length === 0}
          onClick={() =>
            execute(() => store.applyProfiles(pendingProfiles.map((p) => p.id)))
          }
        >
          <RotateCw size={14} className={busy ? "spin" : ""} />
          {t("重启并应用", "Restart & apply")}
          {pendingProfiles.length > 0 && (
            <span className="button-count">{pendingProfiles.length}</span>
          )}
        </Button>
      </div>
      {chosen.length > 0 && (
        <div className="selection-bar" role="status">
          <strong>
            {t(
              `已选 ${chosen.length} 条隧道 · ${profileIds.length} 个连接`,
              `${chosen.length} tunnels selected · ${profileIds.length} connections`,
            )}
          </strong>
          <div className="selection-actions">
            <Button
              size="sm"
              disabled={store.busy}
              onClick={() =>
                void completeMutation(() => store.toggleTunnels(chosen, true))
              }
            >
              <Play size={13} />
              {t("启用", "Enable")}
            </Button>
            <Button
              size="sm"
              disabled={store.busy}
              onClick={() =>
                void completeMutation(() => store.toggleTunnels(chosen, false))
              }
            >
              <Square size={13} />
              {t("停用", "Disable")}
            </Button>
            <Button
              size="sm"
              disabled={busy}
              onClick={() => execute(() => store.applyProfiles(profileIds))}
            >
              <RotateCw size={13} />
              {t("重启并应用", "Restart & apply")}
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setRemove(true)}>
              <Trash2 size={13} />
              {t("删除", "Delete")}
            </Button>
            <Button
              size="icon-sm"
              variant="ghost"
              aria-label={t("取消选择", "Clear selection")}
              onClick={() => setSelected([])}
            >
              <X size={14} />
            </Button>
          </div>
        </div>
      )}
      <div className="table-wrap">
        <table className="data-table tunnel-table">
          <thead>
            <tr>
              <th className="check-cell">
                <Checkbox
                  checked={
                    chosen.length === 0
                      ? false
                      : chosen.length === tunnels.length
                        ? true
                        : "indeterminate"
                  }
                  onCheckedChange={(checked) =>
                    setSelected(checked ? visibleIds : [])
                  }
                  disabled={tunnels.length === 0}
                  aria-label={t(
                    "选择当前筛选的全部隧道",
                    "Select all filtered tunnels",
                  )}
                />
              </th>
              <th className="index-cell">#</th>
              <th>{t("隧道名称", "Tunnel name")}</th>
              <th>{t("所属连接", "Connection")}</th>
              <th>{t("协议", "Protocol")}</th>
              <th>{t("本机目标 / 入口", "Local target / bind")}</th>
              <th>{t("远端端口 / 域名", "Remote port / domain")}</th>
              <th>{t("启用", "Enabled")}</th>
              <th>{t("配置状态", "Config state")}</th>
              <th className="align-right">{t("操作", "Actions")}</th>
            </tr>
          </thead>
          <tbody>
            {tunnels.map((tunnel, index) => {
              const profile = store.profiles.find(
                (p) => p.id === tunnel.profileId,
              );
              return (
                <tr
                  key={tunnel.id}
                  className={chosen.includes(tunnel.id) ? "row-selected" : ""}
                >
                  <td className="check-cell">
                    <Checkbox
                      checked={chosen.includes(tunnel.id)}
                      onCheckedChange={(checked) => toggle(tunnel.id, checked)}
                      aria-label={t(
                        `选择隧道 ${tunnel.name}`,
                        `Select tunnel ${tunnel.name}`,
                      )}
                    />
                  </td>
                  <td className="index-cell mono">
                    {String(index + 1).padStart(2, "0")}
                  </td>
                  <td>
                    <button
                      className="table-name"
                      onClick={() => onEdit(tunnel)}
                    >
                      {tunnel.name}
                    </button>
                    {tunnel.role === "visitor" && (
                      <span className="role-label">{t("访客", "Visitor")}</span>
                    )}
                  </td>
                  <td>
                    <button
                      className="connection-link"
                      onClick={() =>
                        changeFilter(() => store.setScope(tunnel.profileId))
                      }
                    >
                      <i
                        className={`dot ${profile?.connection === "confirmed" ? "success" : profile?.connection === "failed" ? "danger" : "neutral"}`}
                      />
                      {profile?.name ?? "—"}
                    </button>
                  </td>
                  <td>
                    <span className="protocol-tag mono">
                      {tunnel.type.toUpperCase()}
                    </span>
                  </td>
                  <td className="mono endpoint">
                    {tunnel.role === "visitor" && tunnel.advanced?.bindPort === -1
                      ? t("不监听", "No listener")
                      : tunnel.advanced?.plugin && typeof tunnel.advanced.plugin === "object"
                        ? String((tunnel.advanced.plugin as Record<string, unknown>).type ?? "plugin")
                        : <>{tunnel.localIP.includes(":") ? `[${tunnel.localIP}]` : tunnel.localIP}:{tunnel.localPort}{tunnel.localPortEnd > 0 ? `–${tunnel.localPortEnd}` : ""}</>}
                  </td>
                  <td className="mono endpoint">
                    {tunnel.type === "tcp" || tunnel.type === "udp" ? (
                      <>
                        {tunnel.remotePort === 0 ? t("自动分配", "Automatic") : tunnel.remotePort}
                        {tunnel.remotePortEnd > 0
                          ? `–${tunnel.remotePortEnd}`
                          : ""}
                      </>
                    ) : (
                      (Array.isArray(tunnel.advanced?.customDomains) && tunnel.advanced.customDomains.length > 0
                        ? tunnel.advanced.customDomains.join(", ")
                        : tunnel.domain || (typeof tunnel.advanced?.subdomain === "string" ? `${tunnel.advanced.subdomain} · ${t("子域名", "subdomain")}` : "")) ||
                      tunnel.serverName || (
                        <span className="muted">
                          {t("私有访问", "Private")}
                        </span>
                      )
                    )}
                  </td>
                  <td>
                    <Checkbox
                      checked={tunnel.enabled}
                      disabled={store.busy}
                      onCheckedChange={(checked) =>
                        void completeMutation(() =>
                          store.toggleTunnels([tunnel.id], checked),
                        )
                      }
                      aria-label={t(
                        `启用隧道 ${tunnel.name}`,
                        `Enable tunnel ${tunnel.name}`,
                      )}
                    />
                  </td>
                  <td>
                    <Badge
                      tone={
                        tunnel.apply === "failed"
                          ? "danger"
                          : tunnel.apply === "pending"
                            ? "warning"
                            : "neutral"
                      }
                    >
                      {tunnel.apply === "failed"
                        ? t("应用失败", "Apply failed")
                        : tunnel.apply === "pending"
                          ? t("待应用", "Pending")
                          : t("已应用", "Applied")}
                    </Badge>
                  </td>
                  <td className="align-right">
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      aria-label={t(
                        `编辑隧道 ${tunnel.name}`,
                        `Edit tunnel ${tunnel.name}`,
                      )}
                      onClick={() => onEdit(tunnel)}
                    >
                      <Pencil size={14} />
                    </Button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {tunnels.length === 0 && (
        <div className="empty-state">
          <ListFilter size={28} />
          <h3>
            {store.tunnels.length === 0
              ? t("尚未添加隧道", "No tunnels yet")
              : t("没有匹配的隧道", "No matching tunnels")}
          </h3>
          <p>
            {store.tunnels.length === 0
              ? t(
                  "先添加一条映射，连接配置即可统一管理。",
                  "Add a mapping to begin managing connection configurations.",
                )
              : t(
                  "调整连接、协议或状态筛选，或者换一个关键词。",
                  "Adjust the filters or try another search term.",
                )}
          </p>
          <Button
            onClick={
              store.tunnels.length === 0
                ? onAdd
                : () => {
                    setSearch("");
                    setState("all");
                    setType("all");
                    store.setScope("all");
                  }
            }
          >
            {store.tunnels.length === 0
              ? t("新建隧道", "New tunnel")
              : t("清除筛选", "Clear filters")}
          </Button>
        </div>
      )}
      <div className="table-footer">
        <span>
          {t(
            `显示 ${tunnels.length} / ${store.tunnels.length} 条`,
            `${tunnels.length} of ${store.tunnels.length} tunnels`,
          )}
          {store.scope !== "all" && (
            <>
              {" "}
              ·{" "}
              <button
                className="text-link"
                onClick={() => changeFilter(() => store.setScope("all"))}
              >
                {t("返回所有连接", "Show all connections")}
              </button>
            </>
          )}
        </span>
        <span>
          {t(
            "开关表示配置意图，应用后生效",
            "Switches set desired state; apply to take effect",
          )}
        </span>
      </div>
      <Dialog
        open={remove}
        onOpenChange={setRemove}
        title={t(
          `删除 ${chosen.length} 条隧道？`,
          `Delete ${chosen.length} tunnels?`,
        )}
        description={t(
          "操作对象限当前已选择的筛选结果。",
          "Only the selected filtered results are affected.",
        )}
      >
        <div className="confirm-content">
          <p>{chosenTunnels.map((v) => v.name).join("、")}</p>
          <p className="notice">
            {t(
              "删除后，所属连接会标记待应用；重启应用配置后移除运行中的隧道。",
              "Their connections will be marked pending. Restart and apply to remove the running tunnels.",
            )}
          </p>
          <div className="form-footer">
            <Button onClick={() => setRemove(false)}>
              {t("取消", "Cancel")}
            </Button>
            <Button
              variant="danger"
              disabled={store.busy}
              onClick={() =>
                void completeMutation(async () => {
                  await store.deleteTunnels(chosen);
                  setSelected([]);
                  setRemove(false);
                  toast.success(
                    t(
                      "隧道已删除，等待应用。",
                      "Tunnels deleted; awaiting apply.",
                    ),
                  );
                })
              }
            >
              {t("删除所选", "Delete selected")}
            </Button>
          </div>
        </div>
      </Dialog>
    </section>
  );
}
