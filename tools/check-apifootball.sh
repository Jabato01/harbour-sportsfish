#!/bin/sh
# Comprueba qué ofrece de verdad el plan de API-Football asociado a una clave.
# Uso: guarda tu clave en ./.apifootball-key (está en .gitignore) y ejecuta:
#   sh tools/check-apifootball.sh
# Gasta unas 12 peticiones del cupo diario.

cd "$(dirname "$0")/.." || exit 1
KEY="${APIFOOTBALL_KEY:-$(cat .apifootball-key 2>/dev/null | tr -d '[:space:]')}"
[ -z "$KEY" ] && { echo "Falta la clave: crea .apifootball-key"; exit 1; }

BASE="https://v3.football.api-sports.io"
OUT="$(mktemp -d)"
# The key goes through curl's config on stdin, not the command line (visible in `ps`).
get() { sleep 7; printf 'header = "x-apisports-key: %s"\n' "$KEY" | curl -s -K - "$BASE/$1" > "$OUT/$2.json"; }

py() { python3 -I -c "$1" "$OUT"; }

echo "== Plan y cupo"; get status status
py 'import json,sys;d=json.load(open(sys.argv[1]+"/status.json"));r=d.get("response") or {};print(json.dumps({"plan":r.get("subscription"),"requests":r.get("requests"),"errors":d.get("errors")},ensure_ascii=False))'

echo "== Ligas de España"; get "leagues?country=Spain" spain
echo "== Europa League";   get "leagues?search=europa%20league" uel
py '
import json,sys
for f in ("spain","uel"):
    d=json.load(open(sys.argv[1]+"/"+f+".json"))
    if d.get("errors"): print(f, d["errors"])
    for x in d.get("response",[]):
        l=x["league"]
        if l["type"]!="League" and "Europa" not in l["name"] and "Champions" not in l["name"]: continue
        cur=[s for s in x["seasons"] if s.get("current")]
        s=cur[0] if cur else x["seasons"][-1]
        c=s.get("coverage",{})
        print(l["id"], l["name"], "| temporada", s["year"], "| clasif:", c.get("standings"), "| jugadores:", c.get("players"),
              "| eventos:", (c.get("fixtures") or {}).get("events"))
'

# ¿El plan gratuito permite la temporada actual? Probamos 2026 (temporada 2026-27).
for id in 140 141 435 875 3; do
  echo "== Clasificación liga $id, temporada 2026"; get "standings?league=$id&season=2026" "st$id"
  py "import json,sys;d=json.load(open(sys.argv[1]+'/st$id.json'));r=d.get('response') or [];
print('errores:',d.get('errors') or '-');
g=r[0]['league']['standings'] if r else [];print('grupos:',len(g),'| equipos:',[len(x) for x in g])"
done

echo "== Plantilla del Betis (equipo 543)"; get "players/squads?team=543" squad
py 'import json,sys;d=json.load(open(sys.argv[1]+"/squad.json"));r=d.get("response") or [];print("errores:",d.get("errors") or "-","| jugadores:",len(r[0]["players"]) if r else 0)'
echo "== Entrenador del Betis";      get "coachs?team=543" coach
py 'import json,sys;d=json.load(open(sys.argv[1]+"/coach.json"));print("errores:",d.get("errors") or "-","| resultados:",d.get("results"))'

echo "== Plan y cupo tras la prueba"; get status status2
py 'import json,sys;d=json.load(open(sys.argv[1]+"/status2.json"));print((d.get("response") or {}).get("requests"))'
rm -rf "$OUT"
