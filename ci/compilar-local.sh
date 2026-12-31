#!/bin/bash
# Compila WiXis en el Mac sin pasar por GitHub.
# Uso:  cd <carpeta del proyecto>  &&  bash ci/compilar-local.sh
set -u
cd "$(dirname "$0")/.." || exit 1
mkdir -p ci
echo "== compilando la app del Mac =="
xcodebuild -project WiXis.xcodeproj -scheme WiXis -configuration Debug \
  -destination 'platform=macOS' -derivedDataPath build \
  CODE_SIGNING_ALLOWED=NO CODE_SIGN_IDENTITY="" CODE_SIGNING_REQUIRED=NO \
  build > mac.log 2>&1
MAC=$?
echo "== compilando la app del iPhone =="
xcodebuild -project WiXis.xcodeproj -scheme WiXisPhone -configuration Debug \
  -destination 'generic/platform=iOS Simulator' -derivedDataPath build-ios \
  CODE_SIGNING_ALLOWED=NO CODE_SIGN_IDENTITY="" CODE_SIGNING_REQUIRED=NO \
  build > ios.log 2>&1
IOS=$?
{
  echo "fecha: $(date '+%Y-%m-%d %H:%M:%S %Z')"
  echo "mac: $([ $MAC -eq 0 ] && echo success || echo failure)"
  echo "ios: $([ $IOS -eq 0 ] && echo success || echo failure)"
  echo "errores-mac: $(grep -c 'error:' mac.log 2>/dev/null || echo 0)"
  echo "errores-ios: $(grep -c 'error:' ios.log 2>/dev/null || echo 0)"
  echo "---- ERRORES ----"
  grep -h 'error:' mac.log ios.log 2>/dev/null | sed 's|.*/app2/||' | sort -u | head -150
  echo "---- AVISOS ----"
  grep -h 'warning:' mac.log ios.log 2>/dev/null | sed 's|.*/app2/||' | sort -u | head -80
} > ci/ultimo-build.txt
cat ci/ultimo-build.txt
if [ $MAC -eq 0 ]; then
  APP="build/Build/Products/Debug/WiXis.app"
  open "$APP" 2>/dev/null
  sleep 7
  screencapture -x -o ci/ultima-captura.png 2>/dev/null || echo "captura: fallo (hace falta permiso de grabacion de pantalla)"
  echo "captura: $(pwd)/ci/ultima-captura.png"
fi
