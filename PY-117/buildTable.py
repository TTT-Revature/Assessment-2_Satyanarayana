from dataclasses import dataclass

@dataclass
class TeamStats:
    played: int=0
    won: int=0
    drawn: int=0
    lost: int=0
    gf: int=0
    ga: int=0
    gd: int=0
    points: int=0


def build_table(matches,league_teams):
    table={team:TeamStats() for team in league_teams}
    for _,home,hg,away,ag in matches:
        h,a = table[home],table[away]
        h.played+=1
        a.played+=1
        h.gf+=hg
        h.ga+=ag
        a.gf+=ag
        a.ga+=hg

        if hg>ag:
            h.won+=1
            a.lost+=1
            h.points+=3
        elif hg<ag:
            a.won+=1
            h.lost+=1
            a.points+=3
        else:
            h.drawn+=1
            a.drawn+=1
            h.points+=1
            a.points+=1

    for stats in table.values():
        stats.gd=stats.gf-stats.ga

    return table
