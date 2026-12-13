/* SUBFORGE factory bank: 100 presets.
   Tables: 0 Analog (sine>tri>saw>square), 1 Pulse, 2 Vowel, 3 Sync, 4 FM, 5 Fold, 6 Comb, 7 Digital, 8 Metal
   Filter: 0 LP12, 1 LP24, 2 Band, 3 High, 4 Notch, 5 Formant, 6 Comb
   Dist:   0 Off, 1 Soft, 2 Hard, 3 Fold, 4 Tube, 5 Crush, 6 Rectify
   Warp A: 0 Off, 1 Sync, 2 Squash, 3 FM<-B, 4 Ring<-B
   Mods: [source, destination, amount]
     sources 1 LFO1, 2 LFO2, 3 Env2, 4 Velocity, 5 Note
     dests   1 Cutoff, 2 A pos, 3 B pos, 4 A warp, 5 B warp, 6 Pitch, 7 Drive, 8 Amp, 9 Reso, 10 A detune
   LFO1 rate: 0 1/1, 1 1/2, 2 1/4, 3 1/4T, 4 1/8, 5 1/8T, 6 1/16, 7 1/16T, 8 1/32 */
(function (G) {
const BASE = {
  Reese: { aTab: 0, aPos: .667, aUni: 4, aDet: .35, aWid: .7, aLvl: .8, bOn: 1, bTab: 0, bPos: .667, bOct: -1, bLvl: .5, bUni: 2, bDet: .2,
    subLvl: .5, fType: 1, fCut: .5, fRes: .15, fKey: .4, dType: 1, dAmt: .25, ott: .35, vA: .005, vD: .3, vS: 1, vR: .25, glide: .06, l2Hz: .3, mods: [[2, 1, .12]] },
  Growl: { aTab: 6, aPos: .3, aUni: 1, aLvl: .9, bOn: 1, bTab: 0, bPos: 1, bOct: -1, bLvl: .35, subLvl: .6, fType: 0, fCut: .62, fRes: .3,
    dType: 3, dAmt: .4, ott: .7, l1Rate: 5, glide: .04, mods: [[1, 2, .6], [1, 1, .3]] },
  Formant: { aTab: 0, aPos: .667, aUni: 3, aDet: .12, bOn: 1, bTab: 1, bPos: .4, bLvl: .4, subLvl: .55, fType: 5, fCut: .3, fRes: .55, fDrv: .3,
    dType: 1, dAmt: .35, ott: .6, l1Rate: 4, mods: [[1, 1, .6]] },
  Yoi: { aTab: 0, aPos: .667, aUni: 2, aDet: .1, bOn: 1, bTab: 2, bPos: .3, bLvl: .5, subLvl: .5, fType: 5, fCut: .02, fRes: .6, fDrv: .4,
    eA: .06, eD: .35, eS: .55, eR: .3, dType: 1, dAmt: .45, ott: .7, glide: .08, vR: .15, mods: [[3, 1, .75], [3, 6, .08]] },
  Wobble: { aTab: 0, aPos: .667, aUni: 3, aDet: .15, bOn: 1, bTab: 0, bPos: 1, bOct: -1, bLvl: .5, subLvl: .6, fType: 1, fCut: .12, fRes: .45,
    dType: 1, dAmt: .35, ott: .55, l1Rate: 4, l1Shp: 0, mods: [[1, 1, .6]] },
  Riddim: { aTab: 1, aPos: 0, aUni: 1, aLvl: .9, bOn: 1, bTab: 0, bPos: 1, bFine: 12, bLvl: .4, subLvl: .7, fType: 0, fCut: .7, fRes: .1,
    dType: 2, dAmt: .55, ott: .85, vol: .65, vA: .002, vD: .2, vS: 1, vR: .06, l1Rate: 6, mods: [] },
  Sub: { aTab: 0, aPos: .1, aUni: 1, bOn: 0, subLvl: .8, fType: 0, fCut: .4, fRes: 0, dType: 1, dAmt: .1, ott: .15,
    vA: .005, vD: .5, vS: 1, vR: .35, glide: .05, mods: [] },
  Neuro: { aTab: 8, aPos: .4, aUni: 2, aDet: .1, aWarp: 3, aWAmt: .25, bOn: 1, bTab: 4, bPos: .3, bLvl: .4, subLvl: .6, fType: 6, fCut: .55, fRes: .5,
    dType: 3, dAmt: .5, ott: .85, l1Rate: 6, mods: [[1, 2, .5], [1, 4, .4]] },
  Screech: { aTab: 8, aPos: .6, aOct: 1, aUni: 3, aDet: .1, bOn: 0, subLvl: .3, fType: 2, fCut: .7, fRes: .5, dType: 3, dAmt: .55, ott: .8,
    l1Rate: 6, l2Hz: 6, glide: .1, mods: [[1, 2, .4], [2, 6, .006]] },
  Pluck: { aTab: 0, aPos: .333, bOn: 0, subLvl: .6, fType: 0, fCut: .2, fRes: .3, eA: .001, eD: .15, eS: 0, vA: .001, vD: .4, vS: .2, vR: .15,
    dType: 1, dAmt: .3, mods: [[3, 1, .6]] }
};
const LIST = [
  // Reese (12)
  ['Reese', 'Classic Reese', {}],
  ['Reese', 'Midnight Reese', { fCut: .38, aDet: .25, dAmt: .15, rev: .15 }],
  ['Reese', 'Wide Reese', { aUni: 7, aDet: .45, aWid: 1, ott: .5 }],
  ['Reese', 'Phaser Reese', { fType: 4, fCut: .55, fRes: .5, l2Hz: .25, mods: [[2, 1, .35]] }],
  ['Reese', 'Neuro Reese', { aWarp: 1, aWAmt: .25, fType: 6, fCut: .45, fRes: .55, dType: 3, dAmt: .35, l2Hz: .18, mods: [[2, 4, .4], [2, 1, .1]] }],
  ['Reese', 'Sync Reese', { aWarp: 1, aWAmt: .35, l1Rate: 2, mods: [[1, 4, .4]] }],
  ['Reese', 'Rolling Reese', { fCut: .4, l1Rate: 4, mods: [[1, 1, .35]] }],
  ['Reese', 'Hollow Reese', { aTab: 1, aPos: .3, bTab: 1, bPos: .5, fCut: .55 }],
  ['Reese', 'Dirty Reese', { dType: 4, dAmt: .55, ott: .6, fCut: .55 }],
  ['Reese', 'Squash Reese', { aWarp: 2, aWAmt: .5, l2Hz: .4, mods: [[2, 4, .35]] }],
  ['Reese', 'Liquid Reese', { vol: .95, fCut: .42, fRes: .05, dAmt: .05, rev: .25, dly: .15, aDet: .22 }],
  ['Reese', 'Crushed Reese', { dType: 5, dAmt: .45, fCut: .6 }],
  // Growl (14)
  ['Growl', 'Growl Machine', {}],
  ['Growl', 'Comb Growl', { fType: 6, fCut: .5, fRes: .7, mods: [[1, 1, .5], [1, 2, .3]] }],
  ['Growl', 'Gremlin', { aTab: 3, aPos: .2, dType: 2, dAmt: .45, l1Rate: 4, mods: [[1, 2, .7], [1, 1, .25]] }],
  ['Growl', 'Monster Talk', { aTab: 4, aWarp: 3, aWAmt: .3, l1Rate: 2, mods: [[1, 4, .5], [1, 2, .4]] }],
  ['Growl', 'Wet Growl', { aTab: 5, aPos: .2, fType: 5, fCut: .4, fRes: .5, mods: [[1, 1, .5], [1, 2, .5]] }],
  ['Growl', 'Chainsaw', { aTab: 3, aUni: 3, aDet: .15, dType: 2, dAmt: .6, l1Rate: 6, mods: [[1, 2, .8]] }],
  ['Growl', 'Trash Compactor', { aTab: 7, aPos: .4, dType: 5, dAmt: .35, l1Rate: 6, mods: [[1, 2, .7], [1, 1, .4]] }],
  ['Growl', 'Beast Mode', { aTab: 8, aPos: .3, aWarp: 1, aWAmt: .3, dType: 3, dAmt: .55, ott: .9, mods: [[1, 4, .6], [1, 2, .4]] }],
  ['Growl', 'Snarl', { aTab: 6, aPos: .6, fType: 2, fCut: .55, fRes: .5, l1Rate: 4, mods: [[1, 1, .45], [1, 2, .6]] }],
  ['Growl', 'Grind', { aTab: 3, aWarp: 2, aWAmt: .4, mods: [[1, 2, .5], [1, 4, .4]] }],
  ['Growl', 'Rusty Gears', { aTab: 8, aPos: .6, fType: 6, fCut: .6, fRes: .6, l1Shp: 7, l1Rate: 2, mods: [[1, 1, .35], [1, 2, .5]] }],
  ['Growl', 'Hydraulic', { aTab: 4, aPos: .6, l1Shp: 2, l1Rate: 4, mods: [[1, 2, -.6], [1, 1, .4]] }],
  ['Growl', 'Belly Growl', { aTab: 5, aPos: .5, aOct: -1, fCut: .45, l1Rate: 2, mods: [[1, 2, .5], [1, 1, .3]] }],
  ['Growl', 'Swamp Thing', { aTab: 6, aPos: .8, fType: 5, fCut: .3, fRes: .6, l2Hz: .5, l1Rate: 4, l1Shp: 1, mods: [[1, 1, .6], [2, 2, .3]] }],
  // Formant (12)
  ['Formant', 'Talking Bass', {}],
  ['Formant', 'Vowel Shift', { l1Shp: 7, l1Rate: 2, mods: [[1, 1, .8]] }],
  ['Formant', 'Wah Wah', { l1Shp: 1, l1Rate: 4, mods: [[1, 1, .7]] }],
  ['Formant', 'Speak Up', { aTab: 2, aPos: .2, mods: [[1, 1, .5], [1, 2, .5]] }],
  ['Formant', 'Vocal Fry', { vol: .95, aTab: 7, aPos: .3, dType: 5, dAmt: .3 }],
  ['Formant', 'Ooh Aah', { fCut: .05, l1Rate: 2, mods: [[1, 1, .9]] }],
  ['Formant', 'Yawn', { fCut: .05, eA: .6, eD: .5, eS: .7, mods: [[3, 1, .8]] }],
  ['Formant', 'Choir of Doom', { aUni: 7, aDet: .3, aWid: 1, l2Hz: .4, rev: .25, mods: [[2, 1, .4]] }],
  ['Formant', 'Formant Growl', { aTab: 6, aPos: .4, dType: 3, dAmt: .45, l1Rate: 5, mods: [[1, 1, .6], [1, 2, .5]] }],
  ['Formant', 'Mouth Machine', { aTab: 2, l1Rate: 6, mods: [[1, 2, .9], [1, 1, .4]] }],
  ['Formant', 'Robot Vowels', { aTab: 7, aPos: .5, l1Shp: 5, l1Rate: 6, mods: [[1, 1, .8]] }],
  ['Formant', 'Yeah Yeah', { l1Rate: 4, l1Shp: 6, mods: [[1, 1, .7], [1, 6, .04]] }],
  // Yoi (10)
  ['Yoi', 'Yoi Classic', {}],
  ['Yoi', 'Fast Yoi', { eA: .02, eD: .18, eS: .4 }],
  ['Yoi', 'Lazy Yoi', { eA: .18, eD: .6, eS: .7 }],
  ['Yoi', 'Yoi Wobble', { l1Rate: 4, mods: [[3, 1, .5], [1, 1, .35], [3, 6, .06]] }],
  ['Yoi', 'Yoi Screamer', { aTab: 8, aPos: .4, dType: 3, dAmt: .55 }],
  ['Yoi', 'Reverse Yoi', { fCut: .75, mods: [[3, 1, -.7], [3, 6, -.06]] }],
  ['Yoi', 'Yoi Sync', { aWarp: 1, aWAmt: .2, mods: [[3, 1, .7], [3, 4, .5], [3, 6, .08]] }],
  ['Yoi', 'Wub Yoi', { l1Rate: 6, mods: [[3, 1, .7], [1, 8, .5]] }],
  ['Yoi', 'Yoi Bounce', { eA: .03, eD: .25, eS: .2, mods: [[3, 1, .8], [3, 6, .12]] }],
  ['Yoi', 'Deep Yoi', { aOct: -1, fRes: .45, mods: [[3, 1, .6], [3, 6, .05]] }],
  // Wobble (12)
  ['Wobble', 'Classic Wobble', {}],
  ['Wobble', 'Fast Wobble', { l1Rate: 6 }],
  ['Wobble', 'Triplet Wub', { l1Rate: 5 }],
  ['Wobble', 'Slow Womp', { l1Rate: 2, fRes: .6 }],
  ['Wobble', 'Square Wob', { l1Shp: 4, l1Rate: 4 }],
  ['Wobble', 'Saw Wub', { l1Shp: 2, l1Rate: 4 }],
  ['Wobble', 'Wub Pluck', { l1Shp: 6, l1Rate: 4 }],
  ['Wobble', 'Stutter Wob', { l1Shp: 5, l1Rate: 7 }],
  ['Wobble', 'Fat Wob', { aUni: 7, aDet: .3, dType: 4, dAmt: .5 }],
  ['Wobble', 'Laser Wobble', { fType: 2, fRes: .7, l1Rate: 6 }],
  ['Wobble', 'Morph Wobble', { aTab: 6, l1Rate: 4, mods: [[1, 1, .5], [1, 2, .6]] }],
  ['Wobble', '2010 Wobble', { aTab: 4, aPos: .3, l1Rate: 5, dType: 2, dAmt: .4, mods: [[1, 1, .55], [1, 2, .4]] }],
  // Riddim (10)
  ['Riddim', 'Riddim Square', {}],
  ['Riddim', 'Gated Riddim', { l1Shp: 4, l1Rate: 6, mods: [[1, 8, .9]] }],
  ['Riddim', 'Riddim Saw', { aTab: 0, aPos: .667, dType: 1, dAmt: .6 }],
  ['Riddim', 'Wonky Riddim', { l1Shp: 3, l1Rate: 5, mods: [[1, 1, .5]] }],
  ['Riddim', 'Riddim Sync', { aTab: 3, aPos: .4, l1Rate: 6, mods: [[1, 2, .4]] }],
  ['Riddim', 'Bit Riddim', { dType: 5, dAmt: .45 }],
  ['Riddim', 'Hollow Riddim', { aPos: .5, fType: 2, fCut: .45, fRes: .4 }],
  ['Riddim', 'Stab Riddim', { vD: .12, vS: .3, fCut: .4, eD: .12, eS: 0, mods: [[3, 1, .4]] }],
  ['Riddim', 'Triplet Riddim', { l1Shp: 4, l1Rate: 5, mods: [[1, 8, .8], [1, 1, .2]] }],
  ['Riddim', 'Riddim Engine', { aTab: 4, aPos: .5, aWarp: 2, aWAmt: .3, l1Rate: 7, l1Shp: 4, mods: [[1, 4, .6]] }],
  // Sub and sustained (10)
  ['Sub', 'Pure Sub', { vol: .95, aPos: 0, subLvl: .5, dAmt: 0, fCut: .6 }],
  ['Sub', 'Warm Sub', { aPos: .25, dType: 4, dAmt: .2 }],
  ['Sub', '808 Boom', { vD: 1.6, vS: 0, vR: .6, eA: .001, eD: .06, eS: 0, dAmt: .3, mods: [[3, 6, .5]] }],
  ['Sub', 'Foghorn', { aPos: .667, aUni: 3, aDet: .15, bOn: 1, bTab: 0, bPos: 1, bOct: -1, bLvl: .6, fCut: .35, fRes: .2, dType: 4, dAmt: .35, vA: .04 }],
  ['Sub', 'Sustain Saw', { aPos: .667, aUni: 5, aDet: .18, fCut: .5, fType: 1, ott: .4 }],
  ['Sub', 'Deep Pressure', { aPos: .4, fCut: .3, dType: 3, dAmt: .25, l2Hz: .15, mods: [[2, 1, .1]] }],
  ['Sub', 'Hoover Sub', { aTab: 1, aPos: .6, aUni: 5, aDet: .4, aWid: 1, fCut: .45, glide: .15, l2Hz: 5, mods: [[2, 6, .004]] }],
  ['Sub', 'Clean Low End', { vol: .9, aPos: .15, subLvl: .6, fCut: .35, dAmt: .05 }],
  ['Sub', 'Tape Sub', { aPos: .3, dType: 5, dAmt: .15, fCut: .45 }],
  ['Sub', 'Sub Rumble', { aOct: -1, aPos: .2, noi: .08, fType: 1, fCut: .25, dAmt: .4 }],
  // Neuro and tearout (10)
  ['Neuro', 'Neuro Funk', {}],
  ['Neuro', 'Tearout Monster', { dType: 6, dAmt: .6, l1Rate: 7, mods: [[1, 2, .7], [1, 1, .4]] }],
  ['Neuro', 'Metal Shredder', { aTab: 3, aWarp: 1, aWAmt: .4, fType: 2, fRes: .6, mods: [[1, 4, .7]] }],
  ['Neuro', 'Cyber Snarl', { aTab: 7, l2Hz: 7, mods: [[1, 2, .6], [2, 1, .3]] }],
  ['Neuro', 'Plasma', { aTab: 4, aPos: .7, fType: 5, fCut: .5, mods: [[1, 1, .5], [1, 4, .5]] }],
  ['Neuro', 'Robo Tearout', { l1Shp: 5, l1Rate: 6, dType: 2, dAmt: .65, mods: [[1, 2, .8], [1, 4, .6], [1, 1, .3]] }],
  ['Neuro', 'Industrial', { vol: .95, aTab: 6, aPos: .7, dType: 5, dAmt: .4, fType: 6, fRes: .7 }],
  ['Neuro', 'Junkyard', { aTab: 5, aPos: .6, aWarp: 4, aWAmt: .5, mods: [[1, 4, .6], [1, 2, .4]] }],
  ['Neuro', 'Deathstep', { aOct: -1, aPos: .8, dType: 6, dAmt: .7, ott: 1, mods: [[1, 2, .5]] }],
  ['Neuro', 'Glitch Bot', { l1Shp: 7, l1Rate: 7, mods: [[1, 2, .9], [1, 6, .1]] }],
  // Screech (5)
  ['Screech', 'Screecher', {}],
  ['Screech', 'Banshee', { aTab: 4, aPos: .8, mods: [[1, 1, .4], [2, 6, .01]] }],
  ['Screech', 'Siren Lead', { l2Hz: 4, fType: 0, fCut: .8, mods: [[2, 6, .03]] }],
  ['Screech', 'Laser Screech', { aTab: 3, aWarp: 1, aWAmt: .6, eD: .3, eS: .2, mods: [[3, 4, -.6]] }],
  ['Screech', 'Feedback', { aTab: 5, aPos: .9, dType: 6, dAmt: .5, fType: 6, fRes: .8 }],
  // Pluck and donk (5)
  ['Pluck', 'Donk', { aTab: 5, aPos: .3, mods: [[3, 1, .5], [3, 2, .5]] }],
  ['Pluck', 'Rubber Pluck', { aPos: .667 }],
  ['Pluck', 'Bounce Bass', { aTab: 4, aPos: .5, eD: .2, mods: [[3, 1, .5], [3, 2, -.5]] }],
  ['Pluck', 'Knock', { fCut: .1, eD: .05, mods: [[3, 1, .8], [3, 6, .1]] }],
  ['Pluck', 'Zap Pluck', { aTab: 3, aPos: .6, eD: .08, mods: [[3, 6, .3], [3, 1, .5]] }]
];
function mk(cat, name, o) {
  const p = Object.assign({}, BASE[cat], o);
  const mods = o.mods || BASE[cat].mods || [];
  delete p.mods;
  for (let s = 1; s <= 4; s++) {
    const m = mods[s - 1];
    p['m' + s + 's'] = m ? m[0] : 0; p['m' + s + 'd'] = m ? m[1] : 0; p['m' + s + 'a'] = m ? m[2] : 0;
  }
  return { n: name, c: cat, p };
}
G.SF_PRESETS = LIST.map(x => mk(x[0], x[1], x[2]));
if (typeof module !== 'undefined') module.exports = G.SF_PRESETS;
})(typeof globalThis !== 'undefined' ? globalThis : this);
