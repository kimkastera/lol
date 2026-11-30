#!/usr/bin/env python3
"""game/index.pck 하나로 브라우저에서 돌아가는 고도 웹 게임 폴더(site/)를 조립한다.

1. pck 헤더에서 고도 버전을 읽는다
2. 같은 버전의 공식 export templates(.tpz)에서 web_nothreads_release.zip만 꺼낸다
3. godot.* → index.* 로 이름을 바꾸고 HTML 자리표시자($GODOT_...)를 채운다

로컬 테스트: python3 .github/build.py --template 경로/web_nothreads_release.zip
"""
import io
import json
import os
import re
import shutil
import struct
import sys
import urllib.request
import zipfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PCK = os.path.join(ROOT, "game", "index.pck")
OUT = os.path.join(ROOT, "site")
TITLE = os.environ.get("GAME_TITLE", "Game")
BLANK_PNG = ("data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=")


def pck_version():
    with open(PCK, "rb") as f:
        head = f.read(24)
    if head[:4] != b"GDPC":
        sys.exit("game/index.pck 가 고도 pck 파일이 아니야")
    _fmt, major, minor, patch = struct.unpack("<IIII", head[4:20])
    return f"{major}.{minor}.{patch}" if patch else f"{major}.{minor}"


def fetch_template(ver):
    url = (f"https://github.com/godotengine/godot/releases/download/"
           f"{ver}-stable/Godot_v{ver}-stable_export_templates.tpz")
    print("downloading", url, flush=True)
    tpz = os.path.join(ROOT, "templates.tpz")
    with urllib.request.urlopen(url) as r, open(tpz, "wb") as f:
        shutil.copyfileobj(r, f, 4 << 20)
    with zipfile.ZipFile(tpz) as z:
        name = next((n for n in z.namelist() if n.endswith("web_nothreads_release.zip")), None)
        if not name:
            sys.exit("템플릿 안에 web_nothreads_release.zip 이 없어")
        data = z.read(name)
    os.remove(tpz)
    return data


def build(template_bytes):
    shutil.rmtree(OUT, ignore_errors=True)
    os.makedirs(OUT)
    with zipfile.ZipFile(io.BytesIO(template_bytes)) as z:
        for n in z.namelist():
            base = os.path.basename(n)
            if not base.startswith("godot."):
                continue
            if base in ("godot.offline.html", "godot.service.worker.js"):
                continue  # PWA용, 필요 없음
            with open(os.path.join(OUT, "index." + base[len("godot."):]), "wb") as f:
                f.write(z.read(n))
    shutil.copy(PCK, os.path.join(OUT, "index.pck"))

    sizes = {n: os.path.getsize(os.path.join(OUT, n)) for n in ("index.pck", "index.wasm")}
    config = {
        "args": [], "canvasResizePolicy": 2, "emscriptenPoolSize": 8,
        "ensureCrossOriginIsolationHeaders": False, "executable": "index",
        "experimentalVK": False, "fileSizes": sizes, "focusCanvas": True,
        "gdextensionLibs": [], "godotPoolSize": 4, "serviceWorker": "",
    }
    head = ('<meta name="apple-mobile-web-app-capable" content="yes">'
            '<style>html,body{touch-action:none;overscroll-behavior:none}</style>')
    rep = {
        "$GODOT_URL": "index.js",
        "$GODOT_PROJECT_NAME": TITLE,
        "$GODOT_HEAD_INCLUDE": head,
        "$GODOT_CONFIG": json.dumps(config),
        "$GODOT_THREADS_ENABLED": "false",
        "$GODOT_SPLASH_COLOR": "#000000",
        "$GODOT_SPLASH_CLASSES": "show-image--false fullsize--true use-filter--true",
        "$GODOT_SPLASH": BLANK_PNG,
    }
    p = os.path.join(OUT, "index.html")
    html = open(p, encoding="utf-8").read()
    for k in sorted(rep, key=len, reverse=True):  # 긴 이름부터 (SPLASH_COLOR가 SPLASH보다 먼저)
        html = html.replace(k, rep[k])
    left = sorted(set(re.findall(r"\$GODOT_[A-Z_]+", html)))
    if left:
        print("warning: 채우지 못한 자리표시자", left)
        html = re.sub(r"\$GODOT_[A-Z_]+", "", html)
    open(p, "w", encoding="utf-8").write(html)
    open(os.path.join(OUT, ".nojekyll"), "w").close()
    for n in sorted(os.listdir(OUT)):
        print(f"  {n:32} {os.path.getsize(os.path.join(OUT, n)):>12,}")


if __name__ == "__main__":
    if len(sys.argv) == 3 and sys.argv[1] == "--template":
        build(open(sys.argv[2], "rb").read())
    else:
        v = os.environ.get("GODOT_VERSION") or pck_version()
        print("Godot", v)
        build(fetch_template(v))
