# 参与开发

[桌面目录、开发命令与编译配置](docs/development/desktop.md)

生产界面位于 `frontend`，Rust 领域核心位于 `crates/frpc-core`，版本管理与旧数据转换位于 `crates/frpc-versions`。`prototypes/frpc-ui` 保留早期原型，不把原型中的模拟副作用带入桌面实现。

安装与运行步骤见 [README](README.md)。开始工作前读取 [AGENTS.md](AGENTS.md) 与 [项目记忆](docs/memory/MEMORY.md)，接口变更同步维护 [IPC 契约](docs/development/ipc-contract.md)。

在仓库根目录执行前端检查：

```powershell
npm test
npm run build
```

在仓库根目录执行与 CI 一致的 Rust 门禁：

```powershell
cargo +stable fmt --all -- --check
cargo +stable test --locked --workspace
cargo +stable check --locked --workspace
cargo +stable clippy --locked --workspace --all-targets -- -D warnings
```

最低 Rust 版本为 1.90.0；改动依赖或 MSRV 声明时，另用该工具链执行 `cargo +1.90.0 check --locked --workspace` 与 `cargo +1.90.0 test --locked --workspace`。配置和运行状态改动围绕真实行为测试；官方版本下载与 loopback 隧道测试须显式运行，不能用模拟结果替代。

配置能力或默认值发生变化时，在 `frontend` 执行 `node scripts/generate-frpc-config-docs.mjs` 更新逐版本清单。凭据、个人配置、运行目录和下载的二进制不入库。错误报告提供脱敏的错误信息和复现步骤，不附带原始 token、secretKey、NeDB 或 state.json。PR 描述聚焦改动和验证，界面遵循逐科 / whzhuke 设计系统与 `DESIGN.md`。

项目许可证尚未选定；提交前请确认对贡献代码拥有相应权利。

CI 和发布规则见[自动发布说明](docs/development/releases.md)。PR 只执行检查，main push 自动发布预发布版，正式版使用与源码版本一致的 `vX.Y.Z` 标签。修改发布脚本时执行 `node --test scripts/release.test.mjs`，不要复用已公开的标签或覆盖其附件。
