#!/bin/bash
# Uygulamayı Android taklitçisinde açar, ekran görüntüsü alır.
set -x
mkdir -p cikti
adb wait-for-device
adb shell 'echo "chrome --disable-fre --no-default-browser-check --no-first-run" > /data/local/tmp/chrome-command-line'
adb shell am set-debug-app --persistent com.android.chrome
adb shell dumpsys package com.android.chrome | grep versionName | head -1 | tee cikti/chrome.txt
adb install -r Filmpresso.apk | tee cikti/kurulum.txt
adb shell pm verify-app-links --re-verify com.filmpresso.app; sleep 15
adb shell pm get-app-links com.filmpresso.app | tee cikti/baglanti.txt
adb shell settings put global window_animation_scale 0
adb shell am start -W -n com.filmpresso.app/.LauncherActivity | tee cikti/acilis.txt
for i in 1 2 3; do sleep 1; adb exec-out screencap -p > cikti/acilis-$i.png; done
sleep 12; adb exec-out screencap -p > cikti/giris.png
adb shell dumpsys activity activities | grep -E "mResumedActivity|topResumedActivity|ResumedActivity" | head -5 | tee cikti/etkin.txt
# Google düğmesi Google'ın giriş sayfasını açıyor mu? (Giriş yapılmaz, yalnızca sayfaya bakılır.)
adb shell input tap 540 1848; sleep 14; adb exec-out screencap -p > cikti/google.png
adb shell input keyevent KEYCODE_BACK; sleep 5; adb exec-out screencap -p > cikti/geri.png
adb shell input keyevent KEYCODE_HOME; sleep 2
adb shell input swipe 500 1800 500 500 300; sleep 3; adb exec-out screencap -p > cikti/uygulamalar.png
adb logcat -d | grep -iE "filmpresso|digitalassetlinks|OriginVerifier|FATAL|AndroidRuntime" | tail -60 > cikti/gunluk.txt
true
