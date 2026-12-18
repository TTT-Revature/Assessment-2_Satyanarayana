//Inserting players data
db.players.insertMany([
    {_id: "P1", name: "Rohan",  team: "CSK", role: "BAT",  credits: 9.5, points: [82, 30, 12]},
    {_id: "P2", name: "Sameer", team: "CSK", role: "ALL",  credits: 9.0, points: [55, 0, 74]},
    {_id: "P3", name: "Tanmay", team: "CSK", role: "BOWL", credits: 8.0, points: [40, 18, 25]},
    {_id: "P4", name: "Ujwal",  team: "MI",  role: "BAT",  credits: 9.0, points: [50, 20, 78]},
    {_id: "P5", name: "Varun",  team: "MI",  role: "ALL",  credits: 9.5, points: [70, 110, 44]},
    {_id: "P6", name: "Wasim",  team: "MI",  role: "BOWL", credits: 8.5, points: [35, 60, 10]},
    {_id: "P7", name: "Yash",   team: "RCB", role: "BAT",  credits: 10.0, points: [130, 4]},
    {_id: "P8", name: "Zaid",   team: "RCB", role: "ALL",  credits: 8.5, points: []}
]);

//Output:
{
  acknowledged: true,
  insertedIds: {
    '0': 'P1',
    '1': 'P2',
    '2': 'P3',
    '3': 'P4',
    '4': 'P5',
    '5': 'P6',
    '6': 'P7',
    '7': 'P8'
  }
}

//Inserting fantasy teams data 
db.fantasy_teams.insertMany([
    {_id: "F1", owner: "kavya", players: ["P1", "P2", "P4", "P7", "P8"], captain: "P7"},
    {_id: "F2", owner: "manoj", players: ["P3", "P5", "P6", "P7", "P2"], captain: "P5"},
    {_id: "F3", owner: "nila",  players: ["P1", "P4", "P5", "P7", "P9"], captain: "P1"},
    {_id: "F4", owner: "omar",  players: ["P2", "P2", "P5", "P6", "P3"], captain: "P6"}
])

//Output
{
  acknowledged: true,
  insertedIds: {
    '0': 'F1',
    '1': 'F2',
    '2': 'F3',
    '3': 'F4'
  }
}

//1a. Find all-rounders whose total points exceed 100 
// ($expr with $sum on the points array) and 

db.players.find(
    {role: "ALL", $expr: {$gt: [{$sum: "$points"}, 100]}},
    {_id: 1, name: 1, points: 1, totalPoints: {$sum: "$points"}}
).sort({_id: 1}).toArray()

//Output:
[
  { _id: 'P2', name: 'Sameer', points: [ 55, 0, 74 ], totalPoints: 129 },
  { _id: 'P5', name: 'Varun', points: [ 70, 110, 44 ], totalPoints: 224 }
]

//1b. players with no points yet.
db.players.find(
    {points: {$size: 0}},
    {_id: 1, name: 1, points: 1}
).sort({_id: 1}).toArray()

//Output:
[ { _id: 'P8', name: 'Zaid', points: [] } ]


