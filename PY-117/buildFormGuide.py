def build_form_guide(matches, league_teams):
    """Return each team's last three results and longest W/D streak."""
    history = {team: [] for team in league_teams}

    for _,home,hg,away,ag in sorted(matches, key=lambda m: m[0]):
        if hg>ag:
            home_result, away_result="W","L"
        elif hg<ag:
            home_result,away_result="L","W"
        else:
            home_result=away_result="D"

        history[home].append(home_result)
        history[away].append(away_result)

    form = {}
    for team,outcomes in history.items():
        longest=current = 0
        for outcome in outcomes:
            if outcome == "L":
                current = 0
            else:
                current += 1
                longest = max(longest, current)

        form[team] = (" ".join(outcomes[-3:]) or "-", longest)

    return form

def match_statistics(matches, league_teams):
    """Return all ties for highest goals and most clean sheets, plus average."""
    if not matches:
        return [], [], 0, 0.0

    max_goals = max(m[2] + m[4] for m in matches)
    highest = [m for m in matches if m[2] + m[4] == max_goals]

    clean_sheets = dict.fromkeys(league_teams, 0)
    total_goals = 0
    for _, home, hg, away, ag in matches:
        total_goals += hg + ag
        if ag == 0:
            clean_sheets[home] += 1
        if hg == 0:
            clean_sheets[away] += 1

    most = max(clean_sheets.values())
    # A zero maximum means no team recorded a clean sheet.
    leaders = sorted(t for t, count in clean_sheets.items() if count == most) if most else []
    return highest, leaders, most, total_goals / len(matches)
