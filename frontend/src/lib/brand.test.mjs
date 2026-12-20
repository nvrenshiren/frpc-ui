import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { appTitle, productName } from "./brand.ts";

test("the window, tray and browser share the product name without moving desktop data", () => {
  const config = JSON.parse(readFileSync("../crates/desktop/tauri.conf.json", "utf8"));
  const main = config.app.windows.find((window) => window.label === "main");
  assert.equal(config.identifier, "com.dawi.frpc-ui");
  assert.equal(config.productName, productName);
  assert.equal(main.title, appTitle("zh"));
  assert.equal(appTitle("zh"), "映桥 · frpc 隧道管理器");
  assert.equal(appTitle("en"), "映桥 · frpc Tunnel Manager");
  assert.ok(readFileSync("index.html", "utf8").includes(`<title>${main.title}</title>`));
});