//2.	Validation aggregation: for every fantasy team, report the rules it breaks: duplicate players 
// ($setUnion and $size), unknown players ($lookup and compare counts), total credits above 45, more than 
// 2 players from one real team, captain not in the team.
db.fantasy_teams.aggregate([
    {
        $lookup: {
            from: "players",
            localField: "players",
            foreignField: "_id",
            as: "playerDetails"
        }
    },
    {
        $set: {
            uniqueIDs: {
                $setUnion: ["$players", []]
            },
            selectionCount: {
                $size: "$players"
            },
            matchedCount: {
                $size: "$playerDetails"
            },
            selectedPlayers: {
                $reduce: {
                    input: "$players",
                    initialValue: [],
                    in: {
                        $concatArrays: [
                            "$$value",
                            {
                                $filter: {
                                    input: "$playerDetails",
                                    as: "p",
                                    cond: {
                                        $eq: ["$$p._id", "$$this"]
                                    }
                                }
                            }
                        ]
                    }
                }
            }
        }
    },
    {
        $set: {
            uniqueCount: {
                $size: "$uniqueIDs"
            },
            unknownIDs: {
                $setDifference: [
                    "$uniqueIDs",
                    "$playerDetails._id"
                ]
            },
            totalCredits: {
                $sum: "$selectedPlayers.credits"
            },
            realTeams: {
                $setUnion: ["$selectedPlayers.team", []]
            }
        }
    },
    {
        $set: {
            overTeamLimit: {
                $filter: {
                    input: "$realTeams",
                    as: "realTeam",
                    cond: {
                        $gt: [
                            {
                                $size: {
                                    $filter: {
                                        input: "$selectedPlayers",
                                        as: "p",
                                        cond: {
                                            $eq: [
                                                "$$p.team",
                                                "$$realTeam"
                                            ]
                                        }
                                    }
                                }
                            },
                            2
                        ]
                    }
                }
            }
        }
    },
    {
        $set: {
            violations: {
                $concatArrays: [
                    {
                        $cond: [
                            {$ne: ["$selectionCount", 5]},
                            ["Must select exactly 5 player slots"],
                            []
                        ]
                    },
                    {
                        $cond: [
                            {$ne: ["$selectionCount", "$uniqueCount"]},
                            ["Duplicate players"],
                            []
                        ]
                    },
                    {
                        $cond: [
                            {$ne: ["$uniqueCount", "$matchedCount"]},
                            ["Unknown players"],
                            []
                        ]
                    },
                    {
                        $cond: [
                            {$gt: ["$totalCredits", 45]},
                            ["Total credits above 45"],
                            []
                        ]
                    },
                    {
                        $cond: [
                            {$gt: [{$size: "$overTeamLimit"}, 0]},
                            ["More than 2 players from one real team"],
                            []
                        ]
                    },
                    {
                        $cond: [
                            {$in: ["$captain", "$players"]},
                            [],
                            ["Captain not in team"]
                        ]
                    }
                ]
            }
        }
    },
    {
        $set: {
            valid: {
                $eq: [{$size: "$violations"}, 0]
            }
        }
    },
    {
        $project: {
            _id: 1,
            owner: 1,
            selectionCount: 1,
            uniqueCount: 1,
            matchedCount: 1,
            unknownIDs: 1,
            totalCredits: 1,
            overTeamLimit: 1,
            violations: 1,
            valid: 1
        }
    },
    {
        $sort: {
            _id: 1
        }
    }
]).toArray()

//Output:
[
  {
    _id: 'F1',
    owner: 'kavya',
    selectionCount: 5,
    matchedCount: 5,
    uniqueCount: 5,
    unknownIDs: [],
    totalCredits: 46,
    overTeamLimit: [],
    violations: [ 'Total credits above 45' ],
    valid: false
  },
  {
    _id: 'F2',
    owner: 'manoj',
    selectionCount: 5,
    matchedCount: 5,
    uniqueCount: 5,
    unknownIDs: [],
    totalCredits: 45,
    overTeamLimit: [],
    violations: [],
    valid: true
  },
  {
    _id: 'F3',
    owner: 'nila',
    selectionCount: 5,
    matchedCount: 4,
    uniqueCount: 5,
    unknownIDs: [ 'P9' ],
    totalCredits: 38,
    overTeamLimit: [],
    violations: [ 'Unknown players' ],
    valid: false
  },
  {
    _id: 'F4',
    owner: 'omar',
    selectionCount: 5,
    matchedCount: 4,
    uniqueCount: 4,
    unknownIDs: [],
    totalCredits: 44,
    overTeamLimit: [ 'CSK' ],
    violations: [ 'Duplicate players', 'More than 2 players from one real team' ],
    valid: false
  }
]

