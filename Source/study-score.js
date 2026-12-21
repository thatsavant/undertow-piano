// Undertow • original nocturne in D minor, 6/8
window.undertowScore = (() => {
  const notes = [];
  const round = n => Math.round(n * 1000) / 1000;
  function hit(t, m, len, v, tag) {
    const note = [round(t), m, round(len), round(v)];
    if (tag) note.push(tag);
    notes.push(note);
  }

  // A seventh opening out, then folding back around the silence at 1.40.
  for (const [t, m, v] of [[0,62,.61],[.42,65,.56],[1.04,72,.72]]) {
    hit(t, m, 1.46-t, v, 'up');
    hit(2.8-t, m, .92+t, v*.87, 'down');
  }

  // Positions in sixteenths. Let the bass ring to the pedal change.
  let start = 3.60;
  function bar(seconds, strength, left, melody) {
    const beat = seconds / 12;
    const place = b => start + beat * b + .012 * Math.sin(b * Math.PI / 3);
    const shape = [1,.67,.62,.56,.61,.67,.84,.62,.60,.58,.55,.48];
    for (let i = 0; i < left.length; ++i) {
      if (!left[i]) continue;
      const t = place(i);
      hit(t, left[i], start+seconds+.04-t, strength * shape[i]);
    }
    for (const [b, key, v, length] of melody) {
      const keys = [].concat(key);
      keys.forEach((m, i) => {
        const t = place(b) + .016 + .019*i;
        hit(t, m, beat*length, i === keys.length-1 ? v : v*.67);
      });
    }
    start = round(start + seconds);
  }

  // First answer, one octave up. The melodic line hangs over the left hand.
  bar(2.32,.56, [34,0,41,0,48,0,50,53,57,0,53], [
    [0,74,.62,3],[2,[69,77],.58,4],[5.5,[81,84],.75,6]]);
  bar(2.18,.58, [31,0,38,0,45,46,50,53,57,0,50], [
    [0,82,.69,2.3],[2,81,.62,3],[4,77,.56,2],[6,[69,74],.67,4],[10,69,.46,2]]);
  bar(2.18,.57, [33,0,40,45,50,0,53,57,0,52,50], [
    [0,76,.66,2],[2,77,.60,2],[4,[74,81],.73,4],[8,77,.53,2],[10,76,.49,1],[11,74,.48,1]]);
  bar(2.38,.58, [33,0,40,43,49,52,55,0,52,0,49], [
    [0,[67,76],.62,2],[2,77,.58,2],[4,79,.65,2],[6,[76,82],.73,2],[8,81,.61,2],
    [10,76,.48,1],[11,73,.50,1]]);

  // A gathering current. Each new crest runs a little higher.
  bar(2,.68, [38,45,50,52,53,57,62,57,53,52,50,45], [
    [0,[65,74],.77,2.5],[2,77,.68,3],[4,81,.70,1.5],[5.5,[77,84],.81,3],
    [8,81,.62,2],[9,77,.56,2],[10,76,.51,1],[11,74,.55,1]]);
  bar(1.94,.71, [36,43,48,52,53,57,60,57,53,52,48,43], [
    [0,[69,77],.72,3],[2,81,.68,2],[4,84,.76,2],[6,[76,81],.72,2],
    [8,77,.64,1],[9,76,.59,1],[10,72,.52,1],[11,69,.53,1]]);
  bar(1.88,.74, [34,41,46,48,50,53,57,53,50,48,46,41], [
    [0,[65,74],.79,2],[2,77,.71,2],[4,81,.78,2],[6,[77,84],.84,2],
    [8,86,.81,2],[10,84,.69,1],[11,81,.63,1]]);
  bar(1.85,.78, [36,43,48,50,53,55,60,55,52,50,48,43], [
    [0,[72,79],.82,2],[2,84,.78,2],[4,86,.79,2],[6,[79,88],.88,2],
    [8,84,.71,1],[9,79,.65,1],[10,76,.63,1],[11,72,.58,1]]);

  // An unbroken hand-over-hand sweep in groups of three.
  function sweep(seconds, line, low, high) {
    line.forEach((m, i) => {
      const t = seconds * i / 18;
      hit(start+t, m, Math.min(1.4, seconds+.09-t), low+(high-low)*i/17-(i%3)*.046);
    });
    start = round(start + seconds);
  }
  sweep(2, [38,45,50,52,53,57,60,62,65,69,72,74,76,77,81,84,86,89], .69,.94);
  hit(start,34,2.11,.82);
  hit(start+.024,46,2.07,.64);
  sweep(2.11,[86,84,81,77,74,72,69,65,62,60,57,53,50,48,46,41,38,34],.86,.54);
  bar(2.45,.69, [33,40,43,49,52,55,58,0,0,0,0,0], [
    [3,61,.48,9],[4,64,.55,8],[5,67,.60,7],[6,70,.68,6],[8,69,.53,4],[9.5,64,.39,2.5]]);

  // Quiet return. The major ninth above D stays suspended in the last chord.
  for (const [t,m,v] of [[0,38,.56],[.08,45,.36],[.19,52,.34],[.26,72,.59],
                         [.88,65,.46],[1.18,57,.28],[1.54,62,.49],[1.61,50,.27]]) {
    hit(start+t, m, 4.62-t, v);
  }
  notes.sort((a,b) => a[0]-b[0]);
  // Lift a repeated key just ahead of the next strike.
  const next = {};
  for (let i = notes.length-1; i >= 0; --i) {
    const [t,m,len] = notes[i];
    if (next[m] != null) notes[i][2] = round(Math.min(len, next[m]-t-.043));
    next[m] = t;
  }
  return notes;
})();

