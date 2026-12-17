import re
from datetime import date

def parse_results(lines, league_teams):
    pattern=re.compile(
        r"^(\d{4}-\d{2}-\d{2})\s*\|\s*(.+?)\s+"
        r"([0-9]+)\s*-\s*([0-9]+)\s+(.+?)\s*$"
    )
    known=set(league_teams)
    seen=set()
    valid=[]
    rejected=[]

    for line in lines:
        match=pattern.fullmatch(line.strip())
        if not match:
            rejected.append((line,"Invalid result or score"))
            continue

        date_text,home,hg,ag,away=match.groups()
        home,away=home.strip(),away.strip()
        match_date=date.fromisoformat(date_text)
        unknown=sorted({home,away}-known)
        if unknown:
            rejected.append((line,"Unknown team: "+", ".join(unknown)))
            continue
        if home==away:
            rejected.append((line,"A team cannot play itself"))
            continue

        record=(match_date,home,int(hg),away,int(ag))
        if record in seen:
            rejected.append((line,"Duplicate result"))
            continue

        seen.add(record)
        valid.append(record)

    valid.sort(key=lambda record:record[0])
    return valid, rejected
