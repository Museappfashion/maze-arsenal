// Times are in seconds. Each level builds on the rules introduced below it on the mountain.
export const WINTER_LEVELS = [
  {
    name: "Pine Hollow", hint: "Ice is slippery. Steer against your slide to slow down.",
    steps: 51, torchSeconds: 2.4, gustSeconds: 2, shotInterval: 2.0,
  },
  {
    name: "Crystal Creek", hint: "Purple ice cracks underfoot. Jump to pause the cracking.",
    steps: 51, torchSeconds: 2.4, gustSeconds: 2, shotInterval: 2.0, crackSeconds: 2.6,
  },
  {
    name: "Ember Ridge", hint: "Torches burn out faster here. Look for the next flame before you jump.",
    steps: 56, torchSeconds: 2.0, gustSeconds: 2, shotInterval: 1.92, crackSeconds: 2.6,
  },
  {
    name: "Broken Pass", hint: "Spring-loaded boots! Jump again near the top of your leap to reach the high ledges.",
    steps: 61, torchSeconds: 2.0, gustSeconds: 2.1, shotInterval: 1.92, crackSeconds: 2.5, scattered: true,
  },
  {
    name: "Twin Peaks", hint: "Use your second jump to cross the gaps between ice shelves.",
    steps: 61, torchSeconds: 2.0, gustSeconds: 2.1, shotInterval: 1.92, crackSeconds: 2.5, scattered: true, volleys: true,
  },
  {
    name: "Wind Gap", hint: "Use the broad ledges to steady yourself between jumps.",
    steps: 66, torchSeconds: 2.0, gustSeconds: 2.65, shotInterval: 1.88, crackSeconds: 2.3, scattered: true, volleys: true,
  },
  {
    name: "Thin Ice", hint: "Race the avalanches. Boost across open gaps or take cover under ice.",
    steps: 66, torchSeconds: 1.6, gustSeconds: 2.65, shotInterval: 1.84, crackSeconds: 1.8, scattered: true, volleys: true,
  },
  {
    name: "Deep Freeze", hint: "The cold cuts deeper here. Keep a torch within reach.",
    steps: 71, torchSeconds: 1.6, gustSeconds: 2.7, shotInterval: 1.8, crackSeconds: 1.8, scattered: true, volleys: true, windChill: 2,
  },
  {
    name: "Last Light", hint: "Flames last just 1.2 seconds. Plan a route through the torches.",
    steps: 71, torchSeconds: 1.2, gustSeconds: 2.8, shotInterval: 1.76, crackSeconds: 1.7, scattered: true, volleys: true, windChill: 2,
  },
  {
    name: "Whiteout Summit", hint: "Cross the highest ice field and reach the last shelter.",
    steps: 81, torchSeconds: 1.2, gustSeconds: 3, shotInterval: 1.6, crackSeconds: 1.6, scattered: true, volleys: true, windChill: 2,
  },
].map((level, index) => ({
  number: index + 1,
  // Direct level selection and retries need the same gear as a continuous climb.
  boots: index >= 6 ? "speedy" : index >= 3 ? "spring" : null,
  ...level,
}));
