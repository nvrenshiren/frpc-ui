import { useState } from "react";
import {
  Activity,
  ArrowDownToLine,
  LoaderCircle,
  Network,
  Pencil,
  Play,
  RotateCw,
  Search,
  Square,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { useAppStore } from "@/stores/store";
import { type Profile } from "@/lib/model";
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

function Status({ profile }: { profile: Profile }) {
  const { t } = useI18n();
  if (profile.process === "starting" || profile.process === "stopping")
    return (
      <Badge>
        <LoaderCircle size={12} className="spin" />
        {profile.process === "starting"
          ? t("启动中", "Starting")
          : t("停止中", "Stopping")}
      </Badge>
    );
  if (profile.connection === "failed" || profile.process === "failed")
    return (
      <Badge tone="danger">
        <span className="status-dot" />
        {t("连接异常", "Connection error")}
      </Badge>
    );
  if (profile.process === "running")
    return (
      <Badge tone={profile.connection === "confirmed" ? "success" : "warning"}>
        <span className="status-dot" />
        {profile.connection === "confirmed"
          ? t("已连接", "Connected")
          : t("等待确认", "Awaiting confirmation")}
      </Badge>
    );
  return (
    <Badge>
      <span className="status-dot" />
      {t("已停止", "Stopped")}
    </Badge>
  );
}

export function ConnectionTable({
  profiles,
  onEdit,
  onExchange,
}: {
  profiles: Profile[];
  onEdit: (p: Profile) => void;
  onExchange: (p: Profile) => void;
}) {
  const store = useAppStore();
  const { t } = useI18n();
  const { busy, execute } = useBatchAction();
  const [selected, setSelected] = useState<string[]>([]);
  const [remove, setRemove] = useState<Profile | null>(null);
  const [search, setSearch] = useState("");
  const visible = profiles.filter((p) =>
    `${p.name} ${p.serverAddr}`.toLowerCase().includes(search.toLowerCase()),
  );
  const ids = visible.map((p) => p.id);
  const chosen = selected.filter((id) => ids.includes(id));
  return (
    <section className="register-panel">
      <div className="view-toolbar">
        <div className="search-field">
          <Search size={16} />
          <Input
            aria-label={t("搜索连接", "Search connections")}
            placeholder={t(
              "搜索连接名称或服务器…",
              "Search connections or servers…",
            )}
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setSelected([]);
            }}
          />
        </div>
        <Select
          aria-label={t("连接范围", "Connection scope")}
          value={store.scope}
          onValueChange={(value) => {
            store.setScope(value);
            setSelected([]);
          }}
          options={[
            { value: "all", label: t("所有连接", "All connections") },
            ...store.profiles.map((profile) => ({
              value: profile.id,
              label: profile.name,
            })),
          ]}
        />
        <span className="toolbar-spacer" />
        <span className="muted">
          {t("先选择，再批量操作", "Select objects for batch actions")}
        </span>
      </div>
      <div className="selection-bar persistent">
        <span>
          {chosen.length > 0
            ? t(
                `已选 ${chosen.length} 个连接`,
                `${chosen.length} connections selected`,
              )
            : t("未选择连接", "No connections selected")}
        </span>
        <div className="selection-actions">
          <Button
            size="sm"
            disabled={busy || chosen.length === 0}
            onClick={() => execute(() => store.startProfiles(chosen))}
          >
            <Play size={13} />
            {t("启动", "Start")}
          </Button>
          <Button
            size="sm"
            disabled={busy || chosen.length === 0}
            onClick={() => execute(() => store.stopProfiles(chosen))}
          >
            <Square size={13} />
            {t("停止", "Stop")}
          </Button>
          <Button
            size="sm"
            disabled={busy || chosen.length === 0}
            onClick={() => execute(() => store.applyProfiles(chosen))}
          >
            <RotateCw size={13} />
            {t("重启并应用", "Restart & apply")}
          </Button>
        </div>
      </div>
      <div className="table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th className="check-cell">
                <Checkbox
                  checked={
                    chosen.length === 0
                      ? false
                      : chosen.length === visible.length
                        ? true
                        : "indeterminate"
                  }
                  onCheckedChange={(checked) => setSelected(checked ? ids : [])}
                  disabled={visible.length === 0}
                  aria-label={t(
                    "选择当前筛选的全部连接",
                    "Select all filtered connections",
                  )}
                />
              </th>
              <th>{t("连接名称", "Connection name")}</th>
              <th>{t("服务器", "Server")}</th>
              <th>{t("连接状态", "Connection state")}</th>
              <th>{t("进程", "Process")}</th>
              <th>{t("版本 / 隧道", "Version / tunnels")}</th>
              <th>{t("配置", "Configuration")}</th>
              <th className="align-right">{t("操作", "Actions")}</th>
            </tr>
          </thead>
          <tbody>
            {visible.map((p) => (
              <tr
                key={p.id}
                className={chosen.includes(p.id) ? "row-selected" : ""}
              >
                <td>
                  <Checkbox
                    checked={chosen.includes(p.id)}
                    onCheckedChange={(checked) =>
                      setSelected((values) =>
                        checked
                          ? [...new Set([...values, p.id])]
                          : values.filter((v) => v !== p.id),
                      )
                    }
                    aria-label={t(
                      `选择连接 ${p.name}`,
                      `Select connection ${p.name}`,
                    )}
                  />
                </td>
                <td>
                  <button className="table-name" onClick={() => onEdit(p)}>
                    {p.name}
                  </button>
                  {p.autoConnect && (
                    <span className="cell-description">
                      {t("启动应用时自动连接", "Connect on app startup")}
                    </span>
                  )}
                </td>
                <td className="mono">
                  {p.serverAddr}:{p.serverPort}
                </td>
                <td>
                  <Status profile={p} />
                </td>
                <td>
                  <span className="process-state">
                    <Activity size={12} />
                    {p.process === "running"
                      ? t("运行中", "Running")
                      : p.process === "failed"
                        ? t("失败", "Failed")
                        : p.process === "starting"
                          ? t("启动中", "Starting")
                          : p.process === "stopping"
                            ? t("停止中", "Stopping")
                            : t("停止", "Stopped")}
                  </span>
                </td>
                <td className="mono">
                  {p.version}{" "}
                  <span className="muted">
                    / {store.tunnels.filter((v) => v.profileId === p.id).length}
                  </span>
                </td>
                <td>
                  {p.pending ? (
                    <Badge tone="warning">{t("待应用", "Pending")}</Badge>
                  ) : (
                    <span className="muted">{t("已同步", "In sync")}</span>
                  )}
                </td>
                <td>
                  <div className="row-actions">
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      aria-label={t(
                        `启动或重试 ${p.name}`,
                        `Start or retry ${p.name}`,
                      )}
                      disabled={
                        busy ||
                        p.process === "starting" ||
                        p.process === "stopping"
                      }
                      onClick={() => execute(() => store.startProfiles([p.id]))}
                    >
                      <Play size={14} />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      aria-label={t(
                        `停止连接 ${p.name}`,
                        `Stop connection ${p.name}`,
                      )}
                      disabled={busy || p.process === "stopped"}
                      onClick={() => execute(() => store.stopProfiles([p.id]))}
                    >
                      <Square size={14} />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      aria-label={t(
                        `编辑连接 ${p.name}`,
                        `Edit connection ${p.name}`,
                      )}
                      onClick={() => onEdit(p)}
                    >
                      <Pencil size={14} />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      aria-label={t(
                        `导入导出 ${p.name}`,
                        `Import or export ${p.name}`,
                      )}
                      onClick={() => onExchange(p)}
                    >
                      <ArrowDownToLine size={14} />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      aria-label={t(
                        `删除连接 ${p.name}`,
                        `Delete connection ${p.name}`,
                      )}
                      onClick={() => setRemove(p)}
                    >
                      <Trash2 size={14} />
                    </Button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {visible.length === 0 && (
        <div className="empty-state">
          <Network size={28} />
          <h3>{t("没有匹配的连接", "No matching connections")}</h3>
          <p>
            {t(
              "清除搜索或添加一个连接。",
              "Clear the search or add a connection.",
            )}
          </p>
          <Button
            onClick={() => {
              setSearch("");
              store.setScope("all");
            }}
          >
            {t("清除筛选", "Clear filters")}
          </Button>
        </div>
      )}
      <div className="table-footer">
        <span>
          {t(`${visible.length} 个连接`, `${visible.length} connections`)}
        </span>
        <span>
          {t(
            "进程存活与服务器连接分别记录",
            "Process lifetime and server connection are tracked separately",
          )}
        </span>
      </div>
      <Dialog
        open={Boolean(remove)}
        onOpenChange={(open) => !open && setRemove(null)}
        title={t("删除连接？", "Delete connection?")}
        description={t(
          "此连接下的隧道配置也会一并删除。",
          "Its tunnel configurations will also be deleted.",
        )}
      >
        <div className="confirm-content">
          <p>
            <strong>{remove?.name}</strong> ·{" "}
            {store.tunnels.filter((v) => v.profileId === remove?.id).length}{" "}
            {t("条隧道", "tunnels")}
          </p>
          <p className="notice">
            {t(
              "删除会停止此连接的进程，并移除连接配置和所属隧道。此操作不可撤销。",
              "Deleting stops this connection’s process and removes its configuration and tunnels. This cannot be undone.",
            )}
          </p>
          <div className="form-footer">
            <Button onClick={() => setRemove(null)}>
              {t("取消", "Cancel")}
            </Button>
            <Button
              variant="danger"
              disabled={store.busy}
              onClick={() =>
                void completeMutation(async () => {
                  if (remove) await store.deleteProfile(remove.id);
                  setRemove(null);
                  toast.success(t("连接已删除。", "Connection deleted."));
                })
              }
            >
              {t("删除连接", "Delete connection")}
            </Button>
          </div>
        </div>
      </Dialog>
    </section>
  );
}
