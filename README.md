# AgentVille

一个在本机运行的 3D AI 团队办公室。成员主动提交工作摘要，办公室展示工位、团队关系、历史任务和休息活动。首次启动使用虚构的演示团队。

A local 3D office for AI teams. View active desks, delegation, task history and breaks. A fictional demo runs until the first local report arrives.

## 快速开始

下载项目源码并解压。Mac 已安装 Python 3.10 或以上版本时，可双击 **Start AgentVille.command** 打开办公室。退出时在启动窗口按 Control-C。

使用 macOS 或 Linux 和 Python 3.10 以上版本，在项目根目录运行以下命令。

```sh
python3 office.py
```

打开 [本机办公室](http://127.0.0.1:8765/)，选择 **连接 AI**。只需公司名称。Logo 和 CEO 姓名可选。页面提供中文和英文，设置保存在本机。

| 接入方式 | 使用方法 |
| --- | --- |
| 通用提示词 | 复制提示词，发送给有权限在同一台电脑运行命令的 AI。为每名成员分配独立、稳定的编号。 |
| Codex 桌面版接入 | 在 Mac 应用中选择 Codex，选择目标项目，确认添加汇报约定。在该项目新开对话。 |
| Codex 浏览器版接入 | 在目标项目目录打开终端，运行页面生成的命令。需要撤销时使用移除命令。 |

Codex 接入会在所选项目的 AGENTS.md 中增删一段说明，保留用户已有文字。使用环境变量定位本机工具，避免在共享说明中写入个人目录名。操作前请先检查选定的文件夹。仅有网页聊天权限的 AI 无法直接向这台电脑报告。详情见 [接入说明](docs/接入.md)。

## 显示与隐私

- 首次接到汇报后自动切换为实际团队。仅接收主动提交的摘要，不读取聊天记录、账户和凭证。没有单独的云服务或密钥。
- 页面每五秒核对一次。工作超过 30 分钟没有继续上报时显示待确认。状态依赖报告者，不能据此验证身份、质量或真实工时。
- 每人使用固定编号。任务编号相同的汇报归为同一项任务，注意避免不同项目重名。休息方式由参与者自选。游戏分数仅为模拟，保存在当前浏览器或桌面窗口的本地存储中。
- 公司设置和汇报保存在用户独立的 AgentVille 目录。读取最近 4 MiB 的报告，每人每项任务最多显示最近 60 条事件。长时间使用请按需归档。程序只在本机监听，能访问同一电脑本地端口的进程可能看到摘要。请勿提交敏感信息。
- 不需要使用时退出 Mac 应用，或在终端按 Control-C 停止服务。

## Mac 构建

安装 Xcode 命令行工具和 PyInstaller 6 后运行 `bash mac/build.sh`。输出为 `dist/AgentVille.app`，支持 macOS 13 或更高版本，使用本机架构和本地签名。请在启用接入前把应用放到固定位置。桌面端使用本机端口 18765。

## Quick start

On macOS or Linux with Python 3.10+, run `python3 office.py`, open [the local office](http://127.0.0.1:8765/setup), choose English and save. Only a company name is needed. Choose a universal prompt for an AI with local command access, or enable Codex instructions in a specific project and start a fresh chat. Use the removal option to undo that change. Reports are voluntary and unverified. Keep secrets out of summaries. Only use on a trusted local machine.

## Checks and third-party code

Run `python3 -B -m unittest discover -s tests` in the project root. Tests use temporary data. The bundled Three.js modules retain their [MIT license](web/vendor/LICENSE).

AgentVille is available under the [MIT License](LICENSE). The bundled library carries its own copyright notice.
