from league_data import teams,results
from parseResult import parse_results
from buildTable import build_table
from buildFormGuide import build_form_guide, match_statistics

def sort_table(table):
    return sorted(table.items(),key=lambda item:(-item[1].points,-item[1].gd,-item[1].gf,item[0]),)

def print_table(standings):
    print("\nLEAGUE TABLE")
    print(f"{'Pos':>3}  {'Team':<19} {'P':>3} {'W':>3} {'D':>3} {'L':>3} "
          f"{'GF':>3} {'GA':>3} {'GD':>3} {'Pts':>4}")
    for position,(team,s) in enumerate(standings,start=1):
        print(f"{position:>3}  {team:<19} {s.played:>3} {s.won:>3} "
              f"{s.drawn:>3} {s.lost:>3} {s.gf:>3} {s.ga:>3} "
              f"{s.gd:>3} {s.points:>4}")

def main():
    valid,rejected = parse_results(results,teams)

    print("REJECTED RESULTS")
    for line,reason in rejected:
        print(f"{line} -> {reason}")
    print(f"\nAccepted: {len(valid)} | Rejected: {len(rejected)}")

    table=build_table(valid,teams)
    standings=sort_table(table)
    print_table(standings)

    form = build_form_guide(valid, teams)
    print("\nFORM GUIDE (oldest to newest)")
    print(f"{'Team':<19} {'Last 3':<9} {'Longest unbeaten run'}")
    for team, _ in standings:
        recent, unbeaten = form[team]
        print(f"{team:<19} {recent:<9} {unbeaten}")
    
    highest, clean_leaders, most, average = match_statistics(valid, teams)
    print("\nMATCH STATISTICS")
    if highest:
        for day, home, hg, away, ag in highest:
            print(f"Highest-scoring match: {day} | {home} {hg}-{ag} {away} ({hg + ag} goals)")
    else:
        print("Highest-scoring match: None")
    print(f"Most clean sheets: {', '.join(clean_leaders) or 'None'} ({most})")
    print(f"Average goals per match: {average:.2f}")

if __name__ == "__main__":
    main()