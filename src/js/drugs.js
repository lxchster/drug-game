// Substance definitions. Everything here is an artistic approximation of reported
// experiences. There is deliberately no dosing or usage information.
//
// Effect channels (0 = sober). "peak" follows the main high, "after" follows the comedown.
//   Vision : warp breathe hue sat bright warm chroma trails double blur tunnel
//            pattern fractal grain glow sharp nod hole figure
//   Body   : sway spin fov jitter lag speed(-slower/+faster) confuse
//   Sound  : muffle reverb wobble ring
//   Vitals : bpm temp resp anx thirst   |  time (+ = time drags, - = time flies)
//   Danger : depress (breathing suppression)  blackout

window.SUBSTANCES = [
  {
    id: 'caffeine', name: 'Caffeine', icon: '☕', category: 'Stimulant', color: '#c8955a',
    blurb: 'The everyday one. Sharper, faster, a bit edgy.',
    duration: 150, hours: 5, curve: [0.06, 0.22, 0.55, 0.8],
    peak: { sharp: .7, sat: .12, bright: .06, jitter: .25, speed: .12, bpm: 18, anx: .18, time: -.1, resp: 2 },
    after: { blur: .12, sat: -.12, speed: -.08, anx: .08, nod: .12 },
    overdo: { jitter: .7, anx: .5, bpm: 30, ring: .2 },
    thoughts: {
      onset: ['Nothing yet.', 'Warm cup, warm hands.'],
      up: ['Okay. Brain is switching on.', 'I could tidy this whole room.'],
      peak: ['Focused. Very focused.', 'Why is my leg bouncing?', 'Did I already check my phone?'],
      down: ['The shine is wearing off.', 'Bit of a headache.'],
      after: ['I could nap. Or have another.', 'Tired in a flat, grey way.']
    },
    over: ['My heart is doing something weird.', 'Hands will not stay still.'],
    facts: [
      'Blocks adenosine, the chemical that builds up and makes you feel sleepy. It hides tiredness rather than removing it.',
      'Half-life is around five hours, so an afternoon drink can still disrupt sleep at night.',
      'Large amounts, especially from powders or pills, can cause dangerous heart rhythms.'
    ]
  },
  {
    id: 'nicotine', name: 'Nicotine', icon: '🚬', category: 'Stimulant', color: '#9aa0a6',
    blurb: 'A short head rush, then wanting the next one.',
    duration: 100, hours: 1.5, curve: [0.02, 0.1, 0.3, 0.55],
    peak: { spin: .22, tunnel: .25, sharp: .35, bpm: 16, sway: .2, ring: .15, blur: .1 },
    after: { anx: .45, jitter: .25, sat: -.15, grain: .1, time: .35 },
    overdo: { spin: .5, tunnel: .3, blur: .3, anx: .2 },
    thoughts: {
      onset: ['Quick one.'],
      up: ['Whoa. Head rush.', 'Room tipped for a second.'],
      peak: ['Calm... or is it just relief?', 'Dizzy, kind of nice, kind of sick.'],
      down: ['Already gone?', 'That did not last.'],
      after: ['I want another one.', 'Restless. Irritable.', 'Maybe just one more.']
    },
    over: ['Queasy. Cold sweat.'],
    facts: [
      'One of the most habit-forming substances there is; the short duration trains you to repeat it.',
      'Much of the "calm" people feel is withdrawal from the previous use being relieved.',
      'Smoking is a leading cause of preventable death. Quit services roughly multiply your chances of stopping.'
    ]
  },
  {
    id: 'alcohol', name: 'Alcohol', icon: '🍺', category: 'Depressant', color: '#e0a526',
    blurb: 'Loose and warm. Then clumsy, spinning, and tomorrow.',
    duration: 240, hours: 10, curve: [0.04, 0.25, 0.5, 0.74],
    peak: { double: .65, blur: .4, sway: .75, lag: .42, warm: .35, tunnel: .25, speed: -.15, confuse: .45, muffle: .4, spin: .2, anx: -.25, bpm: 10, temp: .2, time: -.35, depress: .55, nod: .12 },
    after: { sat: -.4, bright: .28, blur: .15, ring: .45, anx: .5, speed: -.3, nod: .18, bpm: 14, thirst: .9, sway: .15 },
    overdo: { spin: .75, double: .35, nod: .35, blackout: 1, depress: .45, confuse: .35, anx: .2 },
    thoughts: {
      onset: ['First one goes down easy.', 'Long week.'],
      up: ['I am actually really funny.', 'Everything is a bit softer.', 'I should text someone!'],
      peak: ['I am totally fine to... what was I doing?', 'Floor keeps moving.', 'Love this song. Love everyone.', 'Which phone is the real one?'],
      down: ['Why did I say that?', 'Need to sit down.'],
      after: ['My skull is two sizes too small.', 'Never again.', 'So thirsty.', 'What did I send last night...']
    },
    over: ['The room will not stop spinning.', 'I am going to be sick.', '...where did the time go?'],
    facts: [
      'It slows reaction time and judgement well before you feel drunk, and confidence rises as ability falls.',
      'Memory blackouts mean the brain stopped recording, even while you seem awake.',
      'Someone who cannot be woken, is breathing slowly or irregularly, or is blue or clammy needs emergency help. Put them on their side and stay.',
      'For heavy dependent drinkers, stopping suddenly can be medically dangerous. Get a doctor involved.'
    ]
  },
  {
    id: 'cannabis', name: 'Cannabis', icon: '🌿', category: 'Cannabinoid', color: '#6fbf5b',
    blurb: 'Time stretches, music deepens, thoughts loop.',
    duration: 230, hours: 4, curve: [0.04, 0.2, 0.55, 0.82],
    peak: { sat: .35, warm: .18, glow: .45, trails: .25, breathe: .12, tunnel: .22, lag: .22, reverb: .5, speed: -.22, bpm: 24, time: .75, confuse: .3, thirst: .55, nod: .12, anx: .08, grain: .08 },
    after: { nod: .35, blur: .18, speed: -.2, sat: -.1, time: .2, thirst: .3 },
    overdo: { anx: .75, figure: .8, bpm: 35, tunnel: .45, spin: .3, confuse: .4, time: .3, grain: .2 },
    thoughts: {
      onset: ['Is it working?', 'I do not feel anything.'],
      up: ['Oh. There it is.', 'My eyes feel heavy and huge.', 'Colours are kind of... nice.'],
      peak: ['How long has this song been playing? An hour?', 'Wait, what was I just thinking?', 'Snacks. Immediately.', 'The couch and I are one organism.', 'Did I say that out loud?'],
      down: ['Floating back down.', 'Sleepy.'],
      after: ['Foggy.', 'I forgot to reply to everyone.']
    },
    over: ['Everyone can tell. Can everyone tell?', 'My heart is so loud.', 'Is someone in the corner?', 'What if it never stops?'],
    facts: [
      'Today\'s products are often far stronger than in past decades, which makes panic and psychosis more likely.',
      'Edibles take much longer to start, so people often take more too early and get overwhelmed.',
      'Frequent use in teens and young adults is linked to memory problems, dependence and higher psychosis risk.',
      'It impairs driving, and the effect on judgement of time and distance is real.'
    ]
  },
  {
    id: 'psilocybin', name: 'Magic mushrooms', icon: '🍄', category: 'Psychedelic', color: '#c46ad8',
    blurb: 'The room breathes. Feelings get very large.',
    duration: 300, hours: 6, curve: [0.06, 0.28, 0.62, 0.86],
    peak: { warp: .55, breathe: .75, hue: .35, sat: .55, warm: .25, trails: .45, pattern: .35, fractal: .65, glow: .45, chroma: .2, fov: .2, reverb: .55, wobble: .35, time: .85, confuse: .35, bpm: 12, temp: .2, anx: .12, speed: -.1 },
    after: { glow: .22, sat: .15, nod: .15, speed: -.1, anx: -.1, breathe: .06 },
    overdo: { warp: .45, fractal: .3, anx: .65, figure: .7, tunnel: .35, confuse: .45, pattern: .3, sat: -.2 },
    thoughts: {
      onset: ['Stomach feels odd.', 'Yawning a lot.'],
      up: ['Is the wall... inhaling?', 'The light has texture.', 'Something is starting and I cannot pause it.'],
      peak: ['The plant knows I am looking.', 'Everything is connected, obviously.', 'I want to cry and I am not sad.', 'What is a "room", really?', 'I have been here forever.'],
      down: ['The edges are coming back.', 'That was a lot.'],
      after: ['Quiet. Tender.', 'I should call my mum.']
    },
    over: ['I cannot remember being normal.', 'The shadows are leaning in.', 'I need this to stop and it will not.'],
    facts: [
      'Effects depend heavily on mindset and surroundings; the same experience can swing from wonder to terror.',
      'Picking wild mushrooms is dangerous: some look-alikes cause fatal liver failure.',
      'Risk is much higher for anyone with a personal or family history of psychosis or bipolar disorder.',
      'Research into therapy uses screening and trained support, which is very different from using alone.'
    ]
  },
  {
    id: 'lsd', name: 'LSD', icon: '🌀', category: 'Psychedelic', color: '#42d4e8',
    blurb: 'Electric geometry and trails, for a very long time.',
    duration: 360, hours: 12, curve: [0.05, 0.22, 0.65, 0.88],
    peak: { warp: .4, breathe: .45, hue: .7, sat: .75, chroma: .55, trails: .8, pattern: .75, fractal: .55, glow: .35, sharp: .35, fov: .3, reverb: .4, wobble: .45, ring: .1, time: .9, bpm: 14, temp: .3, anx: .18, jitter: .15, confuse: .35 },
    after: { grain: .22, nod: .08, trails: .15, anx: .12, hue: .06, time: .2 },
    overdo: { anx: .65, figure: .5, confuse: .5, warp: .35, pattern: .25, hue: .3, double: .25 },
    thoughts: {
      onset: ['Nothing... nothing...', 'Is this a dud?'],
      up: ['Edges are shimmering.', 'My hand leaves copies of itself.'],
      peak: ['The carpet is a calculator.', 'I can see the sound.', 'I understood something huge and lost it.', 'It has been four minutes??', 'Who is the one noticing this?'],
      down: ['Still going. Still going.', 'I would like to sleep now. I cannot.'],
      after: ['Mind is buzzing at 4am.', 'Wrung out.']
    },
    over: ['The loop again. I said this already.', 'I am not sure I exist.', 'Do not look at the mirror.'],
    facts: [
      'It lasts around half a day or more, and there is no off switch once it starts.',
      'Things sold as LSD can be other drugs that are far more dangerous. Testing services exist in some places.',
      'Bad trips can cause lasting anxiety; rarely, visual disturbances persist for months (HPPD).',
      'Lithium and some other medicines combined with psychedelics have caused seizures.'
    ]
  },
  {
    id: 'mdma', name: 'MDMA', icon: '💗', category: 'Empathogen / stimulant', color: '#ff5fa2',
    blurb: 'A wave of warmth and connection, then a grey few days.',
    duration: 260, hours: 6, curve: [0.1, 0.28, 0.6, 0.76],
    peak: { warm: .55, glow: .85, sat: .5, bright: .1, trails: .3, chroma: .2, jitter: .45, speed: .22, reverb: .45, bpm: 45, temp: 1.2, resp: 5, anx: -.4, time: -.35, thirst: .8, breathe: .1, blur: .12, fov: .15 },
    after: { sat: -.75, bright: -.18, anx: .6, speed: -.28, blur: .15, nod: .2, muffle: .3, time: .5, grain: .12 },
    overdo: { temp: 1.8, bpm: 35, jitter: .5, grain: .25, anx: .55, double: .3, confuse: .45, tunnel: .35 },
    thoughts: {
      onset: ['Waiting.', 'A little nervous.'],
      up: ['Butterflies. Big ones.', 'Oh, that is a wave.'],
      peak: ['I love this. I love YOU. Who are you?', 'Music is touching my skin.', 'My jaw is working overtime.', 'Everything is forgiven.', 'Need to move!'],
      down: ['Do not go yet.', 'Getting cold. And hot.'],
      after: ['Why does everything feel pointless?', 'Brain feels scooped out.', 'It is just chemistry. Wait it out.']
    },
    over: ['So hot. Cannot think.', 'Vision is flickering.', 'My heart will not slow down.'],
    facts: [
      'Overheating is a major cause of death. Drinking far too much water can also be fatal.',
      'Pills and powders vary hugely in strength and often contain other substances.',
      'The low mood afterwards reflects depleted brain chemistry and can last days.',
      'Mixing with some antidepressants can cause serotonin syndrome, a medical emergency.'
    ]
  },
  {
    id: 'cocaine', name: 'Cocaine', icon: '⚡', category: 'Stimulant', color: '#e8f4ff',
    blurb: 'Brief, glassy confidence. A hard drop. Craving.',
    duration: 130, hours: 1.5, curve: [0.02, 0.1, 0.35, 0.52],
    peak: { sharp: .9, bright: .24, sat: -.1, speed: .42, jitter: .55, bpm: 50, temp: .6, resp: 5, anx: -.2, tunnel: .35, time: -.45, ring: .2, fov: -.12 },
    after: { sat: -.55, bright: -.2, anx: .8, grain: .25, speed: -.2, jitter: .25, time: .5, nod: .08 },
    overdo: { bpm: 55, jitter: .5, anx: .7, figure: .5, grain: .3, ring: .5, tunnel: .35 },
    thoughts: {
      onset: ['Numb.', 'Here we go.'],
      up: ['Yes. YES. I have ideas.', 'I should explain my business plan.'],
      peak: ['I am the most interesting person alive.', 'Talk faster. Listen less.', 'Totally in control.'],
      down: ['It is fading already?', 'Where is the rest?'],
      after: ['Just a bit more and I will feel right.', 'Hollow.', 'Why did I spend that much?', 'Cannot sleep, cannot enjoy anything.']
    },
    over: ['Chest is tight.', 'Was that a siren? Is it for me?', 'Something is crawling on my arm.'],
    facts: [
      'Can trigger heart attack or stroke in young, healthy people, even on first use.',
      'The short high and steep comedown drive repeated use in one session and rapid dependence.',
      'Supply is frequently cut with other drugs, sometimes including fentanyl.',
      'Chest pain, seizure or severe overheating means call emergency services immediately.'
    ]
  },
  {
    id: 'ketamine', name: 'Ketamine', icon: '🕳️', category: 'Dissociative', color: '#7d8cff',
    blurb: 'You drift away from your own body.',
    duration: 160, hours: 2, curve: [0.04, 0.18, 0.5, 0.72],
    peak: { fov: .75, double: .35, blur: .25, sway: .55, spin: .25, trails: .6, grain: .15, muffle: .6, reverb: .8, wobble: .5, lag: .55, speed: -.45, confuse: .55, sat: -.35, time: .65, bpm: 8, anx: -.1, breathe: .25, depress: .3, hole: .25, tunnel: .35 },
    after: { sway: .25, blur: .2, nod: .12, confuse: .15 },
    overdo: { hole: .85, lag: .3, confuse: .35, speed: -.35, depress: .25, anx: .25 },
    thoughts: {
      onset: ['Slight tingle.'],
      up: ['My legs are very far away.', 'The ceiling is receding.'],
      peak: ['Whose hands are those?', 'I am a camera in a corner.', 'The room is a diorama.', 'Words are... shapes.'],
      down: ['Reassembling.', 'Oh right. I have a body.'],
      after: ['Wobbly.', 'Was that real?']
    },
    over: ['there is no here', 'i was a person once', 'folding. folding. folding.'],
    facts: [
      'Removes coordination and pain awareness, so falls, injuries and drowning are real dangers.',
      'Regular use can permanently damage the bladder and kidneys.',
      'Combined with alcohol or other sedatives, it can stop breathing or cause choking on vomit.',
      'Medical use happens with monitoring; recreational use does not have that safety net.'
    ]
  },
  {
    id: 'opioid', name: 'Opioids', icon: '🌙', category: 'Depressant', color: '#b59b7a',
    blurb: 'Heavy, soft nothing. The most dangerous door here.',
    duration: 220, hours: 6, curve: [0.04, 0.18, 0.5, 0.7],
    peak: { warm: .6, glow: .5, blur: .35, nod: .7, tunnel: .45, muffle: .55, reverb: .3, speed: -.45, lag: .3, bpm: -14, temp: -.3, resp: -6, anx: -.7, time: .3, depress: .95, confuse: .25, sway: .2 },
    after: { sat: -.7, anx: .75, jitter: .5, grain: .3, bright: .1, bpm: 22, temp: .4, speed: -.25, chroma: .12, time: .8, thirst: .3 },
    overdo: { nod: .35, depress: .85, resp: -5, tunnel: .35, blur: .25 },
    thoughts: {
      onset: ['...'],
      up: ['Warm. Like a bath from inside.', 'Nothing hurts.'],
      peak: ['Nothing matters, gently.', 'I will just close my eyes.', 'So itchy. So fine.', 'Breathing is... optional?'],
      down: ['The cold is coming back.', 'No. Not yet.'],
      after: ['Everything aches.', 'Skin is crawling.', 'I would do anything to feel okay again.']
    },
    over: ['can’t... keep... awake', 'so far down'],
    facts: [
      'Overdose stops breathing. Snoring, gurgling, blue lips or being unwakeable is an emergency.',
      'Naloxone reverses opioid overdose and is available without a prescription in many places. It wears off, so still call an ambulance.',
      'Fentanyl and similar drugs are hidden in counterfeit pills and powders; tiny amounts can kill.',
      'Tolerance drops quickly after a break, which is when many fatal overdoses happen.',
      'Effective treatment exists, including methadone and buprenorphine.'
    ]
  },
  {
    id: 'benzo', name: 'Benzodiazepines', icon: '💊', category: 'Sedative', color: '#a8d8d0',
    blurb: 'Anxiety switches off. So does memory.',
    duration: 220, hours: 12, curve: [0.06, 0.25, 0.55, 0.78],
    peak: { blur: .3, sat: -.3, muffle: .5, sway: .5, lag: .45, speed: -.35, confuse: .6, nod: .45, anx: -.85, bpm: -8, resp: -2, time: -.6, depress: .45, double: .2 },
    after: { anx: .65, ring: .3, bright: .15, confuse: .2, jitter: .2, nod: .15 },
    overdo: { blackout: 1, nod: .35, confuse: .35, depress: .35, sway: .3 },
    thoughts: {
      onset: ['Still wound up.'],
      up: ['Shoulders dropping.', 'Huh. I do not care.'],
      peak: ['Everything is fine. Probably.', 'I am not even affected.', 'What day is it?', 'Did I eat?'],
      down: ['Fuzzy.', 'Missing a chunk of the evening.'],
      after: ['Anxiety is back, and louder.', 'Maybe another to take the edge off.']
    },
    over: ['...what?', 'How did I get over here?'],
    facts: [
      'People often feel unaffected while being badly impaired and not forming memories.',
      'With alcohol or opioids, they can stop breathing. This combination causes many deaths.',
      'Dependence can build within weeks, and sudden withdrawal can cause seizures. Taper only with medical help.',
      'Counterfeit pills are common and unpredictable.'
    ]
  },
  {
    id: 'nitrous', name: 'Nitrous oxide', icon: '🎈', category: 'Inhalant', color: '#8ff0ff',
    blurb: 'Half a minute of wah-wah-wah, then gone.',
    duration: 50, hours: 0.1, curve: [0.02, 0.1, 0.45, 0.75],
    peak: { wobble: 1, reverb: .9, muffle: .45, ring: .55, trails: .65, tunnel: .65, blur: .3, spin: .3, breathe: .55, pattern: .3, lag: .4, speed: -.4, confuse: .5, bpm: 14, anx: -.2, time: .7, hole: .15 },
    after: { sway: .15, blur: .12, ring: .15 },
    overdo: { blackout: .7, hole: .35, tunnel: .3, grain: .35, depress: .5 },
    thoughts: {
      onset: ['...'],
      up: ['wah wah wah wah'],
      peak: ['I GET IT. The universe is a... a...', 'wob wob wob'],
      down: ['What did I get? Gone.'],
      after: ['Was that it?', 'Slight headache.']
    },
    over: ['grey... grey...'],
    facts: [
      'It displaces oxygen; fainting, falls and suffocation are the immediate risks.',
      'Heavy or repeated use disables vitamin B12 and can cause lasting nerve damage and trouble walking.',
      'Gas straight from a pressurised container can freeze the throat and lungs.',
      'Numbness or tingling in hands or feet after use needs a doctor promptly.'
    ]
  },

  // The entries below are shaped by recurring themes in public experience reports
  // and published surveys of users, paraphrased rather than quoted.
  {
    id: 'salvia', name: 'Salvia', icon: '🍃', category: 'Atypical dissociative', color: '#4fa86a',
    blurb: 'Seconds to arrive. The room folds, pulls you sideways, and you forget there was ever a you.',
    duration: 80, hours: 0.5, curve: [0.02, 0.09, 0.42, 0.66],
    peak: { fold: 1, pull: .9, warp: .55, breathe: .3, trails: .35, reverb: .65, wobble: .55, lag: .5, speed: -.6, confuse: .85, time: .9, fov: .2, bpm: 16, thirst: .2, anx: .35, sway: .5 },
    after: { sway: .2, confuse: .2, glow: .2, nod: .08, thirst: .2 },
    overdo: { fold: .3, hole: .35, anx: .4, confuse: .3, figure: .45, blackout: .5 },
    thoughts: {
      onset: ['Is that it?'],
      up: ['Oh no. Fast.', 'Something is pulling me to the left.'],
      peak: ['The room is a page and it is turning.', 'I have always been part of this couch.', 'Wait. Did I take something?', 'There are rows and rows of this moment.', 'Someone is laughing. Me?', 'There was never a room.'],
      down: ['A room. I remember rooms.', 'I am a person. With a name.'],
      after: ['Sweating.', 'How long was I gone? Minutes?', 'I cannot put any of it into words.']
    },
    over: ['where do I end', 'I am being zipped up', 'forever sideways'],
    facts: [
      'It acts very differently from classic psychedelics and often produces complete loss of awareness of the real room.',
      'People may stand, walk or thrash without knowing it, so falls, burns and other injuries are the main immediate danger.',
      'Many people describe it as deeply unpleasant or frightening and never repeat it.',
      'Its legal status differs between places; it is banned in many.'
    ]
  },
  {
    id: 'dxm', name: 'DXM', icon: '🧴', category: 'Dissociative', color: '#d8556a',
    blurb: 'A cough medicine ingredient. Choppy vision, rubber legs, itching, distance.',
    duration: 260, hours: 7, curve: [0.1, 0.3, 0.62, 0.82],
    peak: { stutter: .65, sway: .65, lag: .45, confuse: .5, double: .25, blur: .22, speed: -.35, muffle: .3, reverb: .55, wobble: .35, trails: .25, hole: .2, bpm: 20, temp: .3, time: .55, nod: .12, fov: .25 },
    after: { nod: .2, confuse: .2, sat: -.3, anx: .2, sway: .2, stutter: .08 },
    overdo: { hole: .55, anx: .45, stutter: .2, bpm: 25, temp: .8, depress: .35, confuse: .3, spin: .3 },
    thoughts: {
      onset: ['That tasted awful.', 'Stomach is not happy.'],
      up: ['Why am I so itchy?', 'Head feels a long way up.'],
      peak: ['I am walking like a wind-up robot.', 'The world only updates a few times a second.', 'This song has a basement I never heard.', 'My hands are rented.', 'Itch. Itch. Itch.'],
      down: ['Frames are filling back in.'],
      after: ['Hungover in a flat, chemical way.', 'Slow all day.']
    },
    over: ['I am going to be sick.', 'Cannot feel where the floor is.', 'Too hot. Heart is pounding.'],
    facts: [
      'Many cough and cold products also contain other drugs, such as paracetamol or decongestants, which can cause organ damage or death in large amounts.',
      'With many antidepressants and some other medicines it can cause serotonin syndrome, a medical emergency.',
      'Some people break it down far more slowly than others, so effects are very unpredictable.',
      'Poison control or emergency services should be called for severe agitation, overheating, seizures or unresponsiveness.'
    ]
  },
  {
    id: 'datura', name: 'Datura', icon: '🌼', category: 'Deliriant (poisonous)', color: '#e9e3c2',
    blurb: 'Not a trip but a poisoning. You cannot tell what is real, and you may remember none of it.',
    duration: 340, hours: 36, curve: [0.08, 0.25, 0.72, 0.9],
    peak: { delirium: 1, bugs: .6, blur: .4, readblur: 1, confuse: .85, temp: 1.4, bpm: 45, thirst: 1, anx: .45, sway: .4, lag: .3, speed: -.2, nod: .18, figure: .55, time: .4, warp: .08, bright: .18, grain: .15, muffle: .2 },
    after: { readblur: .7, confuse: .4, nod: .3, thirst: .5, anx: .25, blur: .2, bright: .2, delirium: .15 },
    overdo: { delirium: .25, temp: 1.3, anx: .4, blackout: .8, depress: .45, bpm: 30, tunnel: .3 },
    thoughts: {
      onset: ['Mouth is a bit dry.', 'Nothing is happening.'],
      up: ['So thirsty.', 'Why can I not read that?', 'Bright. Too bright.'],
      peak: ['Sorry, what did you say?', 'Of course they are here. They live here.', 'I was just smoking. Where did it go?', 'My mouth is full of sand.', 'Keep brushing them off. They come back.', 'Everything is completely normal.', 'What was I looking for?'],
      down: ['Who was I talking to?', 'My eyes still will not focus.'],
      after: ['A whole day is gone.', 'Was anyone here? Anyone at all?', 'I never want that again.']
    },
    over: ['burning up', 'heart will not slow', 'cannot swallow'],
    facts: [
      'Every part of the plant is toxic, and strength varies hugely between plants and even between seeds. There is no safe amount.',
      'It can cause dangerous heart rhythms, overheating, urinary retention, seizures, coma and death.',
      'In delirium people cannot tell hallucinations from reality, and many serious injuries and drownings happen that way.',
      'Anyone affected needs emergency medical care. Blurred vision and confusion can last for days.'
    ]
  },
  {
    id: 'dph', name: 'Diphenhydramine', icon: '🕷️', category: 'Deliriant (antihistamine)', color: '#8d6a9f',
    blurb: 'A sleep and allergy medicine that, in excess, turns heavy, itchy and full of things that are not there.',
    duration: 240, hours: 10, curve: [0.1, 0.28, 0.64, 0.84],
    peak: { delirium: .7, bugs: .75, jitter: .45, nod: .45, confuse: .6, blur: .3, readblur: .8, thirst: .8, bpm: 30, temp: .6, anx: .55, sway: .35, speed: -.32, figure: .8, sat: -.4, grain: .25, time: .8, muffle: .25 },
    after: { nod: .4, sat: -.3, confuse: .3, anx: .2, readblur: .3, speed: -.15 },
    overdo: { figure: .2, anx: .35, blackout: .7, bpm: 35, depress: .4, delirium: .3, temp: .6 },
    thoughts: {
      onset: ['Getting drowsy.'],
      up: ['Legs feel like wet concrete.', 'I cannot get comfortable.'],
      peak: ['Tall shadow with a hat. Do not look.', 'Something with too many legs.', 'My legs will not stop.', 'So tired. Cannot sleep.', 'Someone just said my name.', 'I dropped my... what did I drop?'],
      down: ['Heavy. Miserable.'],
      after: ['Brain is full of glue.', 'Why would anyone do that on purpose?']
    },
    over: ['chest is racing', 'he is closer now', 'cannot wake up properly'],
    facts: [
      'Being sold over the counter does not make large amounts safe.',
      'Overdose can cause seizures, severe heart rhythm disturbance, coma and death. Online "challenges" have killed teenagers.',
      'Heavy long-term use of this family of medicines is associated with memory problems.',
      'Call emergency services or poison control if someone has taken too much, even if they seem only sleepy.'
    ]
  },
  {
    id: 'dmt', name: 'DMT', icon: '👁️', category: 'Psychedelic', color: '#ff8a3d',
    blurb: 'A rising whine, then somewhere else entirely, then back before the song ends.',
    duration: 85, hours: 0.3, curve: [0.03, 0.16, 0.52, 0.74],
    peak: { hyper: 1, fractal: .9, pattern: .8, hue: .55, sat: .8, warp: .6, breathe: .5, glow: .5, chroma: .4, ring: .75, reverb: .85, wobble: .4, lag: .3, speed: -.75, bpm: 35, anx: .25, confuse: .6, time: 1.1, trails: .35 },
    after: { glow: .35, sat: .25, trails: .1, anx: -.1 },
    overdo: { hyper: .15, anx: .5, hole: .25, confuse: .2 },
    thoughts: {
      onset: ['A high whine, getting higher.'],
      up: ['Everything is crystallising.', 'Here it comes. All of it.'],
      peak: ['This room is inside a bigger room.', 'They are showing me something.', 'It is made out of language.', 'They seem pleased I came.', 'I know this place. How?', 'Do not look away.'],
      down: ['The walls are coming back.', 'Hold on to it...'],
      after: ['The ceiling is so... flat.', 'It is slipping away like a dream.', 'That was ten minutes?']
    },
    over: ['too much too much', 'I am not allowed here', 'am I dead'],
    facts: [
      'Heart rate and blood pressure jump sharply, which is risky for anyone with heart trouble.',
      'Brews that combine it with MAO inhibitors interact dangerously with many medicines and some foods.',
      'The intensity can leave people shaken or confused about what is real for a long time.',
      'Meeting "beings" is a very common report. That it feels real is not evidence that it was.'
    ]
  },
  {
    id: 'mescaline', name: 'Mescaline', icon: '🌵', category: 'Psychedelic', color: '#7bbf8a',
    blurb: 'A queasy start, then a very long, warm, jewel-coloured day.',
    duration: 340, hours: 12, curve: [0.12, 0.32, 0.66, 0.86],
    peak: { warp: .28, breathe: .4, hue: .25, sat: .95, warm: .5, glow: .55, pattern: .45, fractal: .35, trails: .22, sharp: .45, bpm: 20, temp: .5, time: .6, fov: .1, reverb: .3, jitter: .18, anx: .05 },
    after: { glow: .2, sat: .22, nod: .15 },
    overdo: { anx: .45, confuse: .4, warp: .35, tunnel: .3, temp: .5, spin: .3, figure: .3 },
    thoughts: {
      onset: ['This part is just nausea.', 'Waiting. Queasy.'],
      up: ['Colours are warming up.'],
      peak: ['Colour has weight.', 'The grain in that wood is ancient.', 'I am grateful for a cup.', 'Everything is lit from inside.', 'Hours of this left. Good.'],
      down: ['Softening, slowly.'],
      after: ['Tired and clear.', 'Still glowing a little.']
    },
    over: ['The nausea will not lift.', 'Too bright, too much.'],
    facts: [
      'Nausea and vomiting are common, and the experience can last half a day.',
      'It raises heart rate and blood pressure.',
      'Peyote grows very slowly, is threatened by over-harvesting and is sacred to some Indigenous peoples.',
      'Risk of lasting psychological harm is higher with a history of psychosis or bipolar disorder.'
    ]
  },
  {
    id: 'twocb', name: '2C-B', icon: '🦋', category: 'Psychedelic', color: '#ff7ac8',
    blurb: 'Candy-bright visuals and a strange buzzing body, giggles included.',
    duration: 230, hours: 5, curve: [0.1, 0.28, 0.6, 0.8],
    peak: { warp: .3, hue: .55, sat: .7, chroma: .55, pattern: .5, trails: .45, glow: .32, sharp: .3, warm: .22, bpm: 18, temp: .4, jitter: .15, time: .35, breathe: .25, confuse: .15, anx: .05 },
    after: { glow: .18, sat: .1, nod: .12 },
    overdo: { anx: .5, confuse: .45, bpm: 30, pattern: .3, temp: .7, warp: .3, stutter: .15 },
    thoughts: {
      onset: ['Something? Maybe.'],
      up: ['Giggly.', 'Edges are fizzing.'],
      peak: ['Everything is boiled-sweet bright.', 'My skin is buzzing.', 'Why is that so funny?', 'The patterns tick like clockwork.'],
      down: ['Colours cooling off.'],
      after: ['Pleasantly worn out.']
    },
    over: ['This is a lot more than I wanted.', 'Body feels wrong.'],
    facts: [
      'Small differences in amount produce very large differences in effect.',
      'It is often mis-sold, and "pink powder" products with similar names are frequently mixtures of other drugs.',
      'Little is known about its long-term safety.'
    ]
  },
  {
    id: 'amphetamine', name: 'Amphetamine', icon: '🔋', category: 'Stimulant', color: '#ffd23f',
    blurb: 'Hours of locked-on focus, a clenched jaw, and no off switch.',
    duration: 300, hours: 12, curve: [0.07, 0.2, 0.66, 0.82],
    peak: { sharp: .7, speed: .35, jitter: .35, bpm: 40, temp: .6, thirst: .6, tunnel: .22, time: -.45, bright: .12, resp: 3, anx: .08 },
    after: { nod: .25, sat: -.42, anx: .5, jitter: .3, time: .45, grain: .15, speed: -.2 },
    overdo: { figure: .6, anx: .6, bpm: 40, bugs: .35, grain: .25, temp: 1, confuse: .3 },
    thoughts: {
      onset: ['Waiting for the click.'],
      up: ['There it is. Focus.'],
      peak: ['I will reorganise everything.', 'Four hours on one drawer.', 'Jaw is clamped.', 'Forgot to eat. Not hungry.', 'One more thing, then sleep.'],
      down: ['Focus is fraying.'],
      after: ['Cannot sleep. Cannot think.', 'Irritable at the air.', 'Eyes full of grit.']
    },
    over: ['Something is moving under my skin.', 'Have they been watching the window?', 'Heart is hammering.'],
    facts: [
      'Staying awake for long periods on stimulants can lead to psychosis.',
      'Strains the heart and raises the risk of overheating, stroke and heart attack.',
      'Dependence can develop, with exhaustion and depression on stopping.',
      'Pills sold as prescription stimulants may be counterfeit and contain methamphetamine or other drugs.'
    ]
  },
  {
    id: 'ghb', name: 'GHB / GBL', icon: '💧', category: 'Depressant', color: '#9fd8ff',
    blurb: 'Warm and woozy, with a very thin line between relaxed and unconscious.',
    duration: 150, hours: 3, curve: [0.08, 0.24, 0.55, 0.78],
    peak: { warm: .4, glow: .35, sway: .6, lag: .35, double: .35, nod: .35, blur: .28, confuse: .35, anx: -.5, speed: -.2, muffle: .2, depress: .65, spin: .25, bpm: -6 },
    after: { anx: .35, nod: .2, jitter: .22, sway: .15 },
    overdo: { blackout: 1, nod: .4, depress: .75, spin: .4, confuse: .35 },
    thoughts: {
      onset: ['Salty.'],
      up: ['Warm and chatty.'],
      peak: ['Eyes keep rolling.', 'Everything is easy.', 'Just going to lie down a second.', 'Words are sliding.'],
      down: ['Wide awake suddenly.'],
      after: ['Jittery and flat.']
    },
    over: ['cannot... hold my head...', 'room is going out'],
    facts: [
      'The gap between a recreational amount and unconsciousness is very small.',
      'Combined with alcohol or other sedatives it can quickly stop breathing.',
      'Someone "sleeping" who cannot be roused is in an emergency: call for help and put them on their side.',
      'Dependence can develop and withdrawal can be severe, needing medical care.'
    ]
  },
  {
    id: 'kratom', name: 'Kratom', icon: '🌱', category: 'Plant opioid / stimulant', color: '#8fae4a',
    blurb: 'Mild lift or mild haze. Too much brings the "wobbles".',
    duration: 220, hours: 5, curve: [0.1, 0.28, 0.58, 0.8],
    peak: { warm: .25, bpm: 8, anx: -.25, nod: .2, blur: .12, sway: .18, sat: .08, sharp: .15, depress: .2, thirst: .3, speed: .05 },
    after: { anx: .25, nod: .15, sat: -.2, jitter: .15 },
    overdo: { spin: .6, blur: .35, sway: .4, anx: .2, nod: .3, depress: .25, double: .3 },
    thoughts: {
      onset: ['Bitter. Very bitter.'],
      up: ['Bit more upbeat.'],
      peak: ['Comfortable.', 'Eyes a little lazy.', 'Chores seem possible.'],
      down: ['Fading.'],
      after: ['Groggy.', 'Would another cup help?']
    },
    over: ['Eyes will not track.', 'Dizzy. Nauseous. Lie still.'],
    facts: [
      'It acts partly on opioid receptors; regular use can cause dependence and withdrawal.',
      'Concentrated extracts are much stronger than leaf products.',
      'Liver injury and seizures have been reported, and products are often unregulated.',
      'Mixing with sedatives or opioids raises the risk of dangerous breathing suppression.'
    ]
  }
];

