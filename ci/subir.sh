#!/bin/bash
# Sube este proyecto al repositorio publico yaxforai-dev/WiXis.
# Se prepara una vez:  echo "TU_TOKEN" > ~/.wixis-token && chmod 600 ~/.wixis-token
# Se usa:              bash ci/subir.sh "b76"
set -u
cd "$(dirname "$0")/.." || exit 1
TOKEN_FILE="$HOME/.wixis-token"
if [ ! -f "$TOKEN_FILE" ]; then
  echo "Falta $TOKEN_FILE con el token de GitHub."; exit 1
fi
TOKEN=$(tr -d ' \n\r' < "$TOKEN_FILE")
if [ -z "$TOKEN" ]; then echo "El token esta vacio."; exit 1; fi
MSG="${1:-build}"
REPO="yaxforai-dev/WiXis"
tmp=$(mktemp -d)
echo "== copiando el proyecto (sin config.json ni builds) =="
if git clone -q "https://x-access-token:${TOKEN}@github.com/${REPO}.git" "$tmp" 2>/dev/null; then
  echo "   repositorio existente"
else
  echo "   el repositorio esta vacio o no existe: se crea la primera version"
  rm -rf "$tmp"; mkdir -p "$tmp"; cd "$tmp"; git init -q
  git remote add origin "https://x-access-token:${TOKEN}@github.com/${REPO}.git"
  cd - >/dev/null
fi
tar -cf - \
  --exclude=.git --exclude=server/config.json --exclude=build --exclude=build-ios \
  --exclude=DerivedData --exclude='*.log' --exclude=__pycache__ --exclude=.DS_Store \
  . 2>/dev/null | (cd "$tmp" && tar -xf - 2>/dev/null)
cd "$tmp" || exit 1
git add -A
if git -c user.name="Yitxhak" -c user.email="yax@wixis.local" commit -q -m "$MSG" 2>/dev/null; then
  echo "== subiendo =="
  git push -q origin HEAD:main 2>&1 | sed "s/${TOKEN}/***/g"
  echo "hecho: https://github.com/${REPO}"
else
  echo "no habia cambios que subir"
fi
cd /; rm -rf "$tmp"
