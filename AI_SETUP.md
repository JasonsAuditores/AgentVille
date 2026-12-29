# AgentVille · AI 安装与团队接入指南

适用于用户已经要求你在本机安装、接入团队并验证的情况。仅收到链接或被要求介绍项目时，先说明用途，不要改动电脑。按用户的语言汇报。项目名称保留原文、大小写和标点，不要自行翻译。只在获准展示时使用真实项目名，否则使用约定的别名。用户已有设置、设备权限和项目约定优先。

## 优先路径 · 直接使用 Mac 应用

**Mac 用户不需要编程、安装 Python 或手动运行命令。** 已经装好应用时直接打开。未安装时先判断用户设备是不是 Apple 芯片 Mac 且系统为 macOS 13 或更高版本。只有网页聊天权限时，直接提供[下载链接](https://github.com/JasonsAuditores/AgentVille/releases/latest/download/AgentVille-macOS-arm64.zip)和[图形界面步骤](README.md)，不要把远程沙盒当成用户的电脑。

1. 从[官方发布页](https://github.com/JasonsAuditores/AgentVille/releases/latest)获取 AgentVille-macOS-arm64.zip。不要下载 Source code。核对该版本提供的校验值。只在授权的本机解压，将应用放入“应用程序”或用户选定的长期位置。不要替换已有应用、修改系统保护或自行绕过安全提示。预览版未经 Apple 公证，系统阻止时说明此限制并停在这一步。
2. 启动 AgentVille。确认出现 3D 办公室或已有团队。保留用户现有设置。公司名可用默认值，不追问 Logo 或 CEO 姓名。进入“连接 AI”。
3. 通用 AI 使用页面里的“复制提示词”，保留其中的环境变量。仅在同一电脑、同一账号并有本机操作权限的情况下按提示汇报。不得读取其他人的对话、配置或凭证来发现成员。仅对用户已授权的实际参与者提供汇报说明，不向外部服务发送用户数据。
4. 对 Codex，如果用户已明确授权目标项目，点击“Codex → 选择项目并接入”。这会在该项目 AGENTS.md 中增添一段汇报说明。遵循系统确认提示。完成后在该项目中新开对话。目标不明确时优先使用通用提示词。撤销时通过同一页的“选择项目并移除”操作。
5. 在本次实际安装核对工作中，使用提示词自带的应用版汇报方式。给本任务分配新的非敏感编号，各成员使用独立、稳定的别名和编号。实际开始时报告工作中，完成后报告结束。禁止虚构员工或代报未发生的活动。休息选择完全自愿。
6. 回到办公室，等待约五秒或点击刷新。确认演示标志消失，在成员列表核对预期成员及其当前状态，再打开对应的历史任务，确认本次开始和结束记录都存在。只报告已核实的人数和仍待接入的范围，不能把打开应用或添加项目说明当成收到真实汇报。
7. 交付时告诉用户应用入口、状态和未完成项。后续直接打开 AgentVille 即可。**Mac 应用流程到此结束，不再执行下方源码步骤。**

**English · App first.** On an Apple silicon Mac running macOS 13+, use the [Mac release](https://github.com/JasonsAuditores/AgentVille/releases/latest), unzip and open AgentVille from Applications. Do not bypass security warnings. This preview is not notarized. Use Connect AI to read the universal prompt or enable Codex in an authorized project. Verify each consenting participant's actual status and work history. Do not ask the user to run source commands or install Python.

---

# 可选路径 · Linux 或明确选择源码的用户

## 1. 先确定能在哪里运行

- 需要在用户自己的 macOS 或 Linux 环境执行命令，Python 3.10 或以上。浏览器版只使用 Python 标准库，本地已带 3D 组件。无需云账号、密钥、数据库或额外模型。
- 检查操作系统、Python 版本和可写的安装位置。只有远程沙盒、网页聊天权限或未获本机执行许可时，不要在别处装完就声称已装到用户电脑。解释限制，给出 [手动步骤](docs/开发.md)。原生 Windows 暂不支持。
- 在切换目录前记住用户指定的目标工作项目。仅当用户授权在该项目写入 Codex 约定时使用项目接入。没有明确目标时直接用通用方式，不要猜测目录或修改全局指令。
- 不读取私聊、原始会话、密钥、系统账号或工作文件来推断团队。只使用这次任务中已知且获准参与的成员和非敏感别名。不要把本机路径、命令输出或真实工作数据提交给仓库。

## 2. 获取程序

已有用户信任的完整源码时，在其根目录运行，检查 README、onboard.py、office.py 和 bridge.py。首次安装可使用以下命令。安装位置可以换成用户指定的独立文件夹。

```sh
python3 -c 'import sys; sys.exit(0 if sys.version_info >= (3, 10) else 1)'
git clone --depth 1 https://github.com/JasonsAuditores/AgentVille.git "$HOME/AgentVille"
cd "$HOME/AgentVille"
```

遇到错误停止本步骤并排查。目标目录已有内容时不要覆盖、重置或强制更新。没有 Git 时从同一仓库下载源码 ZIP 到新的空目录并解压。在运行前检查来源与文件。不要执行来源不明的远程安装脚本。

## 3. 启动与接入

已启动时先确认是用户自己的 AgentVille 实例，优先复用。在未启动的情况下，选择下方一种启动方式。工具先在临时目录验证演示、双人工作、结束记录、提示词和 Codex 安装与撤销，通过才启动正式办公室。单独测试可运行 `python3 -B onboard.py --check`，不会更改真实项目。

**通用接入，默认方式**

```sh
python3 -B onboard.py --open
```

**Codex 项目接入**

使用已获授权的目标项目绝对路径替换示例。项目必须是用户自己的工作项目，不能是用户主目录、AgentVille 安装目录或数据目录。英文约定可追加 `--lang en`。

```sh
python3 -B onboard.py --codex "/absolute/path/to/project" --open
```

此方式向该项目的 AGENTS.md 写入一段可移除的说明，保留原文。不要提交这项本地变更。重复安装只更新同一段。已打开的对话可先使用下方通用提示词，之后在项目中新开 Codex 对话加载约定。若目标项目未明确或不能写入，改用通用方式并说明。

**两种方式都要做**

1. 使用环境提供的长运行终端保留进程，等输出本机地址。默认入口为 `http://127.0.0.1:8765/`。浏览器无法自动打开时手动打开输出的地址。端口冲突时先确认已有程序，不能确定时用 `--port 0` 让系统选空闲端口并记录新地址。不要停止未知进程或对公网开放。
2. 在同一账号、同一数据目录下另开终端，进入同一个 AgentVille 源码目录，运行 `python3 -B bridge.py prompt`，英文可加 `--lang en`。读取并遵循输出的汇报说明。复制命令时保留环境变量。按实际权限让同一团队中获准参与的助手采用同一份约定。不能跨会话联系或没有其他成员时先接入自己，列明尚未接入的范围。
3. 默认保留现有公司设置。用户指定名称时到“连接 AI”填写。Logo 和 CEO 姓名可选。演示成员为虚构角色，第一条实际汇报到达后自动隐藏。

## 4. 核实真实团队

每次接入使用新的、无敏感信息的任务编号，例如运行 `python3 -c 'import uuid; print("setup-"+uuid.uuid4().hex[:12])'`。自己和实际参与的助手共用该任务编号。每位助手使用自己稳定、不同的成员编号。不要拿登录名、真实姓名或对话编号当作成员编号。

你正在执行安装核对，可以主动报告这项真实工作。以下为格式示例，请替换任务编号和你本人的别名，按实际阶段分别执行。不要替未参与的成员上报，不要虚构工作、职务或休息偏好。

```sh
python3 -B bridge.py report --id helper-a --name Atlas --role Assistant --job JOB_KEY --status working --task "核对办公室连接"
```

- 请实际参与的其他助手分别上报它们自己的真实活动。仅授权的同机助手可直接运行。没有本机能力的 AI 不会被自动发现。成员编号、上级、休息方式等详见 [接入说明](docs/接入.md)。
- 到办公室页等待一次刷新，确认演示标记消失、成员名单和工位与实际汇报相符。核对工作完成后，本人再使用相同的成员和任务编号上报完成。

```sh
python3 -B bridge.py report --id helper-a --name Atlas --role Assistant --job JOB_KEY --status done --task "办公室连接核对完成"
```

- 在下方命令中替换任务编号及所有预期成员编号。只有一名参与者时去掉第二个示例编号。该命令仅输出已收到报告的人数，缺少任何预期成员会返回失败。它核对本机收到的报告，不验证人员身份。

```sh
python3 -B onboard.py --verify JOB_KEY --expect helper-a helper-b
```

- 在工作记录中选中对应任务，确认工作开始与结束记录均可见，其他仍在工作的成员保持在岗。无法访问图形页面时只报告已验证的本机记录，明确界面未验证。不得把临时自检结果当作真实团队已接入。
- 若仍是演示或人数不符，逐一核对运行设备、系统账号、数据目录、任务编号和汇报结果。不要输出完整环境或读取无关任务。成员长时间没有新进展时可能显示待确认。

## 5. 交付与撤销

告知用户实际可用的本机入口、运行方式、自检结果、已收到报告的成员数量、未验证项和下次启动方式。无法维持进程时明确告知并给出重新启动命令。停止服务使用启动终端的 Control-C。重新启动通常只需在源码目录执行 `python3 -B onboard.py --open`。不设置开机自启。

用户明确要求撤销 Codex 接入时才在安装目录执行以下命令。使用原项目路径，随后新开对话。遇到用户改过受管段落时保留原文，不要强制清除。移除说明不会删除工作历史。

```sh
python3 -B bridge.py codex uninstall --project "/absolute/path/to/project"
```

## English handoff for source installations only

Use the user's own macOS or Linux machine with Python 3.10+. Inspect the source first. Run `python3 -B onboard.py --open` in a persistent terminal. Add `--codex PROJECT` only for an explicitly authorized project. Run `python3 -B bridge.py prompt --lang en` and follow it for your own real activity. Use a fresh shared job key, unique stable aliases and opt-in reports from actual teammates. Never fabricate a roster or share private data. Use `python3 -B onboard.py --verify JOB_KEY --expect ID ...` and check the office and task history. Report verified coverage, missing members and the actual local URL. If local execution is unavailable, explain that limitation. A sandbox check alone is not a user installation.
