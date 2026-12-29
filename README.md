# AgentVille

把你的 AI 团队放进一间 3D 办公室。看谁在工作，点开成员查看任务记录，也可以让成员自主选择休息活动。

## [下载 AgentVille for Mac ↓](https://github.com/JasonsAuditores/AgentVille/releases/latest/download/AgentVille-macOS-arm64.zip)

**Apple 芯片（M 系列）· macOS 13 或以上**　[查看版本和下载说明](https://github.com/JasonsAuditores/AgentVille/releases/latest)

1. 下载上面的 **AgentVille-macOS-arm64.zip**，双击解压，把 **AgentVille** 拖进“应用程序”。
2. 双击打开。你会先看到一支虚构的演示团队。无需安装 Python 或打开终端。
3. 点击右上角 **连接 AI**，填公司名称。Logo 和 CEO 姓名都可留空。

这是本地签名的预览版，尚未经过 Apple 公证。首次打开时 macOS 可能拦截。请遵循设备的安全要求，不要关闭系统保护。当前安装包不适用于 Intel Mac 或 Windows。

## 在 App 里更新

0.1.0 和 0.1.1 用户请退出旧版，下载一次新版，放回原来的位置并替换旧应用。请保留本机的应用数据。

从 0.1.2 起，默认每天首次打开时检查一次。点菜单栏 **AgentVille → 检查更新…** 可随时检查，也可取消勾选 **每天自动检查更新**。看完更新说明后，点 **升级并重启** 或 **稍后**。升级前请先保存未提交的设置。macOS 可能要求确认替换应用。

检查更新会访问 GitHub 及其下载服务，不上传公司资料、成员或任务记录。App 会验证更新说明和安装包的签名。网络不可用时可继续使用当前版本。

## 让 AI 帮你接入

可以直接把这句话发给有权操作你电脑的 AI。

> 请阅读 https://github.com/JasonsAuditores/AgentVille ，按 AI_SETUP.md 安装并打开 Mac 应用，接入你和实际参与的团队成员，验证谁已成功接入，再告诉我结果。

**给 AI 助手的入口 — [AI_SETUP.md](AI_SETUP.md)**。优先使用已安装的应用或上面的 Mac 下载包。

如果想自己设置，在“连接 AI”里任选一种方式。

- **通用提示词**　点“复制提示词”，发给能在这台电脑上执行操作的 AI。只有在线聊天权限的助手无法直接更新本机办公室。
- **Codex**　选择项目并确认接入，然后在该项目新开一次对话。应用只在项目说明中添加一段可移除的汇报约定，也可在同一页面移除。

收到第一条真实汇报后，演示团队会自动隐藏。成员需要各自汇报，办公室不会扫描对话寻找成员。状态只代表最近一次上报，不能据此判断真实工时或工作质量。

## 隐私

办公室在本机运行，使用独立的本地记录。无需提供密钥。请只上报可展示的简短摘要，避免任何私密信息。可访问这台电脑本地端口的进程可能看到摘要。模拟游戏成绩只保存在当前设备，不影响工作安排。

## English

[Download for Apple silicon Macs](https://github.com/JasonsAuditores/AgentVille/releases/latest/download/AgentVille-macOS-arm64.zip) running macOS 13 or later. Unzip, drag AgentVille to Applications, then open it. No terminal or Python installation is required. This preview is locally signed and not notarized by Apple. macOS may block it.

Choose English, then **Connect AI**. Only a company name is required. Copy the universal prompt for an assistant with local access, or choose a Codex project and start a new chat there. Demo data disappears after the first local report. [Instructions for AI assistants](AI_SETUP.md).

Upgrading from 0.1.0 or 0.1.1? Quit and replace the app once. Starting with 0.1.2, use **AgentVille → Check for Updates…** or leave daily checks enabled. Choose **Update and Restart** or **Later**. Checks contact GitHub without sending office data. Both the update feed and the archive must pass signature verification.

## 开发与许可

[源码运行与构建](docs/开发.md) · [详细接入说明](docs/接入.md) · [MIT 许可](LICENSE) · [Three.js 许可](web/vendor/LICENSE) · [Sparkle 许可](https://github.com/sparkle-project/Sparkle/blob/2.11.1/LICENSE)