// Ways each substance is commonly taken: [method, what is in your hand, colour].
window.INTAKE = {
  caffeine: [['drink', 'Coffee', [.18, .09, .04]], ['pill', 'Tablet', [.9, .9, .85]]],
  nicotine: [['smoke', 'Cigarette', [.9, .88, .82]], ['vape', 'Vape', [.15, .35, .5]], ['pouch', 'Pouch', [.88, .86, .8]]],
  alcohol: [['drink', 'A drink', [.75, .42, .05]]],
  cannabis: [['smoke', 'Joint', [.82, .76, .6]], ['vape', 'Vape', [.15, .3, .18]], ['eat', 'Edible', [.28, .13, .07]]],
  psilocybin: [['eat', 'Dried mushrooms', [.55, .38, .2]], ['tea', 'Tea', [.4, .24, .08]]],
  lsd: [['tab', 'Paper tab', [.9, .85, .7]]],
  mdma: [['pill', 'Pill', [.95, .35, .6]], ['snort', 'Powder', [.92, .9, .85]]],
  cocaine: [['snort', 'Powder', [.97, .97, .97]]],
  ketamine: [['snort', 'Powder', [.94, .94, .97]]],
  opioid: [['pill', 'Pill', [.75, .85, .9]], ['pipe', 'Pipe', [.2, .18, .16]]],
  benzo: [['pill', 'Pill', [.95, .95, .9]], ['tongue', 'Under the tongue', [.7, .85, .95]]],
  nitrous: [['balloon', 'Balloon', [.15, .6, .85]]],
  salvia: [['pipe', 'Pipe', [.12, .25, .15]], ['eat', 'Chewed leaf', [.1, .32, .08]]],
  datura: [['eat', 'Seeds', [.12, .08, .05]], ['tea', 'Tea', [.35, .3, .1]]],
  dxm: [['drink', 'Cough syrup', [.5, .03, .08]], ['pill', 'Capsules', [.85, .2, .12]]],
  dph: [['pill', 'Tablets', [.95, .55, .65]]],
  dmt: [['vape', 'Vape', [.35, .2, .1]], ['pipe', 'Pipe', [.55, .6, .65]]],
  mescaline: [['eat', 'Cactus', [.2, .4, .22]], ['tea', 'Brew', [.18, .24, .06]]],
  twocb: [['pill', 'Pill', [.95, .5, .8]], ['snort', 'Powder', [.95, .75, .85]]],
  amphetamine: [['pill', 'Pill', [.95, .75, .15]], ['snort', 'Powder', [.93, .9, .75]]],
  ghb: [['drink', 'Capful in a drink', [.55, .75, .85]]],
  kratom: [['tea', 'Tea', [.22, .3, .06]], ['pill', 'Capsules', [.35, .45, .15]]]
};

