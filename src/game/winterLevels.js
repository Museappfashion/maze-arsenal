// Times are in seconds. Each level builds on the rules introduced below it on the mountain.
export const WINTER_LEVELS = [
  {
    name: "Pine Hollow", hint: "Jump around each ledge to reach the shelter.",
    steps: 51, torchSeconds: 3, gustSeconds: 2, shotInterval: 2.5,
  },
  {
    name: "Crystal Creek", hint: "Purple ice cracks on landing. Move before it breaks.",
    steps: 51, torchSeconds: 3, gustSeconds: 2, shotInterval: 2.5, crackSeconds: 2.6,
  },
  {
    name: "Ember Ridge", hint: "Torches burn out faster here. Look for the next flame before you jump.",
    steps: 56, torchSeconds: 2.5, gustSeconds: 2, shotInterval: 2.4, crackSeconds: 2.6,
  },
  {
    name: "Broken Pass", hint: "Short ledges alternate with wider gaps. Jump from the edge.",
    steps: 61, torchSeconds: 2.5, gustSeconds: 2.1, shotInterval: 2.4, crackSeconds: 2.5, scattered: true,
  },
  {
    name: "Twin Peaks", hint: "Snowballs now come in pairs. Watch both edges after the first shot.",
    steps: 61, torchSeconds: 2.5, gustSeconds: 2.1, shotInterval: 2.4, crackSeconds: 2.5, scattered: true, volleys: true,
  },
  {
    name: "Wind Gap", hint: "Use the broad ledges to steady yourself between jumps.",
    steps: 66, torchSeconds: 2.5, gustSeconds: 2.65, shotInterval: 2.35, crackSeconds: 2.3, scattered: true, volleys: true,
  },
  {
    name: "Thin Ice", hint: "Purple ice now breaks in under two seconds. Look for solid blue ice.",
    steps: 66, torchSeconds: 2, gustSeconds: 2.65, shotInterval: 2.3, crackSeconds: 1.8, scattered: true, volleys: true,
  },
  {
    name: "Deep Freeze", hint: "The cold cuts deeper here. Keep a torch within reach.",
    steps: 71, torchSeconds: 2, gustSeconds: 2.7, shotInterval: 2.25, crackSeconds: 1.8, scattered: true, volleys: true, windChill: 2,
  },
  {
    name: "Last Light", hint: "Flames last just 1.5 seconds. Plan a route through the torches.",
    steps: 71, torchSeconds: 1.5, gustSeconds: 2.8, shotInterval: 2.2, crackSeconds: 1.7, scattered: true, volleys: true, windChill: 2,
  },
  {
    name: "Whiteout Summit", hint: "Cross the highest ice field and reach the last shelter.",
    steps: 81, torchSeconds: 1.5, gustSeconds: 3, shotInterval: 2, crackSeconds: 1.6, scattered: true, volleys: true, windChill: 2,
  },
].map((level, index) => ({ number: index + 1, ...level }));
