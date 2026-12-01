// Scripted trips. Each one follows the order of events in a single first-person report
// published on PsychonautWiki (https://psychonautwiki.org), whose content is licensed
// CC BY-SA 4.0. Everything here is retold in new words and heavily compressed; these
// adaptations are shared under the same licence. Doses, preparation and routes are left
// out, as are sexual content, self-harm and graphic violence. Reports whose writers say
// they were under 18 are not used. Places and visuals are interpretations.
//
// A beat:  [phase, where in that phase 0..1, {
//   place, var, stay      a walkable scene (see js/realms), its variant, seconds spent there
//   being                 whether a figure is present in a void
//   v, w                  an overlay on the room instead, and its strength
//   who, m, fx, sfx       voices from nobody, moments, effects, sounds (thoughts: thoughts.js)
//   cap                   how far an overlay is allowed to develop
//   use                   things to interact with in the room: { at, label, say, hold, advance }
//   lie, eyes, smoke      lie back, close your eyes, phantom cigarette
//   hear                  how much of the radio reaches you (0..1), where the report says
// }]
// Interacting with something marked `advance` moves the story on early.
// Phases: onset, up, peak, down, after.
(() => {
  const b = (phase, at, o) => ({ phase, at, ...o });
  const T = (id, title, page, beats, extra = {}) => ({
    id, title, source: 'https://psychonautwiki.org/wiki/' + page, beats, ...extra
  });

  window.TRIPS = {
    salvia: [
      T('sv-gear', 'One tooth of a machine', 'Experience:15mg_15x_Salvia_extract_-_Becoming_a_machinescape', [
        b('onset', 0, { v: 'panels', w: .75, sfx: 'swell' }),
        b('up', .4, { place: 'gear', stay: 55  }),
        b('peak', .55, { place: 'gear', stay: 30, m: 'laugh'  }),
        b('down', .05, { v: 'panels', w: .35  }),
        b('down', .55, { fx: { stretch: .35, jitter: .3 }  })
      ], { mute: { fold: .3 } }),
      T('sv-cloak', 'What do you think of salvia?', 'Experience:20x_Extract_-_a_tall_humanoid_figure_wearing_a_white_cloak', [
        b('onset', 0, { v: 'cubist', w: .6  }),
        b('up', .35, { fx: { pull: .6 }, m: 'sink'  }),
        b('up', .75, { who: ['(Someone shouts your friend\'s name.)'], sfx: 'knock'  }),
        b('peak', .02, { place: 'plateau', stay: 75, sfx: 'swell'  }),
        b('peak', .38, { place: 'whitehut', stay: 45  }),
        b('peak', .66, { place: 'words', stay: 50, sfx: 'swell'  }),
        b('down', .1, { v: 'tear', w: .4, who: ['"You were screaming the whole time."']  }),
        b('after', .2, { fx: { trails: .35, grain: .14 }  })
      ], { mute: { fold: .15, pull: .5 } }),
      T('sv-cartoon', 'Scary cartoon land', 'Experience:Salvia_20x_(Smoked)_-_Scary_Cartoon_Land', [
        b('onset', 0, { m: 'laugh'  }),
        b('up', .45, { fx: { glow: .2 }  }),
        b('peak', .03, { v: 'cartoon', fx: { pull: .8 }, sfx: 'giggle' }),
        b('peak', .22, { place: 'cartoon', stay: 70  }),
        b('down', .1, { fx: { speed: -.3 }  }),
        b('after', .1, { fx: { warm: .35, glow: .25, nod: .15 }  })
      ], { mute: { fold: .25 } }),
      T('sv-parade', 'The orange shape in the holiday shirt', 'Experience:_20x_Salvia_Divinorum_extract_-_Parade_of_the_Shepardess', [
        b('onset', 0, { m: 'skip'  }),
        b('up', .5, { v: 'cartoon', w: .45, sfx: 'thud'  }),
        b('peak', .03, { hear: 0.3, place: 'parade', stay: 80  }),
        b('peak', .62, { v: 'ascent', w: .75  }),
        b('down', .05, { m: 'panic', fx: { warm: .5, nod: .25 }, who: ['"Hey. Hey, you are okay."']  }),
        b('down', .6, {  }),
        b('after', .25, { fx: { muffle: .25, sat: -.2 }  })
      ], { mute: { fold: .2 } }),
      T('sv-wizard', 'The static witch and wizard', 'Experience:40x_Extract_-_Bastard_Wizard_and_his_miserable_little_witch', [
        b('onset', .2, { fx: { grain: .8, sat: -.8 }, sfx: 'zap'  }),
        b('up', .5, { fx: { grain: .6, pull: .9, sat: -.8 }  }),
        b('peak', .03, { place: 'staticland', stay: 60, who: ['"You will ruin everything."', '"You will drag your friends down with you."'] }),
        b('peak', .6, { place: 'staticland', stay: 25, fx: { anx: .5 }  }),
        b('down', .1, { m: 'wobble'  }),
        b('after', .2, { fx: { anx: .25 }  })
      ], { mute: { fold: .1, flat: 0 } })
    ],

    dxm: [
      T('dx-clouds', 'Clouds, then the void', 'Experience:350mg_DXM_-_A_surprisingly_profound_experience', [
        b('onset', .2, { fx: { grain: .15 } }),
        b('up', .2, { fx: { grain: .28, muffle: .2 }, m: 'yawn'  }),
        b('peak', .02, { v: 'clouds', lie: true, eyes: .5  }),
        b('peak', .28, { place: 'voidspace', var: 0, stay: 80, sfx: 'swell'  }),
        b('down', .15, { m: 'wobble'  }),
        b('down', .6, { v: 'mandala', w: .35, lie: true, eyes: .4  }),
        b('after', .25, { fx: { warm: .35, glow: .3 }  })
      ]),
      T('dx-void', 'Where is here?', 'Experience:750mg_-_Experiencing_Void;_Dissociation_Of_Reality_And_Self', [
        b('up', .05, { fx: { glow: .35, speed: -.15 }  }),
        b('up', .5, { m: 'panic'  }),
        b('up', .88, { m: 'retch', use: [{ at: 'bed', label: 'Hold E to clean up and get into bed', say: ['Done. Lie down in the dark.'], hold: 2.5, advance: true }] }),
        b('peak', .03, { place: 'voidspace', var: 1, stay: 55  }),
        b('peak', .42, { place: 'voidspace', var: 1, being: 1, stay: 50, sfx: 'crackle', use: [{ at: 'being', label: 'Hold E to try to answer', say: ['Nothing comes out.', 'It dissolves.'], hold: 3, advance: true }] }),
        b('peak', .74, { place: 'box', stay: 50  }),
        b('down', .4, { m: 'nod', fx: { confuse: .3 }  }),
        b('after', .2, { fx: { sat: -.35, muffle: .2 }  })
      ]),
      T('dx-itch', 'The itch that took the evening', 'Experience:250mg_DXM_-_DXM_Itch_and_Trip_Report', [
        b('onset', .5, { fx: { sick: .55 }  }),
        b('up', .3, { fx: { sat: .55, glow: .45 }, m: 'laugh' }),
        b('up', .8, { m: 'laugh'  }),
        b('peak', .05, { m: 'itch'  }),
        b('peak', .25, { m: 'itch', fx: { jitter: .25, anx: .2 }  }),
        b('peak', .5, { m: 'itch', fx: { anx: .3, warm: .45 }  }),
        b('peak', .78, { m: 'itch'  }),
        b('down', .3, { m: 'yawn' }),
        b('after', .3, {  })
      ], { mute: { hole: .2 } })
    ],

    dmt: [
      T('dm-monolith', 'The monolith past the tunnel', 'Experience:30mg_(smoked)_DMT_-_The_Monolith', [
        b('onset', 0, { fx: { warm: .5, sat: .4, bpm: 25 }, sfx: 'swell' }),
        b('up', .25, { m: 'melt', v: 'chrysanthemum', w: .45, use: [{ at: 'radio', label: 'Say "ready"', say: ['"Ready."'], advance: true }] }),
        b('up', .72, { v: 'chrysanthemum', fx: { double: .45, grain: .4, nyst: .15 }, sfx: 'crackle' }),
        b('peak', .02, { place: 'ascent', var: 0, stay: 32  }),
        b('peak', .26, { place: 'ascent', var: 1, stay: 36, sfx: 'swell'  }),
        b('peak', .52, { place: 'dome', stay: 65, sfx: 'swell'  }),
        b('down', .05, { v: 'ascent', w: .5  }),
        b('after', .1, { fx: { glow: .4, anx: -.3 }, m: 'insight' })
      ], { mute: { hyper: .08, fractal: .5 } }),
      T('dm-melon', 'The planet inside a watermelon', 'Experience:40mg_(smoked)_-_The_planet_became_a_watermelon', [
        b('onset', 0, { v: 'chrysanthemum', sfx: 'crackle' }),
        b('peak', .0, { place: 'maze', stay: 65  }),
        b('peak', .3, { place: 'orbit', var: 1, stay: 32, sfx: 'swell'  }),
        b('peak', .48, { v: 'panels', w: .55, who: ['(Someone in the room says something.)']  }),
        b('peak', .6, { place: 'orbit', var: 2, stay: 45  }),
        b('peak', .82, { place: 'orbit', var: 3, stay: 45  }),
        b('down', .2, { v: 'panels', w: .35, fx: { trails: .65 }  }),
        b('after', .2, {  })
      ], { mute: { hyper: .05, hue: .1, fractal: .3, pattern: .3 } }),
      T('dm-demon', 'Thrown between faces', 'Experience:50mg_-_Demon_faces_and_d%C3%A9j%C3%A0_vu', [
        b('onset', 0, { fx: { sat: -1.1 }  }),
        b('up', .35, { fx: { sat: -.9, stretch: .8 }  }),
        b('up', .82, { v: 'greyland', m: 'skip' }),
        b('peak', .05, { place: 'demons', stay: 75, sfx: 'crackle'  }),
        b('peak', .72, { m: 'skip'  }),
        b('peak', .86, { fx: { anx: .35 }  }),
        b('down', .15, { v: 'greyland', w: .35, fx: { sat: -.75 }  }),
        b('down', .7, { fx: { sat: -.2, glow: .2 }  }),
        b('after', .2, {  })
      ], { mute: { hyper: .03, hue: .05, sat: 0, fractal: .2, pattern: .25 } }),
      T('dm-wall', 'Your wall cannot save you', 'Experience:25mg_DMT_-_Your_wall_can%27t_save_you', [
        b('onset', 0, { hear: 0.1, v: 'greyland', w: .45, fx: { sat: -.6, anx: .35, bright: -.3 }  }),
        b('up', .5, { place: 'jagged', stay: 45, m: 'voice'  }),
        b('peak', .12, { place: 'jagged', stay: 60  }),
        b('peak', .55, { m: 'laugh', v: 'mandala', w: .5  }),
        b('peak', .8, { v: 'clouds', w: .6, lie: true, eyes: .45, fx: { warm: .4, muffle: .5 }  }),
        b('down', .2, { fx: { nod: .2 }, m: 'hunger'  })
      ], { mute: { hyper: .05, hue: .15, fractal: .3 } }),
      T('dm-unity', 'Only the music', 'Experience:40mg_smoked_-_Ego_death_and_unity_with_a_friend', [
        b('onset', 0, { v: 'cubist', w: .6, fx: { sat: -.8 }  }),
        b('up', .6, { lie: true, v: 'chrysanthemum'  }),
        b('peak', .02, { hear: 1, v: 'mandala', fx: { white: .12, speed: -.7 }, eyes: .35, lie: true, stay: 60  }),
        b('down', .02, { v: 'mandala', w: .55  }),
        b('down', .35, { v: 'twoselves', w: .65, who: ['"Are you back?"']  }),
        b('after', .15, { fx: { glow: .3, trails: .2 }  })
      ], { mute: { hyper: .04 }, elsewhere: true })
    ],

    ketamine: [
      T('k-space', 'Outer space and deep water', 'Experience:50mg_Ketamine_(esketamine)_i.m._-_Exploring_space_heights_and_ocean_depths', [
        b('onset', .2, { lie: true, eyes: .4 }),
        b('up', .5, { fx: { speed: -.4 }, lie: true  }),
        b('peak', .01, { place: 'orbit', var: 0, stay: 38, sfx: 'swell'  }),
        b('peak', .16, { place: 'mars', var: 0, stay: 45, fx: { bpm: 15 } }),
        b('peak', .34, { place: 'underwater', stay: 40, sfx: 'water'  }),
        b('peak', .5, { place: 'mars', var: 1, stay: 50  }),
        b('peak', .68, { place: 'crowd', stay: 60, fx: { glow: .5, warm: .35 }  }),
        b('peak', .88, { place: 'mars', var: 2, stay: 28, m: 'stretch'  }),
        b('down', .15, { v: 'space', w: .7, lie: true, fx: { speed: -.7 }  }),
        b('down', .65, { lie: true, fx: { jitter: .2 }  }),
        b('after', .2, { fx: { glow: .35 }  })
      ], { mute: { hole: .12 } }),
      T('k-snow', 'The snowy hill', 'Experience:75mg_Ketamine_(insufflated)_-_Wandering_through_the_winter_night', [
        b('onset', .3, { fx: { ring: .5, bright: -.3 }  }),
        b('up', .15, { fx: { speed: -.45, time: .9, readblur: .8 }, use: [{ at: 'water', label: 'Try to read the bottle', say: ['The letters will not come into focus.'] }] }),
        b('up', .6, { m: 'fall'  }),
        b('peak', .02, { v: 'cubist', w: .35, lie: true, fx: { spin: .55, resp: -3 }  }),
        b('peak', .2, { place: 'snow', var: 0, stay: 110, sfx: 'swell'  }),
        b('peak', .76, { place: 'snow', var: 0, stay: 30, fx: { glow: .6, warm: .4 }, m: 'laugh'  }),
        b('down', .02, { m: 'panic'  }),
        b('down', .45, { fx: { blur: .3, ring: .4, thirst: .5 }  }),
        b('after', .2, { fx: { glow: .25 }  })
      ], { mute: { hole: .15 } }),
      T('k-portal', 'The tablet is a portal', 'Experience:260_mg_Ketamine_(insufflated)_-_Lost_in_Paisley', [
        b('onset', .2, { fx: { syn: .4, blur: .25 }  }),
        b('up', .45, { m: 'shrink', fx: { stretch: .4 }  }),
        b('peak', .02, { fx: { slice: .15, double: .4, stutter: .25 }  }),
        b('peak', .25, { hear: 0.95, m: 'wobble', fx: { speed: -.6 }, use: [{ at: 'radio', label: 'Hold E to crawl over and plug it in', say: ['Made it. Triumph.'], hold: 4, advance: true }] }),
        b('peak', .52, { v: 'space', w: .4, who: ['"Look closer."'], use: [{ at: 'typing', label: 'Look into the screen', say: ['It sees everything.'] }] }),
        b('peak', .82, { v: 'mandala', w: .25  }),
        b('down', .25, { fx: { glow: .25 }  })
      ], { mute: { hole: .2 } })
    ],

    datura: [
      T('da-ghosts', 'Talking to the clock', 'Experience:_450_Datura_seeds_-_Talking_to_Ghosts', [
        b('onset', .5, { m: 'retch'  }),
        b('up', .35, { m: 'skip'  }),
        b('up', .75, { m: 'zaps', fx: { thirst: .9, spin: .35 }, use: [{ at: 'water', label: 'Sip water', say: ['Again. Again.'] }] }),
        b('peak', .03, { fx: { bright: -.4 }, who: ['"..."'], use: [{ at: 'bed', label: 'Hold E to hold the blanket and say sorry', say: ['I am so sorry. I am so sorry.'], hold: 3 }] }),
        b('peak', .25, { m: 'skip'  }),
        b('peak', .36, { sfx: 'water', who: ['"And then what?"']  }),
        b('peak', .5, { m: 'skip', who: ['"There is a flower truck outside."']  }),
        b('peak', .62, { fx: { warp: .3 }, who: ['"Hello there."'], use: [{ at: 'bed', label: 'Answer the slippers', say: ['They agree with me.'] }, { at: 'typing', label: 'Reach for the laptop', say: ['My hand goes through where it was.', 'There is no laptop.'] }] }),
        b('peak', .78, { m: 'glitch', fx: { slice: .22 }, who: ['"Tick."'], use: [{ at: 'time', label: 'Tell the clock', say: ['It knows. It has always known.'] }] }),
        b('peak', .92, { sfx: 'siren', m: 'presence'  }),
        b('after', .2, {  })
      ]),
      T('da-whispers', 'Polite voices, lagging walls', 'Experience:Datura_Alcoholic_Tincture', [
        b('onset', .4, { fx: { sway: .3 }  }),
        b('up', .25, { fx: { thirst: .9 }, m: 'thirst' }),
        b('up', .65, { m: 'panic'  }),
        b('peak', .1, { who: ['"What is your name?"', '"And your favourite colour?"', '"Mm. Go on."']  }),
        b('peak', .4, { fx: { stutter: .35, melt: .2 }  }),
        b('peak', .68, { fx: { double: .8, blur: .45, readblur: 1 }  }),
        b('down', .15, { m: 'retch'  }),
        b('down', .6, { lie: true, fx: { blur: .2, readblur: .7 }, use: [{ at: 'bed', label: 'Lie still', say: ['Easing, slowly.'] }] }),
        b('after', .3, { fx: { blur: .25, bright: .25 }  })
      ])
    ],

    dph: [
      T('dp-zipper', 'Dancing invisible men', 'Experience:DPH_(750_mg)_-_The_Dancing_Invisible_Men_Come_to_Life!', [
        b('onset', .7, { who: ['"You all look white as ghosts."']  }),
        b('up', .35, { m: 'forget'  }),
        b('up', .75, { m: 'panic', use: [{ at: 'bed', label: 'Go to bed', say: ['They stay at the table.'], advance: true }] }),
        b('peak', .02, { v: 'threads', use: [{ at: 'lamp', label: 'Grab the line', say: ['Gone.'] }] }),
        b('peak', .26, { v: 'threads', w: .45, m: 'spiders', who: ['"Just getting dressed."']  }),
        b('peak', .52, { m: 'presence', fx: { syn: .6, muffle: .35, reverb: .6 }  }),
        b('peak', .8, { fx: { faces: .8, figure: .4 }, sfx: 'whisper'  }),
        b('after', .3, { fx: { anx: .3 }, who: ['"Eyes were opening in the walls."', '"There were invisible men dancing."']  })
      ]),
      T('dp-spiders', 'Spiders and tall shadows', 'Experience:550mg-Bugs_All_Around_Me.', [
        b('onset', .6, { fx: { stretch: .2 }  }),
        b('up', .35, { fx: { bright: -.3, tunnel: .35 }  }),
        b('up', .75, { fx: { bugs: .3, warp: .2 }  }),
        b('peak', .02, { m: 'hatman'  }),
        b('peak', .14, { sfx: 'whisper', who: ['"...and then I told her..."']  }),
        b('peak', .26, { m: 'spiders', fx: { stretch: .45 }  }),
        b('peak', .4, { m: 'spiders', fx: { nyst: .22, bugs: .6, bright: -.3 }, use: [{ at: 'lamp', label: 'Turn the light up', say: ['All of them, gone.'], advance: true, light: true }] }),
        b('peak', .55, { m: 'presence', who: ['"..."']  }),
        b('peak', .68, { place: 'garden', var: 1, stay: 55  }),
        b('peak', .88, { m: 'restless', who: ['"Just moving these for you, love."']  }),
        b('after', .2, {  })
      ]),
      T('dp-walk', 'The face behind the fence', 'Experience:Diphenhydramine_(650_mg,_Oral)_-_Midnight_walk', [
        b('onset', .5, { fx: { warp: .12, nod: .2 }  }),
        b('up', .35, { fx: { bright: -.25, grain: .25, faces: .25 }  }),
        b('up', .75, { v: 'clouds', w: .1, use: [{ at: 'travel', label: 'Go out for a walk', say: ['Headphones on.'], advance: true }] }),
        b('peak', .02, { place: 'suburb', var: 1, stay: 140, m: 'voice'  }),
        b('peak', .55, { m: 'retch'  }),
        b('peak', .66, { v: 'threads', w: .25, m: 'presence', who: ['"..."']  }),
        b('peak', .82, { fx: { double: .75 }, who: ['"Are you even listening?"']  }),
        b('down', .4, { lie: true, eyes: .7, use: [{ at: 'bed', label: 'Turn away and close your eyes', say: ['Quiet, at last.'] }] }),
        b('after', .3, { fx: { thirst: .8, confuse: .35 }  })
      ], { mute: { bugs: .25 } }),
      T('dp-paper', 'The paper barked', 'Experience:DPH_400mg_-_Barking_Paper', [
        b('onset', .8, { m: 'panic'  }),
        b('up', .45, { fx: { stretch: .4, warp: .22 }  }),
        b('up', .85, { use: [{ at: 'typing', label: 'Hold E to stare at the sheet of paper', say: ['One... two... lost count. Again.'], hold: 4, advance: true }] }),
        b('peak', .03, { v: 'paperdog', cap: .35  }),
        b('peak', .36, { use: [{ at: 'typing', label: 'Stare at it again', say: ['Here it comes.'], hold: 2, advance: true }] }),
        b('peak', .5, { v: 'paperdog'  }),
        b('peak', .82, { m: 'nod', who: ['"Flurb ana tesh, ko?"']  }),
        b('down', .3, { m: 'loop'  })
      ], { mute: { bugs: .2 } }),
      T('dp-phone', 'Family who were not there', 'Experience:_550mg_DPH_-_My_First_Time_on_DPH', [
        b('up', .2, { sfx: 'buzz'  }),
        b('up', .6, { m: 'zaps'  }),
        b('peak', .03, { fx: { bugs: .4 }, m: 'restless'  }),
        b('peak', .3, { m: 'forget', fx: { bright: -.3 }  }),
        b('peak', .5, { v: 'threads', w: .25, who: ['"You look tired."'], use: [{ at: 'lamp', label: 'Reply to the light', say: ['It has gone coy.'] }] }),
        b('peak', .72, { sfx: 'whisper', who: ['"Where are they?"', '"I\'ll go and get them."']  }),
        b('peak', .9, { fx: { bpm: 35 }  }),
        b('after', .15, { who: ['"Why are you mumbling?"', '"Answer me."']  })
      ])
    ],

    lsd: [
      T('l-awe', 'Basement, woods, lantern', 'Experience:225ug_-_Sheer_Awe_and_Joy', [
        b('up', .35, { fx: { sick: .65 }  }),
        b('up', .75, { m: 'faces', fx: { syn: .5 }  }),
        b('peak', .08, { m: 'laugh', fx: { glow: .55 }, lie: true  }),
        b('peak', .24, { m: 'loop', fx: { white: .15 }  }),
        b('peak', .4, { fx: { bright: -.4 }, m: 'white', use: [{ at: 'reaction', label: 'Put some music on instead', say: ['Yes. Music.'], advance: true }] }),
        b('peak', .6, { hear: 0.7, place: 'woods', stay: 90  }),
        b('down', .2, { fx: { glow: .4, anx: -.25 }, m: 'insight'  }),
        b('down', .65, { v: 'mandala', w: .35, fx: { syn: .8 }  })
      ]),
      T('l-shop', 'Supermarket amnesia', 'Experience:215%C2%B5g_LSD_-_Supermarket_Amnesia', [
        b('onset', .8, { m: 'forget'  }),
        b('up', .4, { fx: { sharp: .8, sat: .45 }  }),
        b('up', .8, { place: 'suburb', var: 0, stay: 80, fx: { ring: .35, pattern: .25 }  }),
        b('peak', .18, { m: 'melt', fx: { pattern: .55 }  }),
        b('peak', .4, { m: 'panic', fx: { fractal: .35 }, use: [{ at: 'travel', label: 'Run to the supermarket', say: ['Same pyjamas. Go.'], advance: true }] }),
        b('peak', .6, { place: 'market', stay: 110  }),
        b('down', .45, { v: 'mandala', w: .3, eyes: .35  }),
        b('after', .3, { fx: { sat: -.2 }  })
      ]),
      T('l-gold', 'The golden mirror', 'Experience:LSD_(220_ug)_and_Cannabis_-_Tripping_at_home', [
        b('up', .55, { fx: { fov: .3, jitter: .2 }  }),
        b('peak', .05, { fx: { warm: .85, glow: .4 }  }),
        b('peak', .28, { fx: { warm: .9, pattern: .75, sharp: .6 }, use: [{ at: 'mirror', label: 'Look closely at your face', say: ['A golden glow, like something from an Egyptian tomb.', 'Thousands of tiles, morphing as one.', 'I rather like it.'] }] }),
        b('peak', .5, { m: 'hunger'  }),
        b('peak', .68, { m: 'breathing', fx: { fractal: .45 }, use: [{ at: 'painting', label: 'Watch the tapestry', say: ['A thousand things, each moving separately.'] }] }),
        b('peak', .86, { v: 'mandala', w: .45, fx: { syn: .5 }  }),
        b('down', .5, { m: 'insight' })
      ]),
      T('l-reverse', 'Songs running backwards', 'Experience:100ug_1P-LSD_(Oral)_%2B_Cannabis_-_Self_Realizations', [
        b('up', .35, { m: 'cold'  }),
        b('peak', .03, { m: 'melt', fx: { blur: .2 }  }),
        b('peak', .26, { fx: { wobble: .8, reverb: .8 }, sfx: 'rewind'  }),
        b('peak', .46, { m: 'panic'  }),
        b('peak', .62, { m: 'loop', fx: { pattern: .6 }  }),
        b('peak', .84, { fx: { sat: -.25 }, who: ['(A voice inside: this pain is telling you something.)'], use: [{ at: 'bed', label: 'Go to the corner by the bed', say: ['Curl up. Let it come.'] }] }),
        b('down', .5, { v: 'cartoon', w: .3  })
      ])
    ],

    psilocybin: [
      T('p-legs', 'Heavy legs, loud silence', 'Experience:_1.5g_Psilocybe_Cubensis_-_Analysis_of_body_and_mind', [
        b('up', .2, { fx: { speed: -.25 }  }),
        b('up', .6, { m: 'fall'  }),
        b('peak', .03, { fx: { sharp: .6, tunnel: .35 }  }),
        b('peak', .3, { fx: { bright: .18, time: .8 }, use: [{ at: 'window', label: 'Stand at the window', say: ['A breeze nearly knocks me over.'] }] }),
        b('peak', .55, { hear: 0.12, fx: { reverb: .7 }  }),
        b('peak', .75, { m: 'float'  }),
        b('down', .35, { m: 'forget', fx: { glow: .25 }, use: [{ at: 'water', label: 'Go for more water', say: ['Again. And the toilet. Again.'] }] })
      ]),
      T('p-pink', 'The pink tunnel', 'Experience:1.5_Grams_Psilocybe_Cubensis', [
        b('up', .6, { m: 'float'  }),
        b('peak', .02, { v: 'pinktunnel'  }),
        b('peak', .22, { v: 'pinktunnel', m: 'insight'  }),
        b('peak', .42, { place: 'greengrid', stay: 80  }),
        b('peak', .7, { v: 'greengrid', w: .45, fx: { glow: .6, white: .15 }, sfx: 'swell' }),
        b('peak', .88, {  }),
        b('down', .5, { fx: { glow: .2, anx: -.25 }  })
      ]),
      T('p-hall', 'The hall, the beach', 'Experience:_2g_Psilocybe_cubensis_(Lemon_Tek)_%2B_0.25mg_Cannabis_(Bong)_-_Passing_through_The_Doors_to_the_Eternal_Summer', [
        b('up', .25, { m: 'yawn', fx: { grain: .15 }  }),
        b('up', .75, { m: 'tracers'  }),
        b('peak', .02, { smoke: true, fx: { sat: .6, hue: .2 }, who: ['"You are not in a film. Drink some water."'] }),
        b('peak', .14, { fx: { melt: .35 }, use: [{ at: 'painting', label: 'Watch the painting', say: ['It keeps coming back to the surface.'] }] }),
        b('peak', .24, { m: 'fall'  }),
        b('peak', .32, { place: 'snow', var: 1, stay: 55  }),
        b('peak', .46, { m: 'skip'  }),
        b('peak', .5, { m: 'cold', fx: { thirst: .5 }  }),
        b('peak', .56, { hear: 0.8, place: 'goldhall', stay: 80, sfx: 'swell'  }),
        b('peak', .72, { place: 'voidspace', var: 2, stay: 50, m: 'presence', fx: { anx: .5, bright: -.2 }, use: [{ at: 'being', label: 'Put on the surf music', say: ['The floor tiles are splitting apart...'], advance: true }] }),
        b('peak', .86, { hear: 0.75, place: 'beach', stay: 110, sfx: 'water'  }),
        b('down', .5, { lie: true  }),
        b('after', .2, { who: ['"You had an out of body experience, mate."']  })
      ])
    ],

    mescaline: [
      T('mc-cliff', 'The boat, the cliff, the moon', 'Experience:45cm_x_4.5cm_San_Pedro_Cactus', [
        b('onset', .3, {  }),
        b('up', .55, { fx: { muffle: .3 }  }),
        b('peak', .02, { place: 'clifftop', stay: 80, fx: { sat: .6 }  }),
        b('peak', .38, { place: 'wheelhouse', stay: 70, fx: { sway: .3, warm: .3 }  }),
        b('peak', .68, { place: 'clifftop', stay: 80, sfx: 'swell'  }),
        b('down', .5, { m: 'insight' })
      ], { mute: { hue: .3 } })
    ],

    twocb: [
      T('cb-hotel', 'Waves in a hotel room', 'Experience:_15mg_2C-B_(oral)_-_A_pleasant_low-dose_evening_with_Nexus', [
        b('up', .2, { m: 'cold'  }),
        b('up', .7, { fx: { syn: .45 }, use: [{ at: 'mirror', label: 'Look in the mirror', say: ['Big black eyes. Nothing strange besides.'] }] }),
        b('peak', .02, { place: 'lounge', var: 1, stay: 110, fx: { pattern: .35, warm: .3 }  }),
        b('peak', .52, { v: 'mandala', w: .45, eyes: .4, lie: true  }),
        b('peak', .78, { m: 'laugh', fx: { glow: .4 }  }),
        b('down', .5, { m: 'breathing'  })
      ], { mute: { confuse: .2 } }),
      T('cb-rave', 'Could not stop dancing', 'Experience:25mg_2C-B_-_Hard_raving_at_home', [
        b('up', .2, { m: 'panic', fx: { bpm: 20, jitter: .3, sick: .6 }  }),
        b('up', .65, { m: 'laugh', fx: { breathe: .4 }  }),
        b('peak', .03, { m: 'tracers', fx: { pattern: .4 }  }),
        b('peak', .22, { fx: { syn: .8, speed: .35, bpm: 30 }, use: [{ at: 'radio', label: 'Turn to the music', say: ['LOUDER.'] }] }),
        b('peak', .48, { v: 'mandala', w: .6, fx: { jitter: .45, syn: .8 }, sfx: 'swell' }),
        b('peak', .74, { fx: { syn: .7, temp: .9, speed: .3 }, m: 'jaw'  }),
        b('down', .4, { m: 'laugh'  })
      ], { mute: { confuse: .3 } }),
      T('cb-basement', 'Colour static in the basement', 'Experience:_32mg_2C-B_-_Bromo_Mescaline', [
        b('up', .3, { fx: { anx: .2 } }),
        b('up', .75, { fx: { warp: .2, trails: .3 }  }),
        b('peak', .03, { hear: 0, place: 'lounge', var: 0, stay: 100, fx: { ring: .6 }  }),
        b('peak', .34, { v: 'mandala', w: .45, eyes: .45, fx: { grain: .5, wobble: .4 }  }),
        b('peak', .55, { fx: { slice: .2, sway: .2 }  }),
        b('peak', .72, { place: 'lounge', var: 0, stay: 55, fx: { glow: .45, anx: -.3 }, m: 'insight'  }),
        b('down', .35, {  }),
        b('after', .2, {  })
      ], { mute: { confuse: .4 } })
    ],

    mdma: [
      T('md-figures', 'Figures in the dark', 'Experience:250mg_MDMA_(oral)_-_Pareidolia_%26_paranoia', [
        b('up', .7, {  }),
        b('peak', .04, { fx: { glow: .5, anx: -.3 }  }),
        b('peak', .22, { fx: { fov: .15 }, use: [{ at: 'mirror', label: 'Check your eyes', say: ['A grey spot beside the pupil. Gone when I look again.'] }] }),
        b('peak', .36, { m: 'presence', fx: { figure: .7, bright: -.35, faces: .4 }, who: ['"..."'], use: [{ at: 'travel', label: 'Hold E to throw the bags out and leave', say: ['Binned. Go for a walk.'], hold: 2, advance: true }] }),
        b('peak', .54, { place: 'suburb', var: 0, stay: 70, fx: { slice: .2, trails: .5 }  }),
        b('peak', .76, { place: 'classroom', stay: 80  }),
        b('down', .3, { place: 'station', stay: 80  }),
        b('after', .45, { m: 'jaw'  })
      ])
    ],

    // ---------- combinations ----------
    'lsd+nitrous': [
      T('ln-cog', 'A cog in a larger mind', 'Experience:400ug_LSD_%2B_weed_%2B_nitrous_--_Fundamental_insights_into_the_universe', [
        b('up', .3, { fx: { white: .4 }, sfx: 'swell' }),
        b('peak', .03, { fx: { stutter: .45 }, v: 'mandala', w: .65  }),
        b('peak', .3, { place: 'gear', stay: 45  }),
        b('peak', .55, { v: 'mandala'  }),
        b('peak', .72, { place: 'orbit', var: 4, stay: 60  }),
        b('down', .1, { place: 'ascent', var: 0, stay: 35, m: 'insight' })
      ]),
      T('ln-two', 'Two streams snap together', 'Experience:5_tabs_LSD_%2B_cannabis_%2B_nitrous_-_A_lover%27s_ego_death', [
        b('up', .3, { place: 'goldhall', stay: 40  }),
        b('peak', .03, { v: 'twoselves', who: ['"Are you feeling this too?"']  }),
        b('peak', .3, { fx: { sharp: .9, speed: -.6 }  }),
        b('peak', .45, { v: 'twoselves', fx: { white: .2 }, sfx: 'swell' }),
        b('peak', .68, { place: 'orbit', var: 4, stay: 55  }),
        b('down', .15, { v: 'twoselves', w: .4  })
      ])
    ],
    'mdma+twocb': [
      T('mt-joke', 'The woman in the green gown', 'Experience:150mg_MDMA_%2B_20mg_2C-B_-_I_designed_it_this_way_myself', [
        b('onset', .5, { m: 'eyes', fx: { breathe: .35, glow: .4 }  }),
        b('up', .15, { m: 'panic', who: ['"Breathe with me. In... and out."'], fx: { sick: .7 }  }),
        b('up', .6, { m: 'retch', who: ['"Now. Take the other one. There is still time."']  }),
        b('peak', .03, { v: 'mandala', w: .55, lie: true, eyes: .4  }),
        b('peak', .22, { place: 'voidspace', var: 3, being: 1, stay: 75, sfx: 'swell', who: ['"Why hello, sugar."', '"I\'m the Dark Seductress. Let\'s mend what hurts."'] }),
        b('peak', .46, { m: 'insight'  }),
        b('peak', .6, { m: 'float'  }),
        b('peak', .76, { place: 'orbit', var: 4, stay: 55, m: 'loop', who: ['"All there is."', '"Is all. There I."', '"Myself."']  }),
        b('down', .6, { m: 'hunger'  })
      ])
    ]
  };

  // keep each substance's general colour wash from repainting the reported scenes
  const CALM = {
    salvia: { hue: .3 }, dmt: { hue: .12 }, psilocybin: { hue: .35 }, lsd: { hue: .6 }, mescaline: { hue: .3 },
    ketamine: { sat: .2, tunnel: .15, blur: .35, grain: .4 }, dxm: { tunnel: .4, sat: .5 }
  };
  for (const key in CALM) for (const trip of TRIPS[key]) trip.mute = { ...CALM[key], ...trip.mute };

  // Which strengths can take you to another place. Salvia is known for it at any strength
  // and datura is a deliriant at any; DMT does it from a full dose up; everything else only
  // when it is far too much.
  const PLACES_FROM = { salvia: ['light', 'strong', 'over'], datura: ['light', 'strong', 'over'], dmt: ['strong', 'over'] };
  window.goesPlaces = (id, strength) => (PLACES_FROM[id] || ['over']).includes(strength);

  // Which report-based trips could apply to what has just been taken.
  window.tripPool = (id, inSystem) => {
    for (const key in TRIPS) {
      if (!key.includes('+')) continue;
      const pair = key.split('+');
      if (pair.includes(id) && inSystem.includes(pair.find(p => p !== id))) return TRIPS[key];
    }
    return TRIPS[id] || [];
  };
})();
