// How one reality gives way to another. Nobody is teleported: the room starts to change
// before anything happens, then the other place comes through it, in the manner each kind
// of substance is described as doing it. Coming back is slower than leaving.
(() => {
  // lead: seconds of warning in the room. enter/leave: seconds the change itself takes.
  // signs: what the room does as it approaches. echo: what lingers once you are back.
  const STYLES = {
    // psychedelics: surfaces flow, and the other place grows through the cracks
    melt: { id: 0, lead: 16, enter: 12, leave: 14, signs: { warp: .5, breathe: .55, pattern: .4, trails: .35, chroma: .2, hue: .12 }, echo: { warp: .25, breathe: .35, trails: .3, glow: .25 } },
    // salvia: seams, and then the whole picture is dragged away sideways
    fold: { id: 1, lead: 7, enter: 5, leave: 9, signs: { pull: .8, stretch: .45, fold: .4, slice: .35, ring: .3, jitter: .25 }, echo: { confuse: .35, stretch: .3, trails: .3, warm: .25 } },
    // DMT: everything sharpens, rings, and opens into a tunnel
    tunnel: { id: 2, lead: 9, enter: 7, leave: 12, signs: { tunnel: .45, ring: .6, hyper: .45, grain: .35, sharp: .5, pattern: .5, chroma: .3 }, echo: { glow: .45, pattern: .2, trails: .3 } },
    // dissociatives: the world gets small and far off, and goes dark
    sink: { id: 3, lead: 14, enter: 11, leave: 15, signs: { tunnel: .6, hole: .35, blur: .22, grain: .15, fov: .35, double: .15, sat: -.25 }, echo: { double: .3, blur: .2, lag: .35, confuse: .3, fov: .15 } },
    // deliriants: you do not notice; you blink, and you are somewhere else
    blink: { id: 4, lead: 9, enter: 3.4, leave: 3.8, signs: { nod: .55, blur: .2, readblur: .3 }, echo: { confuse: .4, blur: .15 } }
  };
  const BY_DRUG = { salvia: 'fold', dmt: 'tunnel', ketamine: 'sink', dxm: 'sink', datura: 'blink', dph: 'blink', nitrous: 'sink' };

  window.TRANSITIONS = {
    styles: STYLES,
    // trips are filed under 'drug' or 'drug+drug'
    forDose: dose => STYLES[BY_DRUG[dose && dose.sub.id] || 'melt']
  };
})();
