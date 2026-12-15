# frpc-ui 项目约定

## 项目记忆

入口为 `docs/memory/MEMORY.md`。可复用的约定、决策理由、验证状态和下一步保存在项目文档中；更新索引并移除过时结论，不记录凭据或原始聊天。

## 已确认的 UI 技术栈

用户指定以 `D:\Work\dawi\scoopUI` 的技术栈与组件实现作为前端参考：React 19、TypeScript 严格模式、Vite 8、Tailwind CSS 4、shadcn/ui 与 Radix UI、Zustand 5、Sonner、Lucide。当前品牌、配色和组件规范采用 `D:\Work\dawi\design` 的逐科 / whzhuke 设计系统；COHESION 是共享主题配置的内部标识。正式界面 token 集中在 `frontend/src/theme/tokens.css` 的 CSS 变量与 Tailwind `@theme` 中维护。使用 npm 和 `package-lock.json`。桌面宿主为 Tauri 2，Rust 后端管理官方 frpc 二进制。

## 当前范围

正式桌面实现位于 `frontend` 和 `crates/desktop`，共享业务与版本模块位于 `crates/frpc-core` 和 `crates/frpc-versions`。`prototypes/frpc-ui` 保留为历史设计原型，不把生产逻辑回填到原型。功能参考 `D:\Work\frpc-desktop`；初始评估入口为 `docs/rust-rewrite-assessment.md`。产品面向多连接与批量维护，强调信息密度；正式界面遵循逐科 / whzhuke 设计系统与 `DESIGN.md`，不沿用旧项目布局。

`PRODUCT.md` 记录产品范围，`DESIGN.md` 记录已实现的设计系统。`docs/development/` 记录架构、IPC 和验证边界。桌面版从空数据启动，状态以 Rust 快照为准；生产前端的浏览器模式与旧原型都使用演示数据，不能当作真实 frpc 验证。初版面向 Windows x64；参考项目只读使用。

## 开发与验证

在仓库根目录执行 `npm run frontend:install`、`npm test`、`npm run build`；使用 `npm run desktop:dev` 启动真实桌面应用，`npm run desktop:build:exe` 构建 Windows EXE。

### Rust 约定

- Workspace edition 为 2021；每个 package 从 workspace 继承 `edition` 和 `rust-version`。当前 MSRV 是 Rust 1.90.0：Cargo.lock 中依赖声明的最高 `rust-version` 为 1.90，且 `cargo +1.90.0 check --locked --workspace` 已通过。调整依赖或 Rust 版本时重新核对锁文件中依赖的 MSRV，并用该最低工具链运行 workspace check/test；不得仅按本机 stable 版本推断 MSRV。
- 生产 Rust 逻辑留在 `frpc-core`、`frpc-versions`；`crates/desktop` 组合领域 crate 并承载系统集成。按领域职责组织模块；`frpc-core/src/advanced.rs` 是 façade，校验位于 `advanced/validation.rs`，凭据剥离、脱敏值和显式 Token 文件读取位于 `advanced/secrets.rs`。只有职责、复用或宿主边界明确时才拆模块/ crate。
- 新增领域接口使用 crate 自有错误类型：`frpc_core::CoreError` / `CoreResult<T>` 与 `frpc_versions::VersionsError` / `VersionsResult<T>`，对应当前公开的 `try_*` 方法。它们保留原 `anyhow` 上下文作为兼容桥；新增错误语义时优先增加可匹配的具体变体。已有不带 `try_` 的 API 和 `frpc_versions::Result<T>` 保留原 `anyhow` 签名以避免公共 API 断裂；新调用应使用 `try_*`。内部实现可继续使用 `anyhow` 添加操作上下文。
- Tauri IPC 返回 `String` 错误；仅在 Tauri `commands`/`Service` 适配边界将 crate 错误映射为字符串，不在领域 crate 内降为字符串。`BatchResult.message` 是进程操作的 UI 结果 DTO，不替代库错误类型。
- 遵循 Rustfmt 默认格式，不增加项目私有格式配置。根目录本地门禁与 CI 使用相同 stable 命令：`cargo +stable fmt --all -- --check`、`cargo +stable test --locked --workspace`、`cargo +stable check --locked --workspace`、`cargo +stable clippy --locked --workspace --all-targets -- -D warnings`。CI 的 Windows job 对整个 workspace 执行 test/check/clippy，随后构建 release；Linux job 对两个可移植领域 crate 执行 test 与 clippy。Rust 版本基线另用 `cargo +1.90.0 check --locked --workspace` 和 `cargo +1.90.0 test --locked --workspace` 验证。涉及网络下载或真实进程的忽略测试按验证文档显式执行。

业务逻辑尽量保留在独立 Rust crate；Tauri 命令负责系统集成和参数桥接，前端不推断进程真实状态。原子 JSON 存储是初版本地应用的选择；配置和凭据保存在应用数据目录，日志有界且脱敏。不要将凭据写入文档或演示数据，不要让未知配置静默丢失。运行中的“重启并应用”会中断已有会话。

配置 UI 按所选 frpc 版本及协议、角色、认证和插件条件显示。前端能力以 `frontend/src/lib/configCapabilities.ts` 为统一来源，Rust 校验保持相同门槛；变更时核对官方固定标签源码，更新逐版本清单和对应验证。未审核的 minor/major 不推定兼容，同 minor 补丁继承清单并由实际二进制 verify；版本降级不能静默删除已有配置。文档入口为 `docs/frpc-version-configuration.md` 与 `docs/development/frpc-version-source-audit.md`。

有官方默认值的输入框和选项直接显示对应版本默认值，规则集中于 `frontend/src/lib/configDefaults.ts`。默认值须按完整补丁版本及当前上下文核验，不能仅继承 minor。展示默认不将未修改的高级值固化到 JSON/TOML；明确修改后保存覆盖，恢复默认则移除覆盖。环境依赖或必填目标不能用示例冒充默认，应用接管值注明应用策略。

Windows EXE 交付前在仓库根目录执行 `npm run test:desktop:smoke` 检查最终 release 产物；不能用 debug 启动或 MockRuntime 代替。异步状态避免在 await 间携带大数组，见 `docs/development/windows-startup.md`。

GitHub 自动构建发布规则见 `docs/development/releases.md`。main push 自动发布独立预发布，匹配清单版本的 `vX.Y.Z` 标签发布正式版，PR 仅检查。发布脚本的行为测试为根目录 `node --test scripts/release.test.mjs`。仅发布 job 获得写权限；已公开版本及附件不可覆盖，不用 GITHUB_TOKEN 创建标签后期待另一个 push 工作流接力。
