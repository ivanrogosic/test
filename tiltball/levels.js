const tutorialGoalRadius = 36;
const standardGoalRadius = 24;
const tutorialRim = [
  [0, 0, 840, 18], [0, 502, 840, 18], [0, 18, 18, 484], [822, 18, 18, 484]
];

export const levels = [
  {
    id: "first-tilt",
    name: "First Tilt",
    width: 840,
    height: 520,
    start: { x: 220, y: 260 },
    goal: { x: 610, y: 260, radius: tutorialGoalRadius },
    traps: [],
    walls: tutorialRim
  },
  {
    id: "round-the-bend",
    name: "Round the Bend",
    width: 840,
    height: 520,
    start: { x: 200, y: 354 },
    goal: { x: 649, y: 347, radius: tutorialGoalRadius },
    traps: [],
    walls: [...tutorialRim, [410, 268, 20, 234]]
  },
  {
    id: "easy-does-it",
    name: "Easy Does It",
    width: 840,
    height: 520,
    start: { x: 150, y: 250 },
    goal: { x: 738, y: 265, radius: standardGoalRadius },
    traps: [],
    walls: [...tutorialRim, [310, 18, 20, 258], [521, 251, 20, 251]]
  },
  {
    id: "give-it-room",
    name: "Give It Room",
    width: 840,
    height: 520,
    start: { x: 145, y: 246 },
    goal: { x: 702, y: 246, radius: standardGoalRadius },
    traps: [
      { x: 558, y: 246, radius: 30 },
      { x: 310, y: 175, radius: 28 },
      { x: 386, y: 330, radius: 28 }
    ],
    walls: tutorialRim
  },
  {
    id: "watch-the-edge",
    name: "Watch the Edge",
    width: 840,
    height: 520,
    start: { x: 160, y: 326 },
    goal: { x: 703, y: 170, radius: standardGoalRadius },
    traps: [],
    walls: [
      [0, 502, 840, 18], [0, 18, 18, 484], [822, 18, 18, 484], [0, 0, 520, 18], [720, 0, 120, 18],
      [346, 251, 18, 251]
    ]
  },
  {
    id: "first-roll",
    name: "First Roll",
    width: 840,
    height: 520,
    start: { x: 104, y: 122 },
    goal: { x: 741, y: 401, radius: standardGoalRadius },
    traps: [
      { x: 365, y: 437, radius: 26 },
      { x: 535, y: 92, radius: 25 },
      { x: 760, y: 246, radius: 24 }
    ],
    walls: [
      [0, 0, 840, 18], [0, 18, 18, 484], [822, 18, 18, 484], [0, 502, 288, 18], [410, 502, 430, 18],
      [205, 18, 20, 343], [410, 168, 20, 334], [611, 18, 20, 332]
    ]
  },
  {
    id: "brake-at-the-bend",
    name: "Brake at the Bend",
    width: 840,
    height: 520,
    start: { x: 137, y: 136 },
    goal: { x: 702, y: 350, radius: standardGoalRadius },
    traps: [],
    slots: [
      { x: 420, y: 266, width: 160, height: 116, corner: 12 }
    ],
    walls: [...tutorialRim, [304, 18, 20, 293]]
  },
  {
    id: "bumper-gate",
    name: "Bumper Gate",
    width: 840,
    height: 520,
    start: { x: 144, y: 209 },
    goal: { x: 700, y: 322, radius: standardGoalRadius },
    traps: [],
    bumpers: [
      { x: 407, y: 160, radius: 40 },
      { x: 433, y: 360, radius: 40 },
      { x: 559, y: 289, radius: 40 }
    ],
    walls: tutorialRim
  },
  {
    id: "spring-rail",
    name: "Spring Rail",
    width: 840,
    height: 520,
    start: { x: 148, y: 156 },
    goal: { x: 710, y: 366, radius: standardGoalRadius },
    traps: [],
    walls: [
      [0, 0, 840, 18], [0, 502, 525, 18], [635, 502, 205, 18], [0, 18, 18, 292],
      [0, 390, 18, 112], [822, 18, 18, 484], [364, 18, 22, 279, 0.86]
    ]
  },
  {
    id: "kickback",
    name: "Kickback",
    width: 840,
    height: 520,
    start: { x: 144, y: 248 },
    goal: { x: 710, y: 248, radius: standardGoalRadius },
    traps: [],
    bumpers: [
      { x: 314, y: 142, radius: 34, kick: 135 },
      { x: 526, y: 142, radius: 34, kick: 135 },
      { x: 420, y: 248, radius: 34, kick: 135 },
      { x: 314, y: 354, radius: 34, kick: 135 },
      { x: 526, y: 354, radius: 34, kick: 135 }
    ],
    walls: tutorialRim
  },
  {
    id: "test-lab",
    name: "Test Lab",
    width: 840,
    height: 520,
    start: { x: 115, y: 105 },
    goal: { x: 713, y: 420, radius: standardGoalRadius },
    traps: [
      { x: 180, y: 250, radius: 25 },
      { x: 775, y: 320, radius: 25 }
    ],
    slots: [
      { x: 268, y: 268, width: 122, height: 70, corner: 10 },
      { x: 455, y: 268, width: 125, height: 70, corner: 10 }
    ],
    bumpers: [
      { x: 328, y: 375, radius: 23 },
      { x: 511, y: 189, radius: 25 },
      { x: 768, y: 142, radius: 23, kick: 135 }
    ],
    walls: [
      [0, 0, 840, 18], [0, 0, 18, 520], [822, 0, 18, 200], [822, 270, 18, 250], [0, 502, 840, 18],
      [250, 18, 18, 367], [580, 135, 18, 367], [65, 502, 135, 18, 0.86]
    ]
  },
  {
    id: "diagonal-bounce",
    name: "Diagonal Bounce",
    width: 840,
    height: 520,
    start: { x: 130, y: 405 },
    goal: { x: 710, y: 115, radius: standardGoalRadius },
    traps: [],
    bumpers: [{"x":420,"y":260,"radius":32}],
    walls: [
      [0, 0, 18, 520, 0.86],
      [822, 0, 18, 520, 0.86],
      [150, 0, 370, 18, 0.86],
      [320, 502, 370, 18, 0.86]
    ]
  },
  {
    id: "hole-in-the-wall",
    name: "Hole in the Wall",
    width: 840,
    height: 520,
    start: { x: 114, y: 128 },
    goal: { x: 660, y: 348, radius: standardGoalRadius },
    traps: [],
    bumpers: [],
    walls: [
      [0, 0, 360, 18],
      [520, 502, 320, 18],
      [0, 18, 18, 222],
      [822, 240, 18, 262],
      [401, 160, 18, 200, 0.86]
    ]
  },
  {
    id: "twist-and-shout",
    name: "Twist and Shout",
    width: 840,
    height: 520,
    start: { x: 74, y: 67 },
    goal: { x: 261, y: 103, radius: standardGoalRadius },
    traps: [{"x":429,"y":156,"radius":28},{"x":790,"y":278,"radius":28}],
    bumpers: [],
    walls: [
      [0, 0, 18, 520],
      [822, 0, 18, 520],
      [18, 0, 124, 18],
      [142, 0, 18, 323],
      [142, 402, 246, 18],
      [370, 420, 18, 100],
      [477, 99, 18, 313],
      [365, 81, 18, 242],
      [383, 81, 292, 18],
      [585, 251, 18, 269],
      [160, 305, 205, 18, 0.86],
      [603, 502, 219, 18, 0.86]
    ]
  }
].filter(level => level.id !== "test-lab"); // Keep Test Lab in source, off the campaign for now.
