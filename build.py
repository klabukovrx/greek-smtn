#!/usr/bin/env python3
"""Собирает приложение из src/.
   index.html          — версия для Telegram / браузера (GitHub Pages)
   dist/artifact.html  — версия для артефакта claude.ai
Запуск: python3 build.py"""
import re, os
R = os.path.dirname(os.path.abspath(__file__))
rd = lambda p: open(os.path.join(R, p), encoding="utf-8").read()
t = rd("src/shell.html")
t = t.replace(".node .lbl{position:absolute;top:calc(100% + 9px);", ".node .lbl{position:absolute;top:calc(100% + 9px);text-shadow:0 0 4px #ECE4D6,0 0 4px #ECE4D6,0 0 8px #ECE4D6;")
t = t.replace(".tcard h3{font-size:28px;", ".tcard h3{font-size:25px;line-height:1.15;")
t = t.replace(".tree{display:grid;grid-template-columns:repeat(5,minmax(190px,1fr));gap:10px;min-width:960px}", ".tree{display:grid;grid-template-columns:repeat(7,minmax(168px,1fr));gap:8px;min-width:1200px}")
t = t.replace("</style>", rd("src/extra.css") + "</style>", 1)
js = rd("src/app.js").replace("/*@@DATA@@*/", rd("src/topics.js")).replace("/*@@ACH@@*/", rd("src/ach.js")).replace("/*@@PDATA@@*/", rd("src/practice-data.js")).replace("/*@@PRACTICE@@*/", rd("src/practice.js") + "\n" + rd("src/pilot.js") + "\n" + rd("src/timer.js"))
t = re.sub(r"<script>[\s\S]*</script>", lambda m: "<script>\n" + js + "\n</script>", t)
os.makedirs(os.path.join(R, "dist"), exist_ok=True)
open(os.path.join(R, "dist/artifact.html"), "w", encoding="utf-8").write(t)
import hashlib
BUILD = hashlib.sha1(t.encode("utf-8")).hexdigest()[:10]
head = """<!doctype html>
<html lang="ru">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#E6DCCB">
<link rel="icon" type="image/png" sizes="32x32" href="icons/favicon-32.png">
<link rel="apple-touch-icon" href="icons/apple-touch-icon.png">
<script>window.APP_BUILD="@@BUILD@@";(function(){if(location.protocol!=="https:")return;var busy=0;function chk(){if(busy)return;busy=1;fetch(location.pathname+"?b="+Date.now(),{cache:"no-store"}).then(function(r){return r.text()}).then(function(t){busy=0;var m=t.match(/APP_BUILD="(\\w+)"/);if(!m||m[1]===window.APP_BUILD)return;var u=new URL(location.href);if(u.searchParams.get("b")===m[1])return;u.searchParams.set("b",m[1]);location.replace(u.toString())}).catch(function(){busy=0})}setTimeout(chk,1200);document.addEventListener("visibilitychange",function(){if(!document.hidden)chk()})})();</script>
<script src="https://telegram.org/js/telegram-web-app.js"></script>
<script src="config.js"></script>
"""
web = head.replace("@@BUILD@@", BUILD) + t.replace('<meta name="claude:viewport-fit-sides" content="cover">\n', "")
web = web.replace('<div class="app">', '</head>\n<body>\n<div class="app">', 1) + "\n</body>\n</html>\n"
open(os.path.join(R, "index.html"), "w", encoding="utf-8").write(web)
open(os.path.join(R, "dist/app.check.js"), "w", encoding="utf-8").write(js)
print("ok:", len(t), "bytes")
