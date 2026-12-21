// Three solo piano settings for Undertow. All timing and voicing live in this file.
window.songbook = (() => {
  function piano() {
    let clock = 0;
    const notes = [];
    // Position, pitches from low to high, length in pulses, and touch.
    function bar(seconds, pulses, events) {
      const beat = seconds / pulses;
      const at = p => clock + beat*p + .014*Math.sin(2*Math.PI*p/pulses);
      for (const [p, pitches, length, touch] of events) {
        const chord = [].concat(pitches);
        chord.forEach((m, i) => {
          const roll = (chord.length > 2 ? .018 : .012) * i;
          const onset = at(p) + roll;
          notes.push([onset, m, at(p+length)-onset,
            touch * (i === chord.length-1 ? 1 : .64)]);
        });
      }
      clock += seconds;
    }
    function finish() {
      // Lift a key before striking it again, even across a sustained harmony.
      const round = n => Math.round(n*1000)/1000;
      const last = [], out = [];
      notes.sort((a,b) => a[0]-b[0]);
      for (const event of notes) {
        const n = event.map(round);
        const prior = last[n[1]];
        if (prior) prior[2] = round(Math.min(prior[2],n[0]-prior[0]-.115));
        out.push(n);
        last[n[1]] = n;
      }
      return out;
    }
    return {bar, finish};
  }

  function greensleeves() {
    const {bar, finish} = piano();
    // A minor, six eighths per bar. The repeated verse floats an octave higher.
    const verse = [72,74,76,77,76], chorus = [79,79,77,76];
    const tune = [
      verse, [74,71,67,69,71], [72,69,69,68,69], [71,68,64,69],
      verse, [74,71,67,69,71], [72,71,69,68,66,68], [69,69]
    ];
    const shapes = [
      [2,1,1.5,.5,1], [2,1,1.5,.5,1], [2,1,1.5,.5,1], [2,1,2,1],
      [2,1,1.5,.5,1], [2,1,1.5,.5,1], [1.5,.5,1,1.5,.5,1], [3,3]
    ];
    const left = [
      [45,52,57,60,57,52], [43,50,55,59,55,50],
      [41,48,53,57,60,53], [40,47,52,56,59,0],
      [48,52,57,60,57,52], [43,50,55,59,62,55],
      [38,45,53,40,47,56], [45,52,57,60,57,0]
    ];
    const inner = [
      [64,0,69,0,0],[67,0,0,0,0],[65,0,64,0,0],[64,0,59,0],
      [64,0,69,0,0],[67,0,0,0,0],[65,0,0,64,0,0],[64,64]
    ];
    bar(.39,1,[[0,69,.91,.585]]);
    for (let pass=0; pass<4; pass++) {
      const high = pass===1, refrain = pass>=2, last = pass===3;
      const strength = [.66,.59,.71,.78][pass];
      for (let j=0; j<8; j++) {
        const bell = refrain && (j===0 || j===4);
        const pitches = bell ? chorus : tune[j];
        const rhythm = bell ? [3,1.5,.5,1] : shapes[j];
        const bass = bell ? [36,43,48,52,55,60] : left[j].slice();
        const events = [];
        if (high && j<6) {
          bass[4] = bass[2]+7;
          if (j===3) bass[4] = 64;
          bass[5] = bass[3];
        }
        const closing = last && j===7;
        if (closing) {
          bar(3.72,6,[[0,33,5.72,.56],[.14,45,5.6,.44],[.31,52,5.4,.38],
            [.49,[60,64,69],5.2,.59],[2.06,76,3.5,.34],[2.81,81,2.87,.29]]);
          continue;
        }
        bass.forEach((m,k) => {
          if (!m || (j===7 && k>3)) return;
          const change = j===6 && k<3 ? 3 : 6;
          const weight = [1,.64,.73,.82,.64,.58][k];
          events.push([k,m,Math.min(change-k-.06, k===0?6:3), strength*.74*weight]);
        });
        let pulse = 0;
        pitches.forEach((note,i) => {
          let m = note+(high?12:0);
          if (j===3 && i===3 && refrain) return;
          if (pass===0 && j===7 && i===1) m = 81;
          const low = bell ? (i<2?72:0) : inner[j][i];
          const voice = last && low ? [low,m] : m;
          const accent = pulse===0 ? 1 : pulse===3 ? .94 : rhythm[i]<1 ? .63 : .82;
          const phrase = [1,.97,.9,.94,1.055,.99,.91,.82][j];
          const length = j===3 && i===2 && refrain ? 2.64 : rhythm[i]-.055;
          events.push([pulse+.046,voice,length,strength*accent*phrase]);
          pulse += rhythm[i];
        });
        if (j===3 && refrain) events.push([4.65,59,1.1,.31]);
        const seconds = [1.89,1.84,1.9,2.02,1.85,1.84,2,2.27][j];
        bar(seconds*[1,.91,.96,1.02][pass],6,events);
      }
    }
    return finish();
  }

  function amazingGrace() {
    const {bar, finish} = piano();
    // A-flat major. Leave room before the first bass note and between lines.
    bar(1.07,1,[[0,63,.905,.53]]);
    function hymn(seconds,bass,melody,bloom=.47) {
      const events = [];
      bass.forEach((m,i) => {
        if (!m) return;
        const p = i*3/bass.length;
        const dynamic = i===0 ? 1 : i%3===0 ? .81 : i%2===0 ? .74 : .62;
        events.push([p,m,2.975-p,bloom*dynamic]);
      });
      bar(seconds,3,events.concat(melody));
    }
    hymn(3.12,[44,0,51,56,60,0],[[.018,68,1.93,.65],[2,72,.465,.58],[2.5,68,.43,.45]]);
    hymn(2.91,[43,51,56,60,55,0],[[.02,72,1.93,.692],[2,70,.89,.54]]);
    hymn(3.09,[37,44,49,53,56,0],[[.02,[63,68],1.83,.645],[2,65,.92,.54]]);
    hymn(3.32,[39,0,48,56,0,0],[[.04,63,1.57,.52],[1.48,60,.49,.27],[2.095,63,.84,.48]],.40);

    hymn(3.02,[44,51,56,60,63,0],[[.017,68,1.91,.663],[2,72,.47,.59],[2.5,68,.44,.48]],.52);
    hymn(2.95,[41,48,53,56,60,63],[[.015,[65,72],1.94,.714],[2,70,.93,.63]],.52);
    hymn(3.07,[39,46,51,55,58,63],[[.028,[67,70,75],4.75,.78]],.55);
    hymn(3.38,[37,46,51,55,0,0],[[1.08,63,.7,.31],[2.13,72,.805,.58]],.44);

    hymn(2.9,[36,43,48,51,56,60,63,60,56],[
      [.025,[68,75],1.86,.82],[2,72,.46,.65],[2.5,75,.43,.71]],.58);
    hymn(2.87,[41,48,53,56,60,63,60,56,53],[
      [.012,[65,72],1.86,.76],[2,68,.85,.615]],.56);
    hymn(2.91,[34,41,46,53,56,60],[[.014,63,1.88,.665],[2,65,.925,.61]],.53);
    hymn(3.15,[36,43,48,51,56,60],[[.02,[63,68],1.72,.71],[2.05,68,.78,.545]],.5);

    hymn(3.17,[37,44,49,53,56,0],[
      [.025,[65,68,72],1.836,.75],[2,72,.46,.59],[2.5,68,.4,.49]],.55);
    hymn(3.4,[39,46,51,56,55,0],[[.026,[63,72],1.76,.67],[2.1,[61,70],.81,.51]],.48);
    // One last ascent, voiced softly above the held tonic.
    bar(6.39,6,[[0,32,5.72,.5],[.09,44,5.69,.41],[.19,51,5.62,.36],
      [.298,[60,63,68],5.49,.61],[1.53,72,4.16,.386],[2.03,75,3.62,.32],[2.79,80,2.91,.27]]);
    return finish();
  }

  function odeToJoy() {
    const {bar, finish} = piano();
    // Beethoven's theme in D, from a single singing line to a full chorale.
    const first = [66,66,67,69], second = [69,67,66,64], third = [62,62,64,66];
    const melody = [
      first,second,third,[66,64,64],first,second,third,[64,62,62],
      [64,64,66,62],[64,66,67,66,62],[64,66,67,66,64],[62,64,57]
    ];
    const bass = [
      [38,0,45,0,50,0,45,0],[37,0,45,0,52,0,45,0],
      [35,0,42,0,50,0,45,0],[42,49,54,0,45,52,57,0],
      [38,45,50,54,57,54,50,45],[37,45,49,52,55,52,49,45],
      [35,42,47,50,55,50,47,42],[33,40,45,49,38,45,50,0],
      [43,0,47,0,42,0,50,0],[43,50,55,59,42,45,50,54],
      [40,47,52,55,42,45,50,54],[33,40,45,52,49,45,40,0],
      [38,45,50,54,57,54,50,45],[37,45,49,52,55,52,49,45],
      [35,42,47,50,43,50,55,59]
    ];
    const lengths = [2.37,2.32,2.34,2.52,2.25,2.23,2.25,2.48,2.29,2.2,2.21,2.62,2.35,2.29,2.56];
    for (let i=0;i<15;i++) {
      const last = i>=12, pitches = melody[i%12];
      const durations = i===11 ? [1,1,2] : pitches.length===3 ? [1.5,.5,2]
        : pitches.length===5 ? [1,.5,.5,1,1] : [1,1,1,1];
      const touch = [.58,.59,.6,.61,.69,.71,.7,.66,.685,.73,.77,.74,.84,.856,.83][i];
      const events = [];
      bass[i].forEach((m,k)=>{
        if (!m) return;
        const end = [3,7,8,9,10,14].includes(i) && k<4 ? 2 : 4;
        events.push([k/2,m,Math.min(end-k/2-.08,k%4===0?4:1.16),
          touch*(k===0?.78:k===4?.63:k%2===0?.49:.39)]);
      });
      let p=0;
      pitches.forEach((m,k)=>{
        const melodyNote = last ? [m,m+12] : m;
        const emphasis = k===0 ? 1 : p===2 ? .99 : durations[k]<1 ? .72 : .891;
        events.push([p+.029,melodyNote,durations[k]-(i<4?.144:.097),touch*emphasis]);
        p+=durations[k];
      });
      if (i===11) events.push([2.04,61,1.64,.445],[3.22,64,.55,.51]);
      bar(lengths[i],4,events);
    }
    // Dotted dominant and answer, then a measured roll into the final D.
    bar(5.9,8,[[0,33,1.8,.64],[.032,[64,69,76],1.31,.81],
      [.49,40,1.31,.47],[.99,49,.88,.41],[1.54,[62,74],.32,.66],
      [2.06,26,5.4,.59],[2.145,38,5.31,.59],[2.214,45,5.25,.526],
      [2.32,[62,66,69,74],5.1,.775],[3.38,54,3.93,.33],[3.87,57,3.44,.305]]);
    return finish();
  }
  return [
    {title:'Greensleeves',composer:'Traditional English',subtitle:'Solo arrangement in A minor',score:greensleeves()},
    {title:'Amazing Grace',composer:'Traditional American',subtitle:'New Britain · Solo arrangement in A♭ major',score:amazingGrace()},
    {title:'Ode to Joy',composer:'Ludwig van Beethoven',subtitle:'Symphony No. 9 · Theme arranged in D major',score:odeToJoy()}
  ];
})();
