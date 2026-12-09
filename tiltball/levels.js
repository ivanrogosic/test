export const levels = [
  {
    id: "first-roll",
    name: "First Roll",
    width: 840,
    height: 520,
    start: { x: 104, y: 122 },
    goal: { x: 741, y: 401, radius: 25 },
    traps: [
      { x: 121, y: 281, radius: 25 },
      { x: 365, y: 437, radius: 26 },
      { x: 535, y: 92, radius: 25 },
      { x: 760, y: 246, radius: 24 }
    ],
    walls: [
      [0, 0, 840, 18], [0, 0, 18, 351], [822, 171, 18, 349],
      [0, 502, 288, 18], [410, 502, 430, 18],
      [205, 18, 20, 343], [410, 168, 20, 334], [611, 18, 20, 332]
    ]
  },
  {
    id: "test-lab",
    name: "Test Lab",
    width: 840,
    height: 520,
    start: { x: 115, y: 105 },
    goal: { x: 713, y: 420, radius: 24 },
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
  }
];