// First Light • original miniature in D-flat major, 4/4
window.secondScore = (() => {
  const score = [], round = x => Math.round(x*1000)/1000;
  let time = 0;
  // The right hand sings in quarters over eighths, then triplets.
  function measure(seconds, bass, strength, treble) {
    const pulse = seconds/4;
    const at = b => time + b*pulse + .018*Math.sin(b*Math.PI/2);
    const add = (t, pitch, dur, v) => score.push([round(t),pitch,round(dur),round(v)]);
    bass.forEach((m,i) => {
      if (!m) return;
      const b = i*4/bass.length, t = at(b);
      const accent = i===0 ? 1 : b===2 ? .83 : b%1===0 ? .7 : .56 + .08*Math.sin(2*i);
      add(t,m,Math.min(time+seconds+.045-t, i===0 ? seconds : 2.1*pulse),strength*accent);
    });
    for (const [beat, chord, v, beats] of treble) {
      const keys = [].concat(chord);
      keys.forEach((m,i) => add(at(beat)+(time ? .02 : 0)+.027*i,m,beats*pulse,
        i===keys.length-1 ? v : v*.62));
    }
    time = round(time+seconds);
  }

  // A falling fourth hangs in the air before the harmony enters.
  measure(3.85,[0,0,42,49,58,0,61,0],.55,[
    [0,80,.53,1.9],[1.5,75,.42,1],[2,77,.50,1.3],[3,73,.44,1.55]]);
  measure(3.60,[41,0,48,0,56,61,65,0],.47,[
    [.5,68,.40,1.6],[1.5,70,.43,.85],[2,[68,72],.52,1.4],[3.5,68,.34,.6]]);
  measure(3.65,[39,46,54,0,58,0,61,0],.49,[
    [0,77,.56,1.6],[1.5,73,.42,.8],[2,[66,75],.52,1.1],[3,70,.42,.9]]);
  measure(3.95,[32,39,44,51,48,0,51,0],.50,[
    [0,[61,68,75],.54,1.3],[1.5,73,.47,.56],[2,[63,72],.44,1.4],[3.5,75,.37,.55]]);

  // Opening out: D-flat, A-flat/C, B-flat minor, G-flat major.
  measure(3.50,[37,44,49,51,53,56,61,56],.59,[
    [0,[68,73,80],.65,1.5],[.75,65,.32,.65],[1,68,.38,.65],[1.5,75,.52,.7],
    [2,[68,77],.61,1.25],[2.75,68,.38,.65],[3,73,.54,.9],[3.5,77,.49,.55]]);
  measure(3.47,[36,43,48,51,56,60,63,56],.59,[
    [0,[70,75,82],.70,1.35],[1,80,.55,.75],[1.5,75,.50,.78],
    [2,[68,72,80],.62,1.15],[3,82,.57,.5],[3.5,84,.61,.55]]);
  measure(3.36,[34,41,46,49,53,56,61,65,61,58,53,49],.68,[
    [0,[73,77,85],.76,1.3],[1,84,.62,.7],[1.5,80,.57,.65],
    [2,[73,77,82],.69,.95],[2.75,77,.53,.55],[3,80,.59,.6],[3.5,85,.65,.7]]);
  measure(3.33,[42,49,54,58,61,66,70,66,61,58,54,49],.72,[
    [0,[77,82,89],.80,1.5],[1,85,.66,.65],[1.5,82,.62,.7],
    [2,[73,80],.69,1.1],[2.5,82,.59,.55],[3,85,.67,.55],[3.5,87,.71,.5]]);

  // One last high statement of the opening phrase, then a long ritardando.
  measure(3.40,[41,48,53,56,61,63,65,68,65,63,61,56],.70,[
    [0,[80,85,92],.83,1.5],[1.5,87,.62,.6],[2,[80,89],.73,.97],[3,85,.62,1]]);
  measure(3.80,[39,46,54,58,61,66,61,58],.55,[
    [0,[70,77,82],.64,1.35],[1,80,.47,.8],[1.5,77,.44,.7],[2,75,.49,1.55],[3.5,70,.38,.62]]);
  measure(4.06,[32,39,46,51,48,0,56,0],.47,[
    [0,[61,68,75],.53,1.65],[1.5,73,.45,.5],[2,[66,72],.42,1.2],[3.25,68,.33,.85]]);
  measure(5.25,[37,44,49,0,0,0,0,0],.44,[
    [.18,[61,65,73],.52,3.81],[1.5,63,.29,2.5],[2,68,.32,2]]);

  score.sort((a,b) => a[0]-b[0]);
  const last = {};
  for (const note of score) {
    const earlier = last[note[1]];
    if (earlier) earlier[2] = round(Math.min(earlier[2],note[0]-earlier[0]-.05));
    last[note[1]] = note;
  }
  return score;
})();
