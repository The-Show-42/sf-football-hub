"""Live scores for the S&F Football hub.

Reads this week's scoreboard from Fleaflicker's public API and saves it as
live.json on the "live" branch, which the hub reads. During NFL game windows it
keeps checking; the rest of the week it checks once and stops. Read-only.
box.json holds every matchup's lineups with each player's points.
"""
import datetime as dt
import gzip
import json
import os
import subprocess
import sys
import time
import urllib.parse
import urllib.request
from zoneinfo import ZoneInfo

API = os.environ.get("FLEA_API", "https://www.fleaflicker.com/api/")
LEAGUE = 168980
FAST, SLOW = int(os.environ.get("FAST", 60)), int(os.environ.get("SLOW", 600))
MAX_RUN = int(os.environ.get("MAX_RUN", 5 * 3600 + 1200))
LAST_WEEK = 17
PAUSE = float(os.environ.get("PAUSE", 1))
SLOT, SLOTS = 30, 960   # half-minute names, eight hours ahead
ET = ZoneInfo("America/New_York")


def now():
    return dt.datetime.now(dt.timezone.utc)


def in_window(t):
    """Game days run Wednesday to Monday, noon ET (9 am Sunday) to 2 am."""
    e = t.astimezone(ET) - dt.timedelta(hours=2)   # so 1 am counts as the night before
    if e.month not in (9, 10, 11, 12, 1) or e.weekday() == 1:
        return False
    return e.hour >= (7 if e.weekday() == 6 else 10)


def num(x):
    try:
        return round(float((x or {}).get("value") or 0), 2)
    except (TypeError, ValueError):
        return 0


def parse(board):
    out = []
    for g in board.get("games") or []:
        hs, as_ = g.get("homeScore") or {}, g.get("awayScore") or {}
        row = {"h": (g.get("home") or {}).get("id"), "a": (g.get("away") or {}).get("id"),
               "id": str(g.get("id") or ""), "hs": num(hs.get("score")), "as": num(as_.get("score")),
               "hr": g.get("homeResult"), "ar": g.get("awayResult"), "final": bool(g.get("isFinalScore")),
               "kind": "final" if g.get("isChampionshipGame") else "third" if g.get("isThirdPlaceGame")
               else "consolation" if g.get("isConsolation") else "playoff" if g.get("isPlayoffs") else "reg"}
        if not row["final"]:
            row.update(hp=num(hs.get("projected")), ap=num(as_.get("projected")),
                       hl=int(hs.get("yetToPlay") or 0), al=int(as_.get("yetToPlay") or 0),
                       hd=int(hs.get("alreadyPlayed") or 0), ad=int(as_.get("alreadyPlayed") or 0))
            if hs.get("isWinProbabilitySet"):
                row["fw"] = round(float(hs.get("winProbability") or 0), 2)   # Fleaflicker's chance for the home team
        out.append(row)
    return out


def get(name, **q):
    req = urllib.request.Request(f"{API}{name}?" + urllib.parse.urlencode({"sport": "NFL", "league_id": LEAGUE, **q}), headers={
        "User-Agent": "sf-football-hub/1.0 (private league hub)", "Accept": "application/json", "Accept-Encoding": "gzip"})
    with urllib.request.urlopen(req, timeout=30) as r:
        body = r.read()
        return json.loads(gzip.decompress(body) if r.headers.get("Content-Encoding") == "gzip" else body)


def fetch(season, week):
    return parse(get("FetchLeagueScoreboard", season=season, scoring_period=week))


STATS = {"Passing Yard": "pass yds", "Rushing Yard": "rush yds", "Receiving Yard": "rec yds", "Offensive + Special Teams TD": "TD",
         "Touchdown": "TD", "Solo Tackle": "solo", "Sack": "sack", "Interception": "INT"}


def statline(rows):
    out = []
    for r in rows or []:
        what, shown = (r.get("category") or {}).get("nameSingular"), (r.get("value") or {}).get("formatted") or ""
        if "/" in shown and what == "Target % Caught":
            out.append(shown.split("/")[0] + " rec")
        elif "/" in shown and what in ("FG Percentage", "XP Percentage"):
            out.append(f"{shown} {what[:2]}")
        name, v = STATS.get((r.get("category") or {}).get("nameSingular")), r.get("value") or {}
        if name and v.get("value"):
            out.append(f"{v.get('formatted')} {name}")
    return ", ".join(out)


def player(slot, group, p):
    """One lineup spot: [group, slot, id, name, position, team, points, projection, state, game, kickoff, injury, stats]."""
    if not p:
        return [group, slot]
    x = p["proPlayer"]
    games = [r.get("game") for r in p.get("requestedGames") or [] if r.get("game")]
    g, state, line, kick = games[0] if games else None, 0, "Bye", 0
    if g:
        aw, ho = (g.get("away") or {}).get("abbreviation"), (g.get("home") or {}).get("abbreviation")
        st, kick = g.get("status") or "", int(g.get("startTimeEpochMilli") or 0) // 1000
        state = 2 if st.startswith("FINAL") else 1 if st and time.time() > kick else 0   # no status until kickoff
        line = f"{aw} {g.get('awayScore') or 0}, {ho} {g.get('homeScore') or 0}" if state else f"{aw} at {ho}"
    act, proj = p.get("viewingActualPoints"), p.get("viewingProjectedPoints")
    stats = statline(p.get("viewingActualStats")) if state else ""
    return [group, slot, x.get("id"), x.get("nameFull"), x.get("position"), x.get("proTeamAbbreviation"),
            num(act) if act else None, num(proj) if proj else None, state, line, kick,
            (x.get("injury") or {}).get("typeAbbreviaition") or "", stats]


