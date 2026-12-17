// Times are in seconds. Each level builds on the rules introduced below it on the mountain.
export const WINTER_LEVELS = [
  {
    name: "Pine Hollow", hint: "Jump around each ledge to reach the shelter.",
    steps: 8, torchSeconds: 3, gustSeconds: 2, shotInterval: 2.5,
  },
  {
    name: "Crystal Creek", hint: "Purple ice cracks on landing. Move before it breaks.",
    steps: 8, torchSeconds: 3, gustSeconds: 2, shotInterval: 2.5, crackSeconds: 2.6,
  },
  {
    name: "Ember Ridge", hint: "Torches burn out faster here. Look for the next flame before you jump.",
    steps: 9, torchSeconds: 2.5, gustSeconds: 2, shotInterval: 2.4, crackSeconds: 2.6,
  },
  {
    name: "Broken Pass", hint: "Short ledges alternate with wider gaps. Jump from the edge.",
    steps: 10, torchSeconds: 2.5, gustSeconds: 2.1, shotInterval: 2.4, crackSeconds: 2.5, scattered: true,
  },
  {
    name: "Twin Peaks", hint: "Snowballs now come in pairs. Watch both edges after the first shot.",
    steps: 10, torchSeconds: 2.5, gustSeconds: 2.1, shotInterval: 2.4, crackSeconds: 2.5, scattered: true, volleys: true,
  },
  {
    name: "Wind Gap", hint: "Longer gusts can sweep you off a ledge. Brace on the upwind side.",
    steps: 11, torchSeconds: 2.5, gustSeconds: 2.65, shotInterval: 2.35, crackSeconds: 2.3, scattered: true, volleys: true,
  },
  {
    name: "Thin Ice", hint: "Purple ice now breaks in under two seconds. Wait out gusts on rock.",
    steps: 11, torchSeconds: 2, gustSeconds: 2.65, shotInterval: 2.3, crackSeconds: 1.8, scattered: true, volleys: true,
  },
  {
    name: "Deep Freeze", hint: "Wind chill drains extra heat during gusts. Save a torch for the storm.",
    steps: 12, torchSeconds: 2, gustSeconds: 2.7, shotInterval: 2.25, crackSeconds: 1.8, scattered: true, volleys: true, windChill: 2,
  },
  {
    name: "Last Light", hint: "Flames last just 1.5 seconds. Plan a route through the torches.",
    steps: 12, torchSeconds: 1.5, gustSeconds: 2.8, shotInterval: 2.2, crackSeconds: 1.7, scattered: true, volleys: true, windChill: 2,
  },
  {
    name: "Whiteout Summit", hint: "Survive the longest climb through three-second gusts and rapid volleys.",
    steps: 14, torchSeconds: 1.5, gustSeconds: 3, shotInterval: 2, crackSeconds: 1.6, scattered: true, volleys: true, windChill: 2,
  },
].map((level, index) => ({ number: index + 1, ...level }));