window.COMBOS = [
  { pair: ['alcohol', 'opioid'], depress: .8, text: 'Alcohol and opioids together suppress breathing. This combination kills.' },
  { pair: ['alcohol', 'benzo'], depress: .8, text: 'Alcohol and benzodiazepines multiply each other: blackout and stopped breathing.' },
  { pair: ['opioid', 'benzo'], depress: .8, text: 'Opioids and benzodiazepines together are a leading cause of overdose death.' },
  { pair: ['alcohol', 'ketamine'], depress: .5, text: 'Alcohol with ketamine risks unconsciousness and choking.' },
  { pair: ['alcohol', 'cocaine'], bpm: 25, anx: .2, text: 'Together they form cocaethylene, which is harder on the heart and liver.' },
  { pair: ['mdma', 'cocaine'], bpm: 30, temp: .8, text: 'Stacking stimulants strains the heart and drives overheating.' },
  { pair: ['alcohol', 'cannabis'], spin: .6, anx: .25, sick: .55, text: 'Cannabis on top of alcohol: the spins, and often vomiting.' },
  { pair: ['cannabis', 'lsd'], confuse: .2, anx: .35, text: 'Cannabis can sharply intensify a psychedelic, often into panic.' },
  { pair: ['cannabis', 'psilocybin'], confuse: .2, anx: .35, text: 'Cannabis can sharply intensify a psychedelic, often into panic.' },
  { pair: ['alcohol', 'mdma'], temp: .7, thirst: .5, text: 'Alcohol with MDMA worsens dehydration and overheating.' },
  { pair: ['caffeine', 'cocaine'], bpm: 20, anx: .2, text: 'More stimulants, more strain on your heart.' },
  { pair: ['ghb', 'alcohol'], depress: 1, blackout: .8, text: 'GHB with alcohol is extremely dangerous: unconsciousness and stopped breathing.' },
  { pair: ['ghb', 'benzo'], depress: .8, text: 'GHB with other sedatives can stop your breathing.' },
  { pair: ['ghb', 'opioid'], depress: .8, text: 'GHB with opioids can stop your breathing.' },
  { pair: ['ghb', 'ketamine'], depress: .55, text: 'GHB with ketamine risks deep unconsciousness and choking.' },
  { pair: ['kratom', 'opioid'], depress: .5, text: 'Kratom adds to opioid effects on breathing.' },
  { pair: ['kratom', 'alcohol'], depress: .3, spin: .3, sick: .45, text: 'Kratom and alcohol together worsen sedation and nausea.' },
  { pair: ['dxm', 'mdma'], temp: 1.3, bpm: 30, anx: .35, text: 'DXM with MDMA can cause serotonin syndrome, a medical emergency.' },
  { pair: ['dxm', 'alcohol'], depress: .55, text: 'DXM with alcohol deepens sedation and can suppress breathing.' },
  { pair: ['dph', 'datura'], delirium: .3, temp: .9, bpm: 25, text: 'Stacking deliriants multiplies the poisoning: heart, heat and seizures.' },
  { pair: ['dph', 'alcohol'], depress: .45, confuse: .3, text: 'Sedating antihistamines with alcohol cause heavy sedation and blackouts.' },
  { pair: ['amphetamine', 'mdma'], temp: .9, bpm: 28, text: 'Stacking stimulants strains the heart and drives overheating.' },
  { pair: ['amphetamine', 'cocaine'], bpm: 30, anx: .3, text: 'Two strong stimulants at once: serious heart risk.' },

  // Crossovers, shaped by combination reports. "@" entries match a whole family.
  { name: 'Candyflip', pair: ['mdma', 'lsd'], warm: .3, glow: .35, pattern: .25, trails: .2, anx: -.2, bpm: 15, temp: .6,
    events: ['glow|Every shape loves me back.', 'geometry|It’s all patterns and all of them are kind.', 'synesthesia|I can taste the chorus.', 'eyes|Eyes skating.', 'tracers|Light ribbons.'],
    text: 'LSD with MDMA ("candyflip") lasts longer and raises heart rate, blood pressure and temperature more than either alone.' },
  { name: 'Hippie flip', pair: ['mdma', 'psilocybin'], warm: .35, glow: .35, breathe: .25, anx: -.15, temp: .6, bpm: 12,
    events: ['glow|The whole room is hugging me.', 'breathing|We are one big slow lung.', 'laugh|We are SO silly.', 'panic|Too much of everything at once.'],
    text: 'Mushrooms with MDMA ("hippie flip") can swing hard between bliss and overwhelm, with overheating risk.' },
  { name: 'Kitty flip', pair: ['mdma', 'ketamine'], warm: .3, hole: .2, trails: .3, sway: .3, bpm: 15,
    events: ['float|Floating in warm syrup.', 'glow|Soft everywhere.', 'void|A pink void.', 'wobble|Knees made of ribbon.'],
    text: 'Ketamine on MDMA brings sudden loss of balance while your body is already overheating.' },
  { name: 'Nexus flip', pair: ['mdma', 'twocb'], hue: .25, sat: .3, pattern: .3, bpm: 20, temp: .7,
    events: ['geometry|Neon clockwork.', 'laugh|Cannot stop grinning.', 'heat|Too hot, too bright.'],
    text: '2C-B with MDMA is intense on the body: heart strain and overheating.' },
  { pair: ['cannabis', '@trippy'], anx: .15, confuse: .1,
    events: ['loop|It is coming back. I thought it was over.', 'dejavu|We are back at the top of the wave.', 'panic|Nope. Nope. Too strong again.'] },
  { name: 'Gas on a trip', pair: ['nitrous', '@trippy'], hyper: .25, white: .15, ring: .3,
    events: ['breakthrough|Whole trip folded into one second.', 'white|the entire thing at once', 'jester|They were waiting in the balloon.'],
    text: 'Nitrous during a psychedelic can throw you into sudden ego loss; fainting and falls are likely.' },
  { pair: ['nitrous', '@dissociative'], hole: .35, confuse: .3, depress: .3,
    events: ['void|No walls left at all.', 'float|Detached completely.', 'skip|gone'],
    text: 'Nitrous with dissociatives causes near-total disconnection and risks passing out and choking.' },
  { pair: ['cannabis', '@dissociative'], hole: .2, confuse: .2,
    events: ['void|The couch opened up.', 'slices|The room came apart in layers.', 'forget|Which of us is the sofa?'],
    text: 'Cannabis with dissociatives pushes toward voids, confusion and delusions.' },
  { name: 'Speedball', pair: ['opioid', '@stimulant'], depress: .55, bpm: 20, anx: .2,
    events: ['heartbeat|Racing and sinking at once.', 'nod|Wired... then gone.', 'panic|Something is very wrong in my chest.'],
    text: 'Stimulants hide how sedated you are. When they wear off first, breathing can stop. This combination is a major killer.' },
  { pair: ['alcohol', '@stimulant'], confuse: .15, bpm: 15,
    events: ['phone|I am completely sober. Calling everyone.', 'fall|Not as sober as I felt.', 'redose|Another round, another line of thought.'],
    text: 'Stimulants mask drunkenness, so people drink far more than their body can take.' },
  { pair: ['caffeine', 'alcohol'], jitter: .15,
    events: ['restless|Wide awake and clumsy.', 'wobble|Alert, supposedly.'],
    text: 'Caffeine makes you feel less drunk without making you any less impaired.' },
  { name: 'Trip dampener', pair: ['benzo', '@trippy'], anx: -.4, nod: .25, fractal: -.25, pattern: -.3, hue: -.2, warp: -.2, hyper: -.3,
    events: ['skip|Where did the colours go? Where did an hour go?', 'yawn|Fading to grey.'],
    text: 'Sedatives dull a trip but leave memory gaps, and add risk if anything else sedating is involved.' },
  { pair: ['cannabis', 'ketamine'], reverb: .2, events: ['float|Drifting off the cushions.'] },
  { pair: ['cannabis', 'mdma'], bpm: 12, events: ['glow|A second wave, greener.', 'panic|Heart going twice as fast.'] }
];

