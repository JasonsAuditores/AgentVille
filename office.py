"""AgentVille local dashboard. Only explicit reports enter the real office."""
import argparse
import hashlib
import stat
import json
import os
from pathlib import Path
import re
import sys
import tempfile
import threading
import time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlsplit

import bridge

WEB = Path(__file__).with_name("web")
DEFAULT = dict(company="AgentVille", ceo="CEO", language="zh", logo="")
LOCK = threading.Lock()
DEMO_START = int(time.time())
FILES = {"/"+str(p.relative_to(WEB)): p for p in WEB.rglob("*")
         if p.suffix in (".html", ".css", ".js", ".svg") and not p.is_symlink()}
FILES.update({"/":WEB/"index.html", "/setup":WEB/"setup.html"})


def settings(obj):
    clean = {k:obj.get(k, v) for k,v in DEFAULT.items()}
    for key in ("company","ceo"):
        value=clean[key].strip()
        if key=="ceo" and not value:
            value="CEO"
        if not value.isprintable() or not 1 <= len(value) <= 40:
            raise ValueError("Invalid name")
        clean[key]=value
    if clean["language"] not in ("en","zh"):
        raise ValueError("Invalid language")
    if clean["logo"] and not re.fullmatch(r"data:image/(png|jpeg);base64,[a-zA-Z0-9+/]{1,350000}={0,2}",clean["logo"]):
        raise ValueError("Invalid logo")
    return clean


def configure(obj=None):
    path=bridge.events_path().with_name("company.json")
    with LOCK, bridge._scope(path.parent,create=True):
        if path.is_symlink() or (path.exists() and (not stat.S_ISREG(path.stat().st_mode) or path.stat().st_nlink != 1)):
            raise ValueError("Unsafe path")
        if obj is None:
            return settings(json.loads(path.read_text("utf8"))) if path.exists() else DEFAULT.copy()
        values=settings(obj)
        with tempfile.NamedTemporaryFile(dir=path.parent,mode="w",delete=False) as f:
            json.dump(values,f)
        os.replace(f.name,path)
        return values


def reports():
    path=bridge.events_path()
    rows=[]
    with bridge._scope(path.parent,create=True):
        if path.is_symlink() or (path.exists() and (not stat.S_ISREG(path.stat().st_mode) or path.stat().st_nlink != 1)):
            raise ValueError("Unsafe path")
        if not path.exists():
            return rows
        with path.open("rb") as f:
            # Limit a refresh to the latest 4 MiB.
            size=os.fstat(f.fileno()).st_size
            if size>4194304:
                f.seek(-4194304,2)
                f.readline()
            for line in f:
                try:
                    a=json.loads(line)
                    if not bridge.ID.fullmatch(a["id"]) or a["status"] not in ("working","done","idle"):
                        continue
                    if not isinstance(a["ts"],int) or not 0<a["ts"]<=time.time()+60:
                        continue
                    if not all(isinstance(a.get(k),str) and len(a[k])<=n for k,n in bridge.LIMITS.items()):
                        continue
                    if a.get("manager") and not bridge.ID.fullmatch(a["manager"]):
                        continue
                    if a["rest"]:
                        steps=a["rest"].split("→")
                        if len(steps)>4 or any(s not in bridge.REST.values() for s in steps):
                            a["rest"]=""
                    rows.append(a)
                except (TypeError,AttributeError,KeyError,ValueError):
                    continue
    return rows


def sample(cfg,now):
    en=cfg["language"]=="en"
    def make(uid,name,role,job,desc,status,rest,age):
        return dict(id=uid,name=name,role=role,manager="ceo" if uid!="ceo" else "",
                    job=job,task=desc,status=status,rest=rest,ts=now-age)
    roster=[("ceo",cfg["ceo"],"CEO",""),("iris","Iris","DEV",""),("owen","Owen","QA",""),
            ("maya","Maya","Design","读书"),("noa","Noa","QA","打游戏"),
            ("luna","Luna","DEV","打游戏"),("theo","Theo","OPS","喝咖啡"),("sam","Sam","Design","跑步")]
    old="Welcome tour" if en else "新成员导览"
    new="Website launch" if en else "网站发布"
    work=["Planning","Page layout","Testing","Illustrations","Accessibility","Navigation","Deployment","Typography"] if en else ["安排分工","页面布局","功能验证","绘制插画","检查无障碍功能","优化导航","部署检查","调整字体"]
    return [make(uid,name,role,old,old,"done","",3600) for uid,name,role,_ in roster[:4]]+[
        make(uid,name,role,new,work[i],"working" if i<3 else "done",rest,80-i)
        for i,(uid,name,role,rest) in enumerate(roster)]


