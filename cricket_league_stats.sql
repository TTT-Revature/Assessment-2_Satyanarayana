--1. Create the tables with a composite PK (match_id, player_id) on batting, CHECK runs >= 0 and 
--balls >= 0, CHECK team_a <> team_b, and a CHECK that winner is team_a, team_b or NULL. 
--Insert the data.
use cricket_league_statistics;

CREATE TABLE players(
    player_id INT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    team VARCHAR(10) NOT NULL,
    `role` VARCHAR(10) NOT NULL,
    CHECK (`role` IN ('BAT', 'ALL', 'BOWL'))
);

CREATE TABLE matches(
	match_id  INT PRIMARY KEY,
    match_date DATE NOT NULL,
    team_a VARCHAR(10) NOT NULL,
    team_B VARCHAR(10) NOT NULL,
    winner VARCHAR(10),
    CHECK (team_a!=team_b),
    CHECK (winner in (team_a,team_b,NULL))
);


CREATE TABLE batting (
	match_id INT NOT NULL,
    player_id INT NOT NULL,
    runs INT NOT NULL CHECK (runs >= 0),
    balls INT NOT NULL CHECK (balls >= 0),
    is_out TINYINT NOT NULL CHECK (is_out IN (0, 1)),
    PRIMARY KEY (match_id, player_id),
    FOREIGN KEY (match_id) REFERENCES matches(match_id),
    FOREIGN KEY (player_id) REFERENCES players(player_id)
);

INSERT INTO players VALUES
(1,'Rohan','CSK','BAT'),
(2,'Sameer','CSK','ALL'),
(3,'Tanmay','CSK','BOWL'),
(4,'Ujwal','MI','BAT'),
(5,'Varun','MI','ALL'),
(6,'Wasim','MI','BOWL'),
(7,'Yash','RCB','BAT'),
(8,'Zaid','RCB','ALL');

INSERT INTO matches VALUES
(1,'2026-11-05','CSK','MI','CSK'),
(2,'2026-11-12','MI','RCB','RCB'),
(3,'2026-11-19','RCB','CSK',NULL),
(4,'2026-11-26','CSK','MI','MI');

INSERT INTO batting VALUES
(1,1,78,52,1),
(1,2,34,20,0),
(1,4,45,38,1),
(1,5,61,40,1),
(1,6,4,6,1),
(2,4,12,15,1),
(2,5,88,55,0),
(2,7,101,64,0),
(2,8,23,18,1),
(3,7,0,3,1),
(3,8,45,30,0),
(3,1,22,25,0),
(3,3,5,9,1),
(4,1,9,12,1),
(4,2,56,33,1),
(4,4,72,49,1),
(4,5,30,14,0),
(4,6,0,1,1);


--2. For each player show innings, runs, batting average (runs / dismissals, using NULLIF so a 
--player who was never out shows 'NO DISMISSAL'), strike rate (runs x 100 / balls, 2 decimals), 
--and number of 50s and 100s. 
SELECT p.player_id,p.name,p.team,COUNT(b.match_id) AS innings, COALESCE(SUM(b.runs),0) AS runs,
    COALESCE(CAST(ROUND(SUM(b.runs) / NULLIF(SUM(b.is_out), 0), 2) AS CHAR),'NO DISMISSAL') AS batting_average,
    ROUND(100.0 * SUM(b.runs) / NULLIF(SUM(b.balls), 0), 2) AS strike_rate,
    SUM(CASE WHEN b.runs BETWEEN 50 AND 99 THEN 1 ELSE 0 END) AS fifties,
    SUM(CASE WHEN b.runs >= 100 THEN 1 ELSE 0 END) AS hundreds
FROM players AS p
LEFT JOIN batting AS b ON p.player_id=b.player_id
GROUP BY p.player_id,p.name,p.team
ORDER BY p.player_id;


-- 3: Top scorers for each match.
-- ROW_NUMBER provides a deterministic individual position.
-- RANK ignores player_id as a tie-breaker, so equal runs share rank 1.
WITH ranked AS (
    SELECT b.match_id,m.match_date,p.player_id,p.name,p.team,b.runs,ROW_NUMBER() 
    OVER ( PARTITION BY b.match_id ORDER BY b.runs DESC, b.player_id ) AS row_num,
        RANK() OVER ( PARTITION BY b.match_id ORDER BY b.runs DESC ) AS score_rank
    FROM batting AS b
    JOIN players AS p ON p.player_id = b.player_id
    JOIN matches AS m ON m.match_id = b.match_id
)
SELECT match_id, match_date, name, team, runs, row_num, score_rank
FROM ranked
WHERE score_rank = 1
ORDER BY match_id, row_num;


--4. Build the points table (played, won, lost, no result, points: win 2, no result 1) by turning team_a and 
--team_b into rows with UNION ALL inside a CTE. 
WITH team_matches AS (
    SELECT match_id, team_a AS team, winner FROM matches
    UNION ALL
    SELECT match_id, team_b AS team, winner FROM matches
)
SELECT
    team,COUNT(*) AS played,SUM(CASE WHEN winner=team THEN 1 ELSE 0 END) AS won,
    SUM(CASE WHEN winner IS NOT NULL AND winner!=team THEN 1 ELSE 0 END) AS lost,
    SUM(CASE WHEN winner IS NULL THEN 1 ELSE 0 END) AS no_result,
    SUM(CASE WHEN winner = team THEN 2 WHEN winner IS NULL THEN 1 ELSE 0 END) AS points
FROM team_matches
GROUP BY team
ORDER BY points DESC, team ASC;

--5.	Create a view vw_player_career with each player's totals. Then list players who scored more than 
-- their own team's average runs per innings in at least two matches (window AVG or correlated subquery).

--a. Create a view vw_player_career with each player's totals.
CREATE OR REPLACE VIEW vw_player_career AS
SELECT p.player_id,p.name,p.team,COUNT(b.match_id) AS innings,COALESCE(SUM(b.runs), 0) AS total_runs,
    COALESCE(SUM(b.balls), 0) AS total_balls,COALESCE(SUM(b.is_out), 0) AS dismissals,
    SUM(CASE WHEN b.is_out = 0 THEN 1 ELSE 0 END) AS not_outs,ROUND(SUM(b.runs) / NULLIF(SUM(b.is_out), 0), 2) AS batting_average,
    ROUND(100.0 * SUM(b.runs) / NULLIF(SUM(b.balls), 0), 2) AS strike_rate,
    SUM(CASE WHEN b.runs BETWEEN 50 AND 99 THEN 1 ELSE 0 END) AS fifties,
    SUM(CASE WHEN b.runs >= 100 THEN 1 ELSE 0 END) AS hundreds
FROM players AS p
LEFT JOIN batting AS b ON p.player_id = b.player_id
GROUP BY p.player_id, p.name, p.team;

SELECT * FROM vw_player_career ORDER BY player_id;

--b. list players who scored more than 
-- their own team's average runs per innings in at least two matches (window AVG or correlated subquery).
WITH innings_comparison AS (
    SELECT b.match_id,p.player_id,p.name,p.team,b.runs,AVG(b.runs) OVER (PARTITION BY b.match_id, p.team) AS team_avg_runs
    FROM batting AS b
    JOIN players AS p ON p.player_id=b.player_id
)
SELECT player_id,name,team,COUNT(DISTINCT match_id) AS matches_above_average FROM innings_comparison
WHERE runs>team_avg_runs
GROUP BY player_id,name,team
HAVING COUNT(DISTINCT match_id)>=2
ORDER BY matches_above_average DESC,player_id;
