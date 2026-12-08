"""Add an approved YouTube video to My Videos.

    python3 tools/add_video.py "https://www.youtube.com/watch?v=XXXXXXXXXXX" "Wheels on the Bus"
    python3 tools/add_video.py --remove XXXXXXXXXXX
    python3 tools/add_video.py --list
"""
import json
import re
import sys
from pathlib import Path

DATA = Path(__file__).resolve().parent.parent / "data" / "videos.json"
ID_RE = re.compile(r"(?:v=|youtu\.be/|/shorts/|/embed/|/live/)([\w-]{11})")


def video_id(text):
    text = text.strip()
    if re.fullmatch(r"[\w-]{11}", text):
        return text
    m = ID_RE.search(text)
    if not m:
        sys.exit(f"Could not find a YouTube video id in: {text}")
    return m.group(1)


def main(argv):
    data = json.loads(DATA.read_text(encoding="utf-8"))
    videos = data.setdefault("videos", [])
    if not argv or argv[0] in ("-h", "--help"):
        print(__doc__)
        return
    if argv[0] == "--list":
        for v in videos:
            print(f"{v['id']}  {v.get('title', '')}")
        print(f"{len(videos)} video(s)")
        return
    if argv[0] == "--remove":
        vid = video_id(argv[1])
        data["videos"] = [v for v in videos if v["id"] != vid]
        print("removed" if len(data["videos"]) < len(videos) else "not found", vid)
    else:
        if len(argv) < 2:
            sys.exit('Give a title too, e.g. add_video.py <link> "Wheels on the Bus"')
        vid, title = video_id(argv[0]), argv[1].strip()
        if any(v["id"] == vid for v in videos):
            sys.exit(f"Already in the list: {vid}")
        videos.append({"id": vid, "title": title})
        print(f"added {vid}  {title}")
    DATA.write_text(json.dumps(data, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")


if __name__ == "__main__":
    main(sys.argv[1:])
