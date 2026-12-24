"""Live scores for the S&F Football hub.

Reads this week's scoreboard from Fleaflicker's public API and saves it as
live.json on the "live" branch, which the hub reads. During NFL game windows it
keeps checking; the rest of the week it checks once and stops. Read-only.
"""
import datetime as dt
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
               "hs": num(hs.get("score")), "as": num(as_.get("score")),
               "hr": g.get("homeResult"), "ar": g.get("awayResult"), "final": bool(g.get("isFinalScore")),
               "kind": "final" if g.get("isChampionshipGame") else "third" if g.get("isThirdPlaceGame")
               else "consolation" if g.get("isConsolation") else "playoff" if g.get("isPlayoffs") else "reg"}
        if not row["final"]:
            row.update(hp=num(hs.get("projected")), ap=num(as_.get("projected")),
                       hl=int(hs.get("yetToPlay") or 0), al=int(as_.get("yetToPlay") or 0),
                       hd=int(hs.get("alreadyPlayed") or 0), ad=int(as_.get("alreadyPlayed") or 0))
        out.append(row)
    return out


def fetch(season, week):
    q = urllib.parse.urlencode({"sport": "NFL", "league_id": LEAGUE, "season": season, "scoring_period": week})
    req = urllib.request.Request(API + "FetchLeagueScoreboard?" + q, headers={
        "User-Agent": "sf-football-hub/1.0 (private league hub)", "Accept": "application/json"})
    with urllib.request.urlopen(req, timeout=30) as r:
        return parse(json.loads(r.read().decode()))


def done(games):
    return bool(games) and all(g["final"] for g in games)


def git(*a, **k):
    return subprocess.run(["git", *a], check=True, capture_output=True, text=True, **k).stdout.strip()


def load_live():
    try:
        git("fetch", "-q", "--depth=1", "origin", "live")
        return json.loads(git("show", "FETCH_HEAD:live.json"))
    except (subprocess.CalledProcessError, ValueError):
        return {}


def publish(doc):
    """One commit, replaced each time, so the branch never grows.

    GitHub keeps handing out a file for five minutes after it changes, so the same
    scores are also filed under a name for each coming half minute (t/<n>.json).
    The app asks for the current half minute and always gets a fresh copy.
    """
    blob = git("hash-object", "-w", "--stdin", input=json.dumps(doc, separators=(",", ":")))
    n = int(time.time()) // SLOT
    slots = git("mktree", input="".join(f"100644 blob {blob}\t{i}.json\n" for i in range(n - 10, n + SLOTS)))
    tree = git("mktree", input=f"100644 blob {blob}\tlive.json\n040000 tree {slots}\tt\n")
    git("push", "-q", "-f", "origin", git("commit-tree", tree, "-m", "Live scores") + ":refs/heads/live")


def main():
    seasons = json.load(open("data/seasons.json", encoding="utf-8"))
    season = max(int(y) for y in seasons)
    S = seasons[str(season)]
    if S["complete"]:
        print("season complete")
        return
    base = {w["week"]: w["games"] for w in S["weeks"]}
    live = load_live()
    known = {w["week"]: w["games"] for w in live.get("weeks", [])} if live.get("season") == season else {}
    known = {w: g for w, g in known.items() if not done(base.get(w))}
    start, fails, first = time.time(), 0, in_window(now())
    while True:
        week = 1
        while week <= LAST_WEEK and done(known.get(week) or base.get(week)):
            week += 1
        if week > LAST_WEEK:
            print("every week is final")
            return
        try:
            games, fails = fetch(season, week), 0
            if games and (first or games != known.get(week)):
                first = False
                known[week] = games
                publish({"at": now().isoformat(timespec="seconds"), "season": season,
                         "weeks": [{"week": w, "games": g} for w, g in sorted(known.items())]})
                print(now().isoformat(timespec="seconds"), "week", week, "saved", flush=True)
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
