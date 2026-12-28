"""Guided local start and isolated integration check for AgentVille."""
import argparse
import json
import os
from pathlib import Path
import subprocess
import sys
import tempfile
import threading
from urllib.request import ProxyHandler, build_opener
import webbrowser


def check():
    """Exercise the actual report CLI and HTTP views in a disposable office."""
    import office
    import bridge

    with tempfile.TemporaryDirectory(prefix="agentville-") as tmp:
        root = Path(tmp).resolve()
        os.environ["AGENTVILLE_HOME"] = str(root / "data")
        project = root / "Example project"
        project.mkdir()
        doc = project / "AGENTS.md"
        original = b"Existing instructions"
        doc.write_bytes(original)
        bridge.codex("install", project)
        bridge.codex("install", project)
        instructions = doc.read_bytes()
        if (not instructions.startswith(original) or instructions.count(bridge.START) != 1
                or str(root).encode() in instructions):
            raise RuntimeError("Codex installation check failed")
        bridge.codex("uninstall", project)
        if doc.read_bytes() != original:
            raise RuntimeError("Codex removal check failed")
        with office.ThreadingHTTPServer(("127.0.0.1", 0), office.Handler) as server:
            server.address = f"127.0.0.1:{server.server_port}"
            thread = threading.Thread(target=server.serve_forever, args=(.05,), daemon=True)
            thread.start()
            client = build_opener(ProxyHandler({}))

            def get(path):
                with client.open("http://" + server.address + path, timeout=5) as response:
                    return response.read()

            def state():
                return json.loads(get("/state"))

            def report(uid, status):
                subprocess.run([sys.executable, "-B", str(Path(bridge.__file__).resolve()),
                                "report", "--id", uid, "--name", uid, "--role", "QA",
                                "--job", "isolated-check", "--task", "Connection check",
                                "--status", status], check=True, timeout=10,
                               stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)

            try:
                if not state()["demo"] or not get("/") or not get("/setup"):
                    raise RuntimeError("Demo or setup unavailable")
                connect = json.loads(get("/connect"))
                if not connect["zh"] or not connect["en"]:
                    raise RuntimeError("Missing connection prompts")
                report("test-a", "working")
                report("test-b", "working")
                active = state()
                if active["demo"] or {a["id"] for a in active["active"]} != {"test-a", "test-b"}:
                    raise RuntimeError("Team check failed")
                report("test-a", "done")
                final = state()
                members = {p["id"]: p for p in final["tasks"][0]["members"]}
                if ([p["id"] for p in final["active"]] != ["test-b"]
                        or members["test-a"]["state"] != "ended"
                        or len(members["test-a"]["events"]) != 2):
                    raise RuntimeError("History check failed")
            finally:
                server.shutdown()
                thread.join()
    print("PASS: isolated demo, prompts, Codex install/remove, two reports and history.", flush=True)


def start(args):
    import office
    import bridge

    port = args.port
    with office.ThreadingHTTPServer(("127.0.0.1", port), office.Handler) as server:
        server.address = f"127.0.0.1:{server.server_port}"
        office.configure()
        bridge.command()
        if args.codex:
            project = Path(args.codex).expanduser()
            if project.resolve() == Path(__file__).resolve().parent:
                raise ValueError("Select the team's own project")
            bridge.codex("install", project, args.lang)
            print("Codex instructions ready. Start a new project chat.", flush=True)
        url = "http://" + server.address + "/"
        print(url, flush=True)
        if args.open:
            threading.Thread(target=webbrowser.open, args=(url,), daemon=True).start()
        server.serve_forever(poll_interval=.2)


def verify(job, expected):
    """Report counts only. Never print local names, IDs, summaries or paths."""
    import office
    rows = [e for e in office.reports() if e["job"] == job]
    present = {e["id"] for e in rows}
    print(f"Local reports: {len(present & set(expected))}/{len(set(expected))} expected members")
    return 0 if set(expected) <= present else 1


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="Isolated check only")
    parser.add_argument("--codex", metavar="PROJECT", help="Install instructions in one authorized project")
    parser.add_argument("--lang", choices=("zh", "en"), default="zh")
    parser.add_argument("--port", type=int, default=8765)
    parser.add_argument("--open", action="store_true", help="Open the local office in a browser")
    parser.add_argument("--verify", metavar="JOB", help="Check saved reports for a specific job")
    parser.add_argument("--expect", nargs="+", metavar="ID", help="Expected real member IDs")
    args = parser.parse_args()
    if bool(args.verify) != bool(args.expect) or args.verify is not None and not args.verify.strip():
        parser.error("Provide a nonempty --verify JOB and --expect ID ... together")
    if args.verify and (args.codex or args.check or args.open):
        parser.error("Verification is read-only and cannot be combined with setup")
    if sys.platform not in ("linux", "darwin") or sys.version_info < (3, 10):
        parser.error("Requires macOS or Linux with Python 3.10+")
    if args.check and (args.codex or args.open):
        parser.error("--check cannot install instructions or open a browser")
    if not 0 <= args.port <= 65535:
        parser.error("Invalid port")
    os.umask(0o077)
    try:
        if args.verify:
            return verify(args.verify, args.expect)
        if args.check:
            check()
        else:
            subprocess.run([sys.executable, "-B", str(Path(__file__).resolve()), "--check"],
                           check=True, timeout=45)
            start(args)
    except KeyboardInterrupt:
        return 0
    except (OSError, ValueError, RuntimeError, subprocess.SubprocessError) as exc:
        print(f"Setup stopped ({type(exc).__name__}). Check local permissions, port and project instructions.",
              file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