def snapshot(cfg,rows,now):
    demo=not rows
    if demo:
        rows=sample(cfg,min(DEMO_START,now))
    if not any(e["id"]=="ceo" for e in rows):
        rows=[dict(id="ceo",name=cfg["ceo"],role="CEO",task="",ts=rows[0]["ts"],
                   job="",status="idle",rest="",manager="")]+rows
    latest,groups,current={}, {}, {}
    for n,e in enumerate(rows):
        uid=e["id"]
        if e["job"]:
            key=("job",e["job"])
        else:
            if uid not in current or current[uid][1]!="working":
                current[uid]=(("solo",uid,e["ts"],n),"working")
            key=current[uid][0]
        current[uid]=(key,e["status"])
        people=groups.setdefault(key,{})
        a=people.setdefault(uid,dict(id=uid,start=e["ts"],events=[],runs=1))
        if uid in latest:
            latest[uid]["latestRun"]=False
        latest[uid]=a
        live=e["status"]=="working"
        state=("unknown" if not demo and now-e["ts"]>1800 else "working") if live else "ended"
        role=e["role"].upper()
        if uid=="ceo":
            role="CEO"
        elif role not in {"DEV","QA","TD","PACK","CI","OPS","CLERK","DOC","BIZ","CALC","GOV","AUDIT","REL","CHART"}:
            role="AGENT"
        name=cfg["ceo"] if uid=="ceo" else e["name"]
        a.update(name=name,label=name,role=role,duty=e["role"],position=e["role"],
                 managerId=e.get("manager",""),tier=None if role=="CEO" else "core",
                 task=e["task"],taskSource="report",latestRun=True,state=state,last=e["ts"],
                 breakChoice=e["rest"] if state=="ended" else "")
        if e["task"]:
            a["events"].append(dict(kind="report" if live else "end",at=e["ts"],text=e["task"]))
            a["events"]=a["events"][-60:]
    tasks=[]
    for i,(key,people) in enumerate(groups.items(),1):
        members=list(people.values())
        if len(members)==1 and not members[0]["task"]:
            continue
        stable=hashlib.sha256(json.dumps(key).encode()).hexdigest()[:24]
        tasks.append(dict(seq=i,key="job-"+stable,title=key[1] if key[0]=="job" else members[0]["task"],
                          members=members,start=min(a["start"] for a in members),
                          working=sum(a["latestRun"] and a["state"]=="working" for a in members)))
    tasks.sort(key=lambda t:max(a["last"] for a in t["members"]))
    people=list(latest.values())
    return dict(health="ok",source="ok",checked=now,demo=demo,history=[dict(id="ceo",owner=cfg["ceo"],round=1)],
                tasks=tasks[::-1],directory=[a for a in people if a["tier"]],unassignedCore=people,
                active=[a for a in people if a["state"]=="working"],pending=[a for a in people if a["state"]=="unknown"],
                recent=sorted((a for a in people if a["state"]=="ended" and a["task"]),key=lambda a:-a["last"])[:30])


class Handler(BaseHTTPRequestHandler):
    def log_message(self,*args):
        pass

    def send(self,obj,status=200,mime="application/json"):
        payload=obj if isinstance(obj,bytes) else json.dumps(obj).encode()
        self.send_response(status)
        self.send_header("Content-Type",mime+"; charset=utf-8")
        self.send_header("Content-Length",str(len(payload)))
        self.send_header("Cache-Control","no-store")
        self.send_header("X-Content-Type-Options","nosniff")
        self.send_header("Content-Security-Policy","default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; object-src 'none'; frame-ancestors 'none'; base-uri 'none'")
        self.end_headers()
        self.wfile.write(payload)

    def allowed(self):
        return self.headers.get("Host")==self.server.address and self.headers.get("Sec-Fetch-Site") not in ("cross-site",)

    def do_GET(self):
        if not self.allowed():
            return self.send({},403)
        path=urlsplit(self.path).path
        try:
            if path in FILES:
                f=FILES[path]
                mime={".js":"text/javascript",".html":"text/html",".css":"text/css",".svg":"image/svg+xml"}[f.suffix]
                return self.send(f.read_bytes(),mime=mime)
            if path=="/connect":
                return self.send(dict(zh=bridge.prompt(),en=bridge.prompt("en"),command=bridge.command()))
            if path=="/config":
                return self.send(dict(**configure(),demo=not reports()))
            if path=="/state":
                return self.send(snapshot(configure(),reports(),int(time.time())))
            return self.send({},404)
        except (ValueError,OSError,TypeError,AttributeError):
            return self.send(dict(error="Local data unavailable"),503)

    def do_POST(self):
        if not self.allowed() or self.headers.get("Origin")!="http://"+self.server.address or self.path!="/config":
            return self.send({},403)
        try:
            n=int(self.headers.get("Content-Length","0"))
            if not 0<n<400000 or self.headers.get_content_type()!="application/json":
                return self.send({},400)
            self.send(configure(json.loads(self.rfile.read(n))))
        except (ValueError,TypeError,OSError,AttributeError):
            self.send({},400)


def main():
    if sys.argv[1:2]==["bridge"]:
        return bridge.main(sys.argv[2:])
    parser=argparse.ArgumentParser()
    parser.add_argument("--port",type=int,default=8765)
    parser.add_argument("--desktop",action="store_true")
    args=parser.parse_args()
    os.umask(0o077)
    with ThreadingHTTPServer(("127.0.0.1",args.port),Handler) as server:
        server.address="127.0.0.1:"+str(server.server_port)
        print("http://"+server.address+"/",flush=True)
        if args.desktop:
            def watch():
                sys.stdin.buffer.read(1)
                server.shutdown()
            threading.Thread(target=watch,daemon=True).start()
        server.serve_forever(poll_interval=.2)


if __name__=="__main__":
    sys.exit(main())
