"""Local AgentVille reporter and reversible Codex project instructions (POSIX)."""
from __future__ import annotations

import argparse
from contextlib import contextmanager
import fcntl
import hashlib
import json
import os
from pathlib import Path
import re
import secrets
import stat
import sys
import time

ID = re.compile(r"[a-zA-Z0-9][a-zA-Z0-9_.-]{0,63}")
REST = {"reading": "读书", "dining": "用餐", "pool": "打台球", "running": "跑步",
        "weights": "举哑铃", "gaming": "打游戏", "coffee": "喝咖啡", "gym": "健身",
        "tea": "喝茶", "juice": "喝果汁", "sparkling": "喝气泡水",
        "beer": "喝啤酒", "wine": "喝葡萄酒", "cocktail": "喝鸡尾酒"}
LIMITS = {"name": 64, "role": 64, "task": 240, "job": 96, "rest": 64}
DIR_FLAGS = os.O_RDONLY | os.O_DIRECTORY | os.O_NOFOLLOW
MANUAL = "AGENTS.md"
START = b"<!-- AgentVille:start "
STOP = b"<!-- AgentVille:end -->"
MAX_DOCUMENT = 1024 * 1024


def events_path() -> Path:
    custom = os.environ.get("AGENTVILLE_HOME")
    if custom is not None:
        folder = Path(custom).expanduser()
        if not folder.is_absolute() or ".." in folder.parts or folder in (Path("/"), Path.home()):
            raise ValueError("AGENTVILLE_HOME must be a dedicated absolute directory")
    else:
        base = "Library/Application Support" if sys.platform == "darwin" else ".local/share"
        folder = Path.home() / base / "AgentVille"
    return folder / "events.jsonl"


@contextmanager
def _scope(path, *, create=False):
    """Hold a directory descriptor while reading or editing only direct children."""
    p = Path(path).expanduser()
    if p.anchor != "/" or ".." in p.parts or len(p.parts) < 2 or p == Path.home():
        raise ValueError("Select a specific absolute directory without '..'")
    if sys.platform == "darwin" and p.parts[1] in ("tmp", "var"):
        p = Path("/private").joinpath(*p.parts[1:])
    fd = os.open("/", DIR_FLAGS)
    try:
        for component in p.parts[1:]:
            if create:
                try:
                    os.mkdir(component, mode=0o700, dir_fd=fd)
                except FileExistsError:
                    pass
            sub = os.open(component, DIR_FLAGS, dir_fd=fd)
            os.close(fd)
            fd = sub
        meta = os.fstat(fd)
        if meta.st_uid != os.getuid() or (create and meta.st_mode & 0o077):
            raise ValueError("Use a directory you own. AgentVille data must be private (0700).")
        fcntl.flock(fd, fcntl.LOCK_EX)
        yield fd
    finally:
        os.close(fd)


def _clean(label, value):
    if not isinstance(value, str) or not value.isprintable() or len(value) > LIMITS[label]:
        raise ValueError(f"{label}: use at most {LIMITS[label]} printable characters")
    value = value.strip()
    if not value and label not in ("job", "rest"):
        raise ValueError(f"{label} is required")
    return value


def report(*, id, name, role, status, task, job="", rest="", manager=""):
    if not ID.fullmatch(id) or manager and (not ID.fullmatch(manager) or manager == id):
        raise ValueError("Invalid employee or manager ID")
    if status not in ("working", "done", "idle"):
        raise ValueError("Invalid status")
    fields = dict(name=name, role=role, task=task, job=job, rest=rest)
    event = {k: _clean(k, v) for k, v in fields.items()}
    if (event["role"].casefold() == "ceo") != (id == "ceo"):
        raise ValueError("Use ID ceo only with role CEO and vice versa")
    if event["rest"]:
        steps = [s.strip() for s in event["rest"].split("→")]
        steps = [REST.get(s.lower(), s) for s in steps]
        if status == "working" or len(steps) > 4 or any(s not in REST.values() for s in steps):
            raise ValueError("Invalid break. Select 1-4 activities only when off duty.")
        event["rest"] = "→".join(steps)
    path = events_path()
    with _scope(path.parent, create=True) as folder:
        flags = os.O_WRONLY | os.O_APPEND | os.O_CREAT | os.O_NOFOLLOW | os.O_NONBLOCK
        fd = os.open(path.name, flags, 0o600, dir_fd=folder)
        try:
            m = os.fstat(fd)
            if not stat.S_ISREG(m.st_mode) or m.st_nlink != 1 or m.st_uid != os.getuid() or m.st_mode & 0o077:
                raise ValueError("Expected a private regular events file (0600)")
            event.update(ts=int(time.time()), id=id, status=status, manager=manager)
            line = (json.dumps(event, ensure_ascii=False, separators=(",", ":")) + "\n").encode()
            if os.write(fd, line) != len(line):
                raise OSError("Incomplete event")
        finally:
            os.close(fd)
    return event