// Closer fits to how each one is described: what only happens on the way up, how the
// strength moves (waves or steps), and effects that should or should not be there.
(() => {
  const TUNE = {
    caffeine: { overdo: { grain: .35, ring: .3 } },
    alcohol: { come: { glow: .25, warm: .15, speed: .15 }, peak: { blur: .45, muffle: .45 } },
    cannabis: { come: { anx: .12 }, overdo: { pull: .25 }, waves: [.2, .17] },
    psilocybin: { come: { nod: .25, blur: .2, anx: .22, speed: -.1 }, waves: [.28, .09] },
    lsd: { come: { anx: .1, jitter: .2, ring: .15 }, peak: { flange: .35, trails: .85 }, after: { nod: 0, grain: .25 }, waves: [.18, .07] },
    mdma: { come: { anx: .45, jitter: .35, grain: .1 }, peak: { nyst: .1, time: -.55 }, waves: [.2, .12] },
    cocaine: { peak: { ring: 0 }, waves: [0, 0] },
    ketamine: { come: { ring: .35, grain: .2, nyst: .15 }, peak: { slice: .12, double: .45, flange: .5 }, waves: [0, 0] },
    opioid: { peak: { double: .12 }, overdo: { ring: .25, double: .35 }, waves: [.12, .05] },
    benzo: { peak: { sat: 0, double: .12 }, after: { nod: .2 }, waves: [0, 0] },
    nitrous: { peak: { stutter: .25, pattern: .5, flange: .8 }, waves: [.35, 1.1] },
    salvia: { duration: 140, curve: [.02, .09, .5, .72], come: { pull: .5 }, peak: { flat: .1, flange: .6 }, waves: [0, 0] },
    dxm: { come: { sway: .2, grain: .15, anx: .15 }, peak: { warm: .25, grain: .2, stretch: .12, flange: .5 }, waves: [.15, .08] },
    datura: { duration: 380, peak: { warp: 0, nyst: .1, stutter: .1, bright: .22, grain: .2 }, after: { readblur: .8, bright: .25 }, waves: [.2, .15] },
    dph: { come: { anx: .2 }, peak: { bright: -.22, blur: .35 }, waves: [.15, .2] },
    dmt: { duration: 140, come: { tunnel: .45, ring: .5, grain: .2 }, waves: [0, 0] },
    mescaline: { come: { sway: .2, tunnel: .12, anx: .05 }, peak: { slice: .06, trails: .3 }, steps: 5 },
    twocb: { come: { jitter: .25, blur: .1 }, peak: { confuse: 0, anx: 0 }, waves: [.28, .13] },
    amphetamine: { curve: [.1, .28, .7, .84], after: { trails: .15, bpm: 12 }, waves: [0, 0] },
    ghb: { curve: [.06, .2, .55, .72], peak: { slice: .1, trails: .2, ring: .25, fov: .15, flange: .25 }, waves: [0, 0] },
    kratom: { come: { sharp: .3, speed: .15 }, peak: { grain: .06 }, waves: [0, 0] }
  };
  for (const s of SUBSTANCES) {
    const t = TUNE[s.id];
    if (!t) continue;
    for (const part of ['peak', 'after', 'overdo']) if (t[part]) Object.assign(s[part], t[part]);
    for (const key of ['come', 'waves', 'steps', 'duration', 'curve']) if (t[key] !== undefined) s[key] = t[key];
  }
  // how queasy each can make you, by stage (come-up, peak, aftermath, too much)
  const NAUSEA = {
    caffeine: { overdo: .35 }, nicotine: { peak: .1, overdo: .8 }, alcohol: { peak: .08, after: .35, overdo: .85 },
    cannabis: { overdo: .6 }, psilocybin: { come: .5, overdo: .3 }, lsd: { come: .12 }, mescaline: { come: .85, peak: .15, overdo: .45 },
    twocb: { come: .35, overdo: .3 }, mdma: { come: .3, overdo: .4 }, opioid: { peak: .15, overdo: .6 }, kratom: { come: .35, overdo: .75 },
    dxm: { come: .55, peak: .12, overdo: .55 }, ghb: { overdo: .75 }, ketamine: { overdo: .35 }, nitrous: { overdo: .3 },
    datura: { overdo: .3 }, dph: { overdo: .25 }, amphetamine: { overdo: .2 }
  };
  for (const s of SUBSTANCES) {
    for (const [part, k] of Object.entries(NAUSEA[s.id] || {})) s[part] = { ...s[part], sick: k };
  }
})();

window.FAMILIES = {
  '@trippy': ['lsd', 'psilocybin', 'dmt', 'mescaline', 'twocb'],
  '@dissociative': ['ketamine', 'dxm'],
  '@stimulant': ['cocaine', 'amphetamine']
};
window.comboActive = (combo, ids) => {
  const fits = (want, id) => want.startsWith('@') ? FAMILIES[want].includes(id) : want === id;
  const [a, b] = combo.pair;
  return ids.some(x => fits(a, x) && ids.some(y => y !== x && fits(b, y)));
};

window.STRENGTHS = [
  { id: 'light', name: 'Light', mult: .55, desc: 'Noticeable, manageable.' },
  { id: 'strong', name: 'Strong', mult: 1.0, desc: 'The full experience.' },
  { id: 'over', name: 'Too much', mult: 1.35, desc: 'Where it goes wrong.' }
];
