import re
from datetime import date
from dataclasses import dataclass
from league_data import teams, results
from parseResult import parse_results
from buildTable import build_table


def sort_table(table):
    return sorted(table.items(),key=lambda item:(-item[1].points,-item[1].gd,-item[1].gf,item[0]),)

def print_table(standings):
    print("\nLEAGUE TABLE")
    print(f"{'Pos':>3}  {'Team':<19} {'P':>3} {'W':>3} {'D':>3} {'L':>3} "
          f"{'GF':>3} {'GA':>3} {'GD':>3} {'Pts':>4}")
    for position, (team, s) in enumerate(standings, start=1):
        print(f"{position:>3}  {team:<19} {s.played:>3} {s.won:>3} "
              f"{s.drawn:>3} {s.lost:>3} {s.gf:>3} {s.ga:>3} "
              f"{s.gd:>3} {s.points:>4}")

def main():
    valid, rejected = parse_results(results, teams)

    print("REJECTED RESULTS")
    for line,reason in rejected:
        print(f"{line} -> {reason}")
    print(f"\nAccepted: {len(valid)} | Rejected: {len(rejected)}")

    table = build_table(valid, teams)
    standings = sort_table(table)
    print_table(standings)

if __name__ == "__main__":
    main()