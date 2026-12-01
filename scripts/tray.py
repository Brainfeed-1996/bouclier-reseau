# tray.py - System tray icon for Bouclier Reseau
try:
    import pystray
    from PIL import Image
    import webbrowser
    import threading
    import subprocess, sys, os

    def on_open(icon, item):
        webbrowser.open("http://localhost:5173")

    def on_quit(icon, item):
        icon.stop()

    img = Image.new("RGB", (64,64), color=(30,60,120))
    icon = pystray.Icon("Bouclier Reseau", img, "Bouclier Reseau", menu=pystray.Menu(
        pystray.MenuItem("Open", on_open),
        pystray.MenuItem("Quit", on_quit),
    ))
    icon.run()
except Exception as e:
    print("Tray unavailable:", e)
