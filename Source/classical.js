// Hand-voiced performances. Public-domain notation checked against Mutopia
// 931 (S. Samelis), 5 (T. Erbsland) and 37 (E. Robertson). No recorded audio.
window.classics = (() => {
  function performance(play) {
    let t = 0;
    const events = [], ms = n => Math.round(n*1000)/1000;
    const strike = (offset, keys, length, volume, roll=0) => {
      if (!keys) return;
      const pitches = [].concat(keys);
      pitches.forEach((k,i) => events.push([ms(t+offset+i*roll), k,
        ms(length-i*roll), ms(volume * (i===pitches.length-1 ? 1 : .81))]));
    };
    play(strike, seconds => { t += seconds; });
    events.sort((a,b) => a[0]-b[0]);
    // When a key is shared between two voices allow it to lift before a restrike.
    const last = {};
    for (const note of events) {
      const previous = last[note[1]];
      if (previous) previous[2] = ms(Math.min(previous[2],note[0]-previous[0]-.027));
      last[note[1]] = note;
    }
    return events;
  }

  const elise = performance((hit, advance) => {
    const a = [45,52,57,0,0,0], e = [40,52,56,0,0,0], first = [76,75,76,71,74,72];
    // One bar of 3/8. Each hand can divide its beat into two, three or four.
    // Zero is silence and -1 sustains the previous attack.
    function bar(seconds, v, right, left=[], pedal=false) {
      [right,left].forEach((keys,hand) => {
        const step = seconds/keys.length;
        keys.forEach((key,i) => {
          if (!key || key===-1) return;
          let n = i+1;
          while (keys[n]===-1) ++n;
          const pos = step*i + .008*Math.sin(i*2*Math.PI/keys.length);
          const len = pedal && hand && i<3 ? seconds-pos-.03 : (n-i)*step*.99;
          const weight = hand ? (i===0 ? .80 : .61) : 1;
          const pulse = i===0 ? 1 : 1-.13*(i%3===1)-.06*(i%3===2);
          hit(pos,key,len,v*weight*pulse,.007);
        });
      });
      advance(seconds);
    }
    const join = [69,-1,0,71,72,74];
    function theme(v, ending) {
      bar(1.12,v,first);
      bar(1.08,v-.025,[69,-1,0,60,64,69],a,true);
      bar(1.09,v+.01,[71,-1,0,64,68,71],e,true);
      bar(1.18,v+.05,[72,-1,0,64,76,75],a,true);
      bar(1.09,v+.015,first);
      bar(1.07,v-.02,[69,-1,0,60,64,69],a,true);
      bar(ending==='end'?1.47:1.2,v,[71,-1,0,64,72,71],e,true);
      if (ending==='repeat') bar(.79,v-.06,[69,-1,-1,-1],[45,52,57,0],true);
      if (ending==='join') bar(1.12,v-.04,join,a,true);
      if (ending==='turn') bar(1.18,v,[69,-1,0,[64,72],[65,72],[64,67,72]],
        [45,52,57,[58,60],[57,60],[55,58,60]]);
      if (ending==='pulse') bar(1.19,v,[69,-1,0,0,0,0],[45,45,45,45,45,45]);
      if (ending==='end') { hit(0,[33,45,69],1.56,.48,.016); advance(1.56); }
    }
    function answer(v, ending) {
      bar(1.07,v+.08,[76,-1,-1,67,77,76],[48,55,60,0,0,0],true);
      bar(1.06,v+.05,[74,-1,-1,65,76,74],[43,55,59,0,0,0],true);
      bar(1.09,v,[72,-1,-1,64,74,72],a,true);
      bar(1.13,v-.02,[71,-1,0,64,76,0],[40,52,64,0,0,64]);
      bar(1.28,v-.09,[0,76,88,0,0,75],[76,0,0,75,76,0]);
      bar(1.23,v-.06,[76,0,0,75,76,75],[0,75,76,0,0,0]);
      theme(v-.025,ending);
    }
    bar(.415,.56,[76,75]); theme(.55,'repeat');
    bar(.40,.50,[76,75]); theme(.52,'join');
    answer(.59,'join'); answer(.56,'turn');

    // F-major episode, grace notes leading into the first downbeat.
    hit(-.125,65,.09,.41); hit(-.065,69,.10,.46);
    const f = [53,57,60,57,60,57], g=[[65,67],[64,67],[62,65,67]];
    bar(1.21,.66,[72,-1,-1,-1,-1,-1,-1,-1,77,-1,-1,76],f);
    bar(1.17,.67,[76,-1,-1,-1,74,-1,-1,-1,82,-1,-1,81],[53,58,62,58,62,58]);
    bar(1.10,.68,[81,79,77,76,74,72],[53,64,[53,55,58],64,[53,55,58],64]);
    hit(.69,70,.07,.45);
    bar(1.19,.59,[70,-1,-1,-1,69,-1,-1,-1,69,67,69,70],f);
    bar(1.12,.61,[72,-1,-1,-1,74,75],f);
    bar(1.14,.66,[76,-1,-1,76,77,69],[52,57,60,57,[50,62],53]);
    bar(1.21,.63,[72,-1,-1,-1,-1,-1,-1,-1,74,-1,-1,71],[55,64,55,64,55,65]);
    for (let pass=0;pass<2;++pass) {
      bar(1.12,.61+pass*.035,[72,79,67,79,69,79,71,79,72,79,74,79],
        [pass?60:[60,64],-1,0,...g]);
      bar(1.16,.68+pass*.025,[76,79,84,83,81,79,77,76,74,79,77,74],
        [[60,64,67],[53,57],[55,59]]);
    }
    bar(1.19,.63,[76,77,76,75,76,71,76,75,76,71,76,75],[[56,59],0,0]);
    bar(1.19,.57,[76,-1,-1,71,76,75]);
    bar(1.24,.51,[76,-1,-1,71,76,75]);
    bar(1.26,.46,[76,75,76,75,76,75]);
    theme(.49,'join'); answer(.56,'pulse');

    // The low A becomes a repeated pedal point below a chorale.
    const dissonance = [[64,67,70,73],-1,-1], resolution=[[65,69,74],-1,-1,-1,[73,76],[74,77]];
    function pulse(v,r,key,seconds=1.15) { bar(seconds,v,r,Array(6).fill(key)); }
    pulse(.66,dissonance,45);
    pulse(.65,resolution,45);
    pulse(.72,[[68,74,77],-1,[68,74,77]],45);
    pulse(.63,[[69,72,76],-1,-1],45);
    pulse(.64,[[65,74],-1,-1,-1,[64,72],[62,71]],[38,45]);
    pulse(.72,[[60,66,69],-1,[60,69]],[39,45]);
    bar(1.19,.68,[[60,69],[64,72],[62,71]],[[40,45],[40,45],[40,45],[40,45],[40,44],[40,44]]);
    bar(1.26,.62,[[60,69],-1,-1],[[33,45],45,45,45,45,45]);
    pulse(.68,dissonance,45);
    pulse(.73,resolution,45);
    pulse(.78,[[74,77],-1,[74,77]],45);
    pulse(.79,[[74,77],-1,-1],46);
    pulse(.73,[[67,75],-1,-1,-1,[65,74],[63,72]],46);
    pulse(.66,[[62,65,70],-1,[62,65,69]],46);
    pulse(.65,[[62,65,68],-1,[62,65,68]],47,1.26);
    bar(1.37,.58,[[60,64,69],-1,0],[48,-1,0]);
    bar(1.46,.51,[[64,71],0,0],[[52,56],0,0]);
    const am=[57,60,64];
    for (let i=0;i<3;i++) bar(1.17-.04*i,.49+.07*i,
      [57,60,64,69,72,76,74,72,71].map(n=>n+12*i),[i?am:33,0,am]);
    bar(1.03,.69,[94,93,92,91,90,89,88,87,86],[am,0,0]);
    bar(1.19,.60,[85,84,83,82,81,80,79,78,77]);
    theme(.54,'join'); answer(.54,'end');
  });

  const prelude = performance((hit, advance) => {
    // BWV 846. The first two voices hold through each half-measure.
    const figures = [
      [60,64,67,72,76],[60,62,69,74,77],[59,62,67,74,77],[60,64,67,72,76],
      [60,64,69,76,81],[60,62,66,69,74],[59,62,67,74,79],[59,60,64,67,72],
      [57,60,64,67,72],[50,57,62,66,72],[55,59,62,67,71],[55,58,64,67,73],
      [53,57,62,69,74],[53,56,62,65,71],[52,55,60,67,72],[52,53,57,60,65],
      [50,53,57,60,65],[43,50,55,59,65],[48,52,55,60,64],[48,55,58,60,64],
      [41,53,57,60,64],[42,48,57,60,63],[44,53,59,60,62],[43,53,55,59,62],
      [43,52,55,60,64],[43,50,55,60,65],[43,50,55,59,65],[43,51,57,60,66],
      [43,52,55,60,67],[43,50,55,60,65],[43,50,55,59,65],[36,48,55,58,64]
    ];
    const contour = [.54,.57,.60,.51,.61,.56,.62,.54,.52,.57,.49,.62,.65,.60,.55,.54,
                     .58,.64,.52,.56,.60,.64,.67,.63,.57,.60,.64,.70,.75,.70,.62,.54];
    const cell = [0,1,2,3,4,2,3,4], touch = [1,.76,.79,.88,1,.75,.83,.94];
    figures.forEach((row,i) => {
      const step = .198 + .006*Math.cos(i*.65) + ([3,10,18,28,31].includes(i) ? .009 : 0);
      for (let j=0;j<16;j++) {
        const p=j%8, t=j*step+.009*Math.sin(Math.PI*p/4);
        const length = p<2 ? (8-p)*step-.03 : step*1.33;
        hit(t,row[cell[p]],length,contour[i]*touch[p]*(j<8?1:.94));
      }
      advance(step*16);
    });
    function cadence(notes, v, slow) {
      const steps = notes.map((_,i) => .205 + slow*(i/15)**3);
      const total = steps.reduce((a,b) => a+b,0);
      let length = 0;
      notes.forEach((m,i)=> {
        const d = steps[i];
        hit(length,m,i<2?total-length-.03:d*1.31,v*(1-.022*i+.06*Math.sin(i*1.43)));
        length+=d;
      });
      advance(length);
    }
    cadence([36,48,53,57,60,65,60,57,60,57,53,57,53,50,53,50],.62,.041);
    cadence([36,47,67,71,74,77,74,71,74,71,67,71,62,65,64,62],.66,.19);
    hit(0,[36,48,64,67,72],4.85,.56,.046);
  });

  const gymnopedie = performance((hit,advance) => {
    // The melody often floats across a change of bass. Beat numbers include ties.
    const g = [59,62,66], d = [57,61,66], sus = [48,52,57,62], dom = [48,54,57,62];
    for (const second of [false,true]) {
      const pulse = second ? .802 : .781;
      function waltz(bass, inner, tune=[], v=.5, stretch=1) {
        const q = pulse*stretch;
        hit(0,bass,2.985*q,v*.81,.011);
        hit(1.025*q,inner,1.94*q,v*.72,.009);
        tune.forEach(([b,key,len,weight=1]) => {
          hit(q*b+.017,key,len*q-.018,v*weight,.013);
        });
        advance(3*q);
      }
      function opening(v) {
        waltz(43,g,[[1,78,1],[2,81,1,.96]],v);
        waltz(38,d,[[0,79,1],[1,78,1,.93],[2,73,1,.89]],v+.045,.97);
        waltz(43,g,[[0,71,1],[1,73,1],[2,74,1,1.06]],v+.085,.99);
        waltz(38,d,[[0,69,3]],v+.01,1.04);
      }
      waltz(43,g,[],.435,1.045); waltz(38,d,[],.41,1.03);
      waltz(43,g,[],.45); waltz(38,d,[],.43,1.045);
      opening(.49);
      waltz(43,g,[[0,66,12]],.55); waltz(38,d,[],.49);
      waltz(43,g,[],.45); waltz(38,d,[],.39,1.05);
      opening(.475);
      waltz(42,d,[[0,73,3]],.54); waltz(35,g,[[0,78,3]],.57,1.07);
      waltz(40,[55,59],[[0,64,9]],.48); waltz(40,[59,62,67],[],.45);
      waltz(38,[53,57,62],[],.43,1.04);
      const three = (x,y,z) => [[0,x,1],[1,y,1,.94],[2,z,1,.99]];
      waltz(33,[57,60,64],three(69,71,72),.50);
      waltz(38,[55,59,64],three(76,74,71),.56,.98);
      waltz(38,[50,55,59,64],three(74,72,71),.59,.99);
      waltz(38,sus,[[0,74,5]],.56,1.01);
      waltz(38,dom,[[2,74,1]],.48,1.025);
      waltz(38,[57,60,65],three(76,77,79),.57,.96);
      waltz(38,[57,60,64],three(81,72,74),.64,.985);
      waltz(38,[50,55,59,64],three(76,74,71),.585);
      waltz(38,sus,[[0,74,5]],.51,1.01);
      waltz(38,dom,[[2,74,1]],.50,1.04);
      waltz(40,[59,64,67],[[0,79,3]],.565);
      if (second) {
        waltz(40,[57,62,65,69],[[0,77,3]],.625);
        waltz(40,[57,60,65],three(71,72,77),.59,.985);
        waltz(40,[60,64,69],three(76,74,72),.545);
        waltz(40,[57,60,65,69],three(76,74,72),.51,1.035);
      } else {
        waltz(42,d,[[0,78,3]],.62);
        waltz(35,g,three(71,69,71),.55,.985);
        waltz(40,[61,64,69],three(73,74,76),.59);
        waltz(40,[57,61,66,69],three(73,74,76),.54,1.025);
      }
      waltz(40,null,[[0,second?65:66,3],[1,[47,57,62],1,.75],[2,[52,59,62,67],1,.68]],.485,1.06);
      waltz([45,55],null,[[0,[60,64,69,72],3]],.45,second?1.18:1.08);
      waltz([38,45,50],null,[[0,[62,second?65:66,69,74],3]],.425,second?1.8:1.12);
    }
  });

  return [
    {title:'Für Elise',composer:'Ludwig van Beethoven',subtitle:'WoO 59 · A minor',score:elise},
    {title:'Prelude in C Major',composer:'Johann Sebastian Bach',subtitle:'BWV 846 · Book I',score:prelude},
    {title:'Gymnopédie No. 1',composer:'Erik Satie',subtitle:'Lent et douloureux',score:gymnopedie}
  ];
})();