//3.	For valid teams, compute the fantasy score as the sum of each player's total points with the 
// captain's doubled, and show a leaderboard sorted by score.
db.fantasy_teams.aggregate([
    {
        $lookup: {
            from: "players",
            localField: "players",
            foreignField: "_id",
            as: "playerDetails"
        }
    },
    {
        $set: {
            uniqueIDs: {
                $setUnion: ["$players", []]
            },
            selectionCount: {
                $size: "$players"
            },
            matchedCount: {
                $size: "$playerDetails"
            },
            selectedPlayers: {
                $reduce: {
                    input: "$players",
                    initialValue: [],
                    in: {
                        $concatArrays: [
                            "$$value",
                            {
                                $filter: {
                                    input: "$playerDetails",
                                    as: "p",
                                    cond: {
                                        $eq: ["$$p._id", "$$this"]
                                    }
                                }
                            }
                        ]
                    }
                }
            }
        }
    },
    {
        $set: {
            uniqueCount: {
                $size: "$uniqueIDs"
            },
            unknownIDs: {
                $setDifference: [
                    "$uniqueIDs",
                    "$playerDetails._id"
                ]
            },
            totalCredits: {
                $sum: "$selectedPlayers.credits"
            },
            realTeams: {
                $setUnion: ["$selectedPlayers.team", []]
            }
        }
    },
    {
        $set: {
            overTeamLimit: {
                $filter: {
                    input: "$realTeams",
                    as: "realTeam",
                    cond: {
                        $gt: [
                            {
                                $size: {
                                    $filter: {
                                        input: "$selectedPlayers",
                                        as: "p",
                                        cond: {
                                            $eq: [
                                                "$$p.team",
                                                "$$realTeam"
                                            ]
                                        }
                                    }
                                }
                            },
                            2
                        ]
                    }
                }
            }
        }
    },
    {
        $set: {
            violations: {
                $concatArrays: [
                    {
                        $cond: [
                            {$ne: ["$selectionCount", 5]},
                            ["Must select exactly 5 player slots"],
                            []
                        ]
                    },
                    {
                        $cond: [
                            {$ne: ["$selectionCount", "$uniqueCount"]},
                            ["Duplicate players"],
                            []
                        ]
                    },
                    {
                        $cond: [
                            {$ne: ["$uniqueCount", "$matchedCount"]},
                            ["Unknown players"],
                            []
                        ]
                    },
                    {
                        $cond: [
                            {$gt: ["$totalCredits", 45]},
                            ["Total credits above 45"],
                            []
                        ]
                    },
                    {
                        $cond: [
                            {$gt: [{$size: "$overTeamLimit"}, 0]},
                            ["More than 2 players from one real team"],
                            []
                        ]
                    },
                    {
                        $cond: [
                            {$in: ["$captain", "$players"]},
                            [],
                            ["Captain not in team"]
                        ]
                    }
                ]
            }
        }
    },
    {
        $set: {
            valid: {
                $eq: [{$size: "$violations"}, 0]
            }
        }
    },
    {
        $match: {
            valid: true
        }
    },
    {
        $set: {
            score: {
                $sum: {
                    $map: {
                        input: "$selectedPlayers",
                        as: "p",
                        in: {
                            $multiply: [
                                {
                                    $sum: "$$p.points"
                                },
                                {
                                    $cond: [
                                        {$eq: ["$$p._id", "$captain"]},
                                        2,
                                        1
                                    ]
                                }
                            ]
                        }
                    }
                }
            }
        }
    },
    {
        $project: {
            _id: 1,
            owner: 1,
            captain: 1,
            totalCredits: 1,
            score: 1
        }
    },
    {
        $sort: {
            score: -1,
            _id: 1
        }
    }
]).toArray()

//Output:
[
  {
    _id: 'F2',
    owner: 'manoj',
    captain: 'P5',
    totalCredits: 45,
    score: 899
  }
]

//4. Show the most picked players across all teams and how many teams chose each player as captain 
// ($unwind, $sortByCount).
db.fantasy_teams.aggregate([
    {$unwind: "$players"},
    {$sortByCount: "$players"},
    {$sort: {count: -1, _id: 1}}
]).toArray();

//Output:
[
  { _id: 'P2', count: 4 },
  { _id: 'P5', count: 3 },
  { _id: 'P7', count: 3 },
  { _id: 'P1', count: 2 },
  { _id: 'P3', count: 2 },
  { _id: 'P4', count: 2 },
  { _id: 'P6', count: 2 },
  { _id: 'P8', count: 1 },
  { _id: 'P9', count: 1 }
]

//5. Transfer: replace P8 with P6 in F1 using the positional $ operator, and $push a record 
// {out, in, at} into a transfers array in the same update. The filter must stop a second run 
// from changing anything
db.fantasy_teams.updateOne(
  			{_id: "F1",
    		players: "P8"},
        {
            $set: {"players.$": "P6"},
            $push: {
                transfers: {out: "P8", in: "P6", at: new Date()}
            }
        }
    );

//Output after updating and using find:
{
  _id: 'F1',
  owner: 'kavya',
  players: [
    'P1',
    'P2',
    'P4',
    'P7',
    'P6'//<----p8 to p6
  ],
}