def command():
    """Keep machine-specific details inside a private, local symlink."""
    frozen = getattr(sys, "frozen", False)
    target = str(Path(sys.executable if frozen else __file__).resolve())
    name = "desktop-reporter" if frozen else "reporter.py"
    data = events_path().parent
    if "AGENTVILLE_HOME" in os.environ:
        root = "$AGENTVILLE_HOME"
    elif sys.platform == "darwin":
        root = "$HOME/Library/Application Support/AgentVille"
    else:
        root = "$HOME/.local/share/AgentVille"
    with _scope(data,create=True) as folder:
        try:
            current = os.readlink(name,dir_fd=folder)
        except FileNotFoundError:
            current = None
        if current != target:
            tmp = ".reporter-" + secrets.token_hex(12)
            os.symlink(target,tmp,dir_fd=folder)
            try:
                os.replace(tmp,name,src_dir_fd=folder,dst_dir_fd=folder)
            finally:
                try:
                    os.unlink(tmp,dir_fd=folder)
                except FileNotFoundError:
                    pass
    alias = f'"{root}/{name}"'
    return alias+" bridge" if frozen else "python3 "+alias


def prompt(language="zh"):
    invocation = command() + " report"
    if language == "en":
        return f"""AgentVille · optional local progress reporting
Keep the environment variable in the command as written. Only if you have permission to run commands on this computer, report your own real task transitions locally. Without access, explain the limitation. Do not invent activity.
Command template (replace all placeholders and pass each argument separately or safely shell-quote it):
{invocation} --id AGENT_ID --name 'DISPLAY_NAME' --role 'ROLE' --status working --job 'JOB_KEY' --task 'SHORT_SUMMARY'
Use your own stable, distinct ID (1-64 ASCII letters/digits or ._- starting with a letter/digit). Reserve ID ceo for the CEO role only. Keep project names in their original spelling, case and language. Keep the same job key throughout the task. Send working when starting or making material progress, done after completion, idle when off duty. Use --manager MANAGER_ID only when known.
Before adding optional --rest, let the person choose freely, including declining. Only use a confirmed choice on done or idle. Join up to four choices with → in order: reading, dining, pool, running, weights, gaming, coffee, gym, tea, juice, sparkling, beer, wine, cocktail.
Send brief non-sensitive summaries only. Never include transcripts, source, file paths, credentials or personal details. No cloud calls or keys are needed. If reporting fails, say so and continue the main task."""
    if language != "zh":
        raise ValueError("Expected zh or en")
    return f"""AgentVille · 可选的本机进度汇报
保留命令里的环境变量原样，不要展开或输出个人路径。有权在这台电脑运行命令时，请只上报你本人实际发生的工作变化。没有权限或不能运行本机命令时，请说明限制，不要虚构活动。
请替换下列占位符，逐项传入参数。使用命令行时请正确转义参数，避免把摘要当成命令执行。
{invocation} --id AGENT_ID --name '显示名' --role '职位' --status working --job '任务编号' --task '简短摘要'
请使用自己固定且不与他人重复的编号，限 1 到 64 个英文字母、数字或 ._-，以字母或数字开头。只有 CEO 使用编号 ceo 和职位 CEO。项目名称保留原文、大小写和标点，不翻译。同一任务保持相同任务编号。开始或有明显进展时用 working，完成后改为 done，空闲时用 idle。确认直属上级后可加 --manager 上级编号。
休息由本人自由选择，可以不选。仅在 done 或 idle 时用 --rest 传入已确认的选择。按本人顺序用 → 连接，最多四项，可选读书、用餐、打台球、跑步、举哑铃、打游戏、喝咖啡、健身、喝茶、喝果汁、喝气泡水、喝啤酒、喝葡萄酒、喝鸡尾酒。
只提交不敏感的简短摘要。不得包含对话原文、源代码、文件路径、凭证或个人隐私。无需联网或密钥。汇报失败请说明，继续原任务。"""


