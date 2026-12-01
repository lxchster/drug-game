// Where you can be. Each place lists what you can touch, what you bump into,
// where chores happen and where things that are not there like to appear.
(() => {
  const inBox = (x, z, b) => x > b[0] - .15 && x < b[1] + .15 && z > b[2] - .15 && z < b[3] + .15;

  const city = {
    id: 'city', name: 'City apartment', shader: 'scene', faceDir: 1, mirror: [3.95, 1.4, -1.0],
    spawn: [0.2, 1.6, 2.4], yaw: 0,
    clockSpot: true,
    spots: [
      { id: 'cabinet', p: [-2.5, 1.2, 4.55], r: .55, label: 'Open the box' },
      { id: 'reaction', p: [-3.85, 1.3, -1.5], r: .7, label: 'Reaction test', game: true },
      { id: 'time', p: [-2.8, 2.2, -4.95], r: .45, label: 'Test your sense of time', game: true, far: true },
      { id: 'typing', p: [-2.18, .47, -1.82], r: .22, label: 'Reply on your phone', game: true },
      { id: 'balance', p: [1.2, .05, .9], r: .75, label: 'Walk the line', game: true },
      { id: 'water', p: [-2.2, .56, -1.2], r: .2, label: 'Drink water' },
      { id: 'window', p: [0, 1.7, -4.95], r: 1.25, label: 'blinds', far: true, weight: .5 },
      { id: 'mirror', p: [3.96, 1.45, -1], r: .7, label: 'Look at yourself' },
      { id: 'radio', p: [2.35, .85, -4.68], r: .38, label: 'Radio' },
      { id: 'lamp', p: [3.3, 1.75, -4.3], r: .38, label: 'Adjust the lamp' },
      { id: 'plant', p: [-3.35, 1.05, -4.35], r: .5, label: 'Sit with the plant' },
      { id: 'painting', p: [-3.96, 1.7, 2.2], r: .65, label: 'Look at the painting' },
      { id: 'bed', p: [2.85, .5, 2.9], r: .95, label: 'Go to bed (end session)' },
      { id: 'travel', p: [1.2, 1.15, 4.95], r: .55, label: 'Leave for the forest hut', to: 'forest' }
    ],
    solids: [
      [-4, -3.3, -2.5, -.5], [-1.5, -.25, -2.9, -.1], [-2.6, -1.8, -2.15, -.85], [3.0, 3.6, -4.6, -4.0],
      [-3.8, -2.9, -4.8, -3.9], [1.9, 2.8, -5, -4.35], [1.75, 4, 1.45, 4.4], [-3.2, -1.8, 4.2, 5],
      [-4, -3.3, 3.0, 4.2], [-3.9, -3.4, .1, .6], [-2.78, -2.45, -4.72, -4.4]
    ],
    blocked(x, z) {
      if (x < -3.65 || x > 3.65 || z < -4.65 || z > 4.65) return true;
      return this.solids.some(b => inBox(x, z, b));
    },
    random: () => [Math.random() * 7 - 3.5, Math.random() * 9 - 4.5],
    surface: () => 'wood',
    seats: [{ p: [-0.8, 0.55, -1.5], r: .75, label: 'Sit on the couch', eye: [-0.98, 1.08, -1.5], yaw: Math.PI / 2, pitch: -.22 }],
    speaker: [2.35, 0.85, -4.68],
    chores: {
      can: [-2.62, 0.18, -4.55], sink: [-3.62, 0.98, 3.62], bin: [-3.65, 0.5, 0.35], plant: [-3.35, 1.05, -4.35],
      cloth: [-3.55, 0.94, 3.2], mug: [-2.38, 0.52, -1.5], table: [-2.2, 0.45, -1.4], spill: [0.25, 0.75],
      names: { plant: 'Water the plant', sink: 'sink' }
    },
    litter: [
      [-2.05, 0.52, -1.32], [-1.75, 0.07, 0.55], [0.55, 0.07, -2.9], [-0.35, 0.07, 3.0], [2.3, 0.07, -0.2],
      [-3.1, 0.07, 1.6], [1.2, 0.07, -3.6], [-0.9, 0.07, 0.35], [3.3, 0.07, -2.6], [0.6, 0.07, 3.9]
    ],
    visitors: [[-0.98, 0.42, -2.2], [-0.98, 0.42, -0.8], [2.0, 0.5, 2.6], [0.9, 0.1, -3.4], [-1.9, 0.1, 3.4]],
    figures: [[-3.5, 4.4], [3.5, -2.8], [-3.4, 0.9], [0.2, 4.5], [3.5, 0.6], [-0.6, -4.4]],
    objects: [
      { name: 'radio', p: [2.35, 0.9, -4.5] }, { name: 'lamp', p: [3.1, 1.8, -4.1] }, { name: 'clock', p: [-2.8, 2.2, -4.8] },
      { name: 'plant', p: [-3.2, 1.3, -4.2] }, { name: 'painting', p: [-3.8, 1.7, 2.2] }
    ],
    words: {
      closed: 'Blinds down.', open: 'City is quiet tonight.', blinds: ['Close the blinds', 'Open the blinds'],
      trippy: ['The sky is pouring colours.', 'Every window out there is a whole life.'], fear: 'Is that car waiting for me?'
    }
  };

  const forest = {
    id: 'forest', name: 'Forest hut', shader: 'forest', faceDir: -1, mirror: [-2.87, 1.45, 1.9],
    spawn: [0.15, 1.6, 1.8], yaw: 0.12,
    spots: [
      { id: 'cabinet', p: [2.45, 1.02, -2.6], r: .35, label: 'Open the box' },
      { id: 'reaction', p: [2.05, .82, -1.97], r: .17, label: 'Handheld game (reaction test)', game: true },
      { id: 'time', p: [1.7, 1.92, -2.86], r: .32, label: 'Test your sense of time', game: true, far: true },
      { id: 'typing', p: [1.85, .8, -1.55], r: .14, label: 'Reply on your phone', game: true },
      { id: 'balance', p: [2.4, .25, 5.2], r: .8, label: 'Walk the log', game: true },
      { id: 'water', p: [1.45, .93, -1.55], r: .15, label: 'Drink water' },
      { id: 'window', p: [0, 1.5, -3.0], r: .9, label: 'blinds', far: true, weight: .6 },
      { id: 'mirror', p: [-2.87, 1.45, 1.9], r: .5, label: 'Look at yourself' },
      { id: 'radio', p: [-2.15, 1.15, -2.76], r: .27, label: 'Radio' },
      { id: 'lamp', p: [0, 2.18, 0], r: .3, label: 'Adjust the lantern' },
      { id: 'plant', p: [0, 1.0, -2.62], r: .27, label: 'Smell the herbs' },
      { id: 'painting', p: [2.89, 1.55, -1.75], r: .42, label: 'Study the old map' },
      { id: 'bed', p: [2.35, .5, 1.65], r: .8, label: 'Sleep on the cot (end session)' },
      { id: 'travel', p: [-1.28, .45, 2.7], r: .38, label: 'Hike back to the city', to: 'city' },
      { id: 'fire', p: [-2.5, .45, -.5], r: .42, label: 'Watch the fire' },
      { id: 'stream', p: [6.9, .15, 2.0], r: 1.2, label: 'Listen to the stream' },
      { id: 'stars', p: [-3.6, 4.0, 5.0], r: 1.6, label: 'Look up at the moon', far: true }
    ],
    solids: [
      [-3.2, -2.3, -1.4, .4], [-2.95, -2.3, .5, 1.35], [-1.65, -.75, -.98, -.02], [1.2, 2.32, -2.22, -1.28],
      [2.0, 2.92, -2.92, -2.3], [1.78, 2.92, .45, 2.88], [-2.6, -1.35, -2.95, -2.55], [-.25, .25, -2.9, -2.4],
      [1.12, 1.58, 2.32, 2.78], [-1.52, -1.05, 2.5, 2.9], [-1.9, -1.2, 3.35, 4.0], [-3.42, -2.18, 5.68, 6.92],
      [-3.65, -1.95, 7.38, 7.75], [5.15, 6.05, 5.05, 5.95], [-6.35, -5.25, 1.65, 2.75]
    ],
    blocked(x, z) {
      const ax = Math.abs(x), az = Math.abs(z);
      // the walls of the hut, with one doorway
      if (ax < 3.35 && az < 3.35 && !(ax < 2.75 && az < 2.75) && !(ax < .42 && z > 0)) return true;
      // the clearing, bounded by trees and the stream
      if (Math.hypot(x, z - 1.5) > 8.9 || x > 6.7) return true;
      return this.solids.some(b => inBox(x, z, b));
    },
    random: () => (Math.random() < .45 ? [Math.random() * 5 - 2.5, Math.random() * 5 - 2.5] : [Math.random() * 12 - 6, Math.random() * 7 - 1]),
    surface: (x, z) => (Math.abs(x) < 3 && Math.abs(z) < 3.1 ? 'wood' : 'grass'),
    seats: [
      { p: [-1.12, .6, -.5], r: .6, label: 'Sit by the fire', eye: [-1.15, 1.12, -.5], yaw: Math.PI / 2, pitch: -.26 },
      { p: [-2.8, .35, 7.55], r: .75, label: 'Sit by the campfire', eye: [-2.8, 1.02, 7.6], yaw: 0, pitch: -.33 }
    ],
    speaker: [-2.15, 1.15, -2.76],
    chores: {
      can: [1.4, 0.18, 3.55], sink: [-1.55, 0.95, 3.68], bin: [1.35, 0.46, 2.55], plant: [0, 1.0, -2.62],
      cloth: [-1.6, 1.05, -2.72], mug: [1.5, 0.87, -2.0], table: [1.75, 0.79, -1.78], spill: [0.35, 0.95],
      wood: [-2.62, 0.38, 0.95], hearth: [-2.48, 0.4, -0.5],
      names: { plant: 'Water the herbs', sink: 'rain barrel' }
    },
    litter: [
      [1.62, 0.82, -1.98], [0.9, 0.07, -1.0], [-0.5, 0.07, 1.9], [1.2, 0.07, 0.2], [-2.0, 0.07, -1.8],
      [0.8, 0.07, 4.6], [-0.6, 0.07, 5.4], [3.6, 0.07, 3.8], [-4.4, 0.07, 3.0], [4.2, 0.07, -1.0]
    ],
    visitors: [[-1.15, 0.45, -0.5], [2.3, 0.45, 1.2], [-2.5, 0.42, 7.5], [1.6, 0.1, 6.0]],
    figures: [[-6.2, 5.0], [5.4, -3.0], [0.3, 8.9], [-5.6, -2.2], [4.6, 7.2], [-2.2, -2.2], [2.4, 0.0], [0.0, 5.2]],
    objects: [
      { name: 'radio', p: [-2.0, 1.2, -2.55] }, { name: 'lantern', p: [0.05, 2.15, 0.1] }, { name: 'clock', p: [1.7, 1.9, -2.7] },
      { name: 'herbs', p: [0.05, 1.15, -2.45] }, { name: 'fire', p: [-2.3, 0.5, -0.5] }
    ],
    words: {
      closed: 'Shutters closed. Just the fire now.', open: 'Moon over the trees.', blinds: ['Close the shutters', 'Open the shutters'],
      trippy: ['The treeline is breathing.', 'The stars are rearranging themselves.'], fear: 'Something moved between the trunks.'
    }
  };

  window.LOCATIONS = { city, forest };
})();