def box(game_id, week):
    d, out = get("FetchLeagueBoxscore", fantasy_game_id=game_id, scoring_period=week), {"a": [], "h": []}
    for l in d.get("lineups") or []:
        group = {"START": "S", "INJURED": "I"}.get(l.get("group"), "B")
        for s in l.get("slots") or []:
            for k, side in (("a", "away"), ("h", "home")):
                if s.get(side) or group == "S":
                    out[k].append(player((s.get("position") or {}).get("label") or "", group, s.get(side)))
    return out


def done(games):
    return bool(games) and all(g["final"] for g in games)


def git(*a, **k):
    return subprocess.run(["git", *a], check=True, capture_output=True, text=True, **k).stdout.strip()


def load(name):
    try:
        git("fetch", "-q", "--depth=1", "origin", "live")
        return json.loads(git("show", "FETCH_HEAD:" + name))
    except (subprocess.CalledProcessError, ValueError):
        return {}


def publish(docs):
    """One commit, replaced each time, so the branch never grows.

    GitHub keeps handing out a file for five minutes after it changes, so the same
    data is also filed under a name for each coming half minute (t/<n>.json for
    scores, b/<n>.json for lineups). The app asks for the current half minute and
    always gets a fresh copy.
    """
    n, top = int(time.time()) // SLOT, ""
    for name, folder, doc in docs:
        blob = git("hash-object", "-w", "--stdin", input=json.dumps(doc, ensure_ascii=False, separators=(",", ":")))
        slots = git("mktree", input="".join(f"100644 blob {blob}\t{i}.json\n" for i in range(n - 10, n + SLOTS)))
        top += f"100644 blob {blob}\t{name}\n040000 tree {slots}\t{folder}\n"
    git("push", "-q", "-f", "origin", git("commit-tree", git("mktree", input=top), "-m", "Live scores") + ":refs/heads/live")


def lineups(season, week, games, before, boxes, read):
    """Reads a matchup's box score when its score moved, and every ten minutes in between. True if anything changed."""
    if boxes.get("week") != week:
        boxes.clear()
        boxes.update(season=season, week=week, games={})
    old, fresh = {g.get("id"): g for g in before}, False
    for g in games:
        i, live = g["id"], in_window(now())
        due = i not in boxes["games"] or g != old.get(i) or (live and time.time() - read.get(i, 0) > 600)
        if not i or not due:
            continue
        try:
            b = box(i, week)
            read[i] = time.time()
            if b != boxes["games"].get(i):
                boxes["games"][i], fresh = b, True
            time.sleep(PAUSE)
        except Exception as e:  # scores matter most; lineups can wait for the next look
            print("lineup skipped:", repr(e)[:160], flush=True)
    return fresh


def main():
    seasons = json.load(open("data/seasons.json", encoding="utf-8"))
    season = max(int(y) for y in seasons)
    S = seasons[str(season)]
    if S["complete"]:
        print("season complete")
        return
    base = {w["week"]: w["games"] for w in S["weeks"]}
    live, boxes = load("live.json"), load("box.json")
    known = {w["week"]: w["games"] for w in live.get("weeks", [])} if live.get("season") == season else {}
    known = {w: g for w, g in known.items() if not done(base.get(w))}
    if boxes.get("season") != season:
        boxes = {}
    start, fails, first, read = time.time(), 0, in_window(now()), {}
    while True:
        week = 1
        while week <= LAST_WEEK and done(known.get(week) or base.get(week)):
            week += 1
        if week > LAST_WEEK:
            print("every week is final")
            return
        try:
            games, fails = fetch(season, week), 0
            changed = bool(games) and games != known.get(week)
            fresh = lineups(season, week, games, known.get(week) or [], boxes, read)
            if games and (first or changed or fresh):
                first, known[week], stamp = False, games, now().isoformat(timespec="seconds")
                publish([("live.json", "t", {"at": stamp, "season": season, "weeks": [{"week": w, "games": g} for w, g in sorted(known.items())]}),
                         ("box.json", "b", {**boxes, "at": stamp})])
                print(stamp, "week", week, "saved", flush=True)
                if done(games):
                    continue
        except Exception as e:  # keep the last good scores and try again later
            fails += 1
            print("skipped:", repr(e)[:200], flush=True)
            if fails >= 6:
                sys.exit(1)
        if not in_window(now()) or time.time() - start > MAX_RUN:
            return
        time.sleep(SLOW if fails else FAST)   # every minute; back off if Fleaflicker refuses


if __name__ == "__main__":
    main()
