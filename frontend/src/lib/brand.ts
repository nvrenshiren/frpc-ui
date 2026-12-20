import type { AppSettings } from "./model";

export const productName = "映桥";

export function appTitle(language: AppSettings["language"]): string {
  return `${productName} · frpc ${language === "zh" ? "隧道管理器" : "Tunnel Manager"}`;
}
