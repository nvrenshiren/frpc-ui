# Code signing policy

映桥的签名范围包括项目自有的 Windows 程序和 NSIS 安装包。独立下载的 frpc 程序及其他第三方软件不在签名范围内。当前未确认任何基金会授权。

## GitHub 自动签名与验收

映桥的 main 分支生成预发行候选，清单匹配的稳定标签生成正式候选。两个渠道使用相同的签名门槛，预发行不占用 Latest。

当前 Windows 发布者证书尚未就绪。受限环境 `release-signing` 中的 `WINDOWS_SIGNING_ENABLED` 默认为 `false`。此时只验证 Tauri 密钥和固定测试文本，不提交 Windows 签名请求、不上传发行候选、不创建标签或发布。历史版本仍按原签名状态保留。测试用文本的签名不能证明 Windows 发布者身份。

### 启用前

1. 将 [GitHub](https://docs.signpath.io/trusted-build-systems/github) 配成受信构建源。限制为本仓库、对应工作流和 main 或受控的稳定 v 版本标签。限制仓库写权限，保护对应分支、标签和工作流。签名只在 GitHub 托管的 Windows 运行器执行，外部贡献先审查。不要将签名环境开放给 PR。
2. 只向本项目签名策略登记 [windows-app-v1](../.github/signing/windows-app-v1.xml) 和 [windows-installer-v1](../.github/signing/windows-installer-v1.xml)。检查 [SignPath 制品配置](https://docs.signpath.io/artifact-configuration/reference) 与上传的 ZIP 根路径、产品名和版本完全相符。要求正式策略、受信来源和审批，令牌只允许提交请求。限制签名人员和审批人，启用多因素认证。
3. 在 GitHub 的 `Settings → Environments → release-signing` 设置下表。每个项目使用自己的密钥和策略。仅在审批、证书、可信发布者和渠道验收准备齐全后启用开关。证书续期或身份变更时重新核准主体。禁止使用临时自签证书完成公开发行。

| 类型 | 名称 | 配置要求 |
| --- | --- | --- |
| Secret | `TAURI_SIGNING_PRIVATE_KEY` | 与[固定公钥](../.github/signing/tauri.pub)配对的加密 Tauri 密钥 |
| Secret | `TAURI_SIGNING_PRIVATE_KEY_PASSWORD` | 单独托管的非空口令 |
| Secret | `SIGNPATH_API_TOKEN` | 本项目专用提交令牌 |
| Variable | `SIGNPATH_ORGANIZATION_ID`、`SIGNPATH_PROJECT_SLUG`、`SIGNPATH_RELEASE_POLICY_SLUG` | 按获批项目填写组织、项目和正式策略 |
| Variable | `WINDOWS_PUBLISHER_DN` | 预先核准的完整证书主体 DN，独立于待签文件获取 |
| Variable | `WINDOWS_SIGNING_ENABLED` | 只有 `true` 允许提交正式请求 |

### 签名顺序与故障处理

- 对照源码、构建、版本和上传的制品 ID，审批自有应用程序。用 Windows SDK SignTool 和 PowerShell 核验签名链、时间戳、主体和 PE 版本。NSIS 首次封装先确定 Tauri 类型标记。已签主程序用锁定 CLI 的 `--no-binary-patching` 重新封装，解包比对后单独申请安装包签名，再检查已签安装包和内层程序。
- 最终文件和 release.json逐一得到同名 `.sig`。独立的 Minisign 验证受保护的文件名与版本。另生成 `SHA256SUMS.txt`，覆盖文件与签名。发布作业在新运行器复核，通过后才创建发行版，再下载核查来源、附件清单、摘要及签名。不得覆盖既有制品。
- 单次请求最多等待两小时。超时、拒绝、下载或验签失败都会中止。按工作流摘要中的请求 ID 或 SignPath 的项目、提交和构建号定位原请求。待审时继续等待，已签时先核对原请求与来源。不要盲目重提。恢复前审核构建上下文，无法核实则使用新版本重新构建审批。下载复核不符时停止后续分发并关闭开关。
- 同一应用长期保留原可信公钥，密钥加密备份与恢复记录单独保管。疑似泄露、丢失或撤销时停用相关凭据，评估影响并通过可信渠道轮换。切勿从下载附件中直接替换验签公钥。

### 独立复核

在 Windows 上从可信提交检出本仓库。安装 PowerShell 7.2 以上、Windows SDK、Git 和 7-Zip。从受信的发布记录确认版本与提交，预先设置 `WINDOWS_PUBLISHER_DN`。将该版全部附件下载到空目录后，在仓库根运行下列命令。

```powershell
./.github/signing/Payload.ps1 -Stage Verify -Version '<完整版本，不含 v>' -Commit '<40 位提交号>' -Directory '<下载目录的绝对路径>'
```

验证脚本按固定的 SHA-256 获取 Minisign。仅退出码为零表示上述检查通过。签名策略仅适用于接入完成后新建的版本，旧版缺少的签名不能通过重新标记发行状态补齐。此流程不启用应用内自动更新。
