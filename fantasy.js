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