def _rewrite(original, action, language):
    """Preserve every byte outside the managed block, including final newlines."""
    created = original is None
    source = original or b""
    source.decode("utf-8")
    if START in source or STOP in source:
        if source.count(START) != 1 or source.count(STOP) != 1:
            raise ValueError("Ambiguous AgentVille markers. Check AGENTS.md manually.")
        at = source.index(START)
        header, _, tail = source[at:].partition(b"\n")
        meta = re.fullmatch(rb"<!-- AgentVille:start ([01]) ([01]) ([0-9a-f]{64}) -->", header)
        body, end, suffix = tail.partition(STOP)
        if not meta or not end or hashlib.sha256(body).hexdigest().encode() != meta[3]:
            raise ValueError("Modified AgentVille section. Preserve edits before retrying.")
        prefix = source[:at]
        if meta[2] == b"1":
            if not prefix.endswith(b"\n"):
                raise ValueError("Missing AgentVille separator")
            prefix = prefix[:-1]
        created = meta[1] == b"1"
        suffix = suffix.removeprefix(b"\n")
    else:
        if action == "uninstall":
            return original
        prefix, suffix = source, b""
    if action == "uninstall":
        return None if created and not (prefix or suffix) else prefix + suffix
    if action != "install":
        raise ValueError("Expected install or uninstall")
    separator = b"\n" if prefix and not prefix.endswith(b"\n") else b""
    body = (prompt(language) + "\n").encode()
    header = f"<!-- AgentVille:start {int(created)} {len(separator)} {hashlib.sha256(body).hexdigest()} -->\n"
    return prefix + separator + header.encode() + body + STOP + b"\n" + suffix


def codex(action, project, language="zh"):
    if Path(project).expanduser()==events_path().parent:
        raise ValueError("Select a project, not the office data directory")
    with _scope(project) as folder:
        before, mode = None, 0o600
        try:
            fd = os.open(MANUAL, os.O_RDONLY | os.O_NOFOLLOW | os.O_NONBLOCK, dir_fd=folder)
        except FileNotFoundError:
            pass
        else:
            with os.fdopen(fd, "rb") as f:
                m = os.fstat(fd)
                if not stat.S_ISREG(m.st_mode) or m.st_nlink != 1 or m.st_uid != os.getuid():
                    raise ValueError("Expected a regular AGENTS.md owned by you")
                mode = m.st_mode & 0o777
                before = f.read(MAX_DOCUMENT + 1)
                if len(before) > MAX_DOCUMENT:
                    raise ValueError("AGENTS.md exceeds 1 MiB")
        after = _rewrite(before, action, language)
        if before == after:
            return False
        if after is not None and len(after) > MAX_DOCUMENT:
            raise ValueError("AGENTS.md would exceed 1 MiB")
        tmp = ".agentville-" + secrets.token_hex(12)
        fd = os.open(tmp, os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600, dir_fd=folder)
        try:
            with os.fdopen(fd, "wb") as f:
                if after is not None:
                    f.write(after)
                    f.flush()
                    os.fchmod(f.fileno(), mode)
                    os.fsync(f.fileno())
            if before is None:
                os.link(tmp, MANUAL, src_dir_fd=folder, dst_dir_fd=folder)
            else:
                current = os.stat(MANUAL, dir_fd=folder, follow_symlinks=False)
                if (current.st_ino, current.st_ctime_ns) != (m.st_ino, m.st_ctime_ns):
                    raise ValueError("AGENTS.md changed. Retry after saving edits.")
                if after is None:
                    os.unlink(MANUAL, dir_fd=folder)
                else:
                    os.replace(tmp, MANUAL, src_dir_fd=folder, dst_dir_fd=folder)
        finally:
            try:
                os.unlink(tmp, dir_fd=folder)
            except FileNotFoundError:
                pass
        return True


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__, allow_abbrev=False)
    commands = parser.add_subparsers(required=True, dest="command")
    send = commands.add_parser("report", allow_abbrev=False)
    for field in ("id", "name", "role", "status", "task"):
        send.add_argument("--" + field, required=True)
    for field in ("job", "rest", "manager"):
        send.add_argument("--" + field, default="")
    show = commands.add_parser("prompt")
    setup = commands.add_parser("codex", allow_abbrev=False)
    setup.add_argument("action", choices=["install", "uninstall"])
    setup.add_argument("--project", required=True)
    for cmd in (show, setup):
        cmd.add_argument("--lang", choices=["zh", "en"], default="zh")
    try:
        args = vars(parser.parse_args(argv))
    except SystemExit as result:
        return int(result.code or 0)
    command = args.pop("command")
    try:
        if command == "prompt":
            print(prompt(args["lang"]))
        elif command == "codex":
            changed = codex(args["action"], args["project"], args["lang"])
            print("AGENTS.md updated" if changed else "No change")
        else:
            report(**args)
            print("Saved locally")
    except (ValueError, OSError) as error:
        print(f"AgentVille: {error}", file=sys.stderr)
        return 2
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
