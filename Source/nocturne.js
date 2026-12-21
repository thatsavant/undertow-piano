// Original performance timing and voicing. Pitch references: Beethoven,
// Sonata XIV, Durand 1915 (Dukas), and Joplin, 1902 (Mutopia 263).
window.nocturnes = (() => {
  function perform(play) {
    let t=0;
    const notes=[], round=n=>Math.round(n*1000)/1000;
    function sound(at, keys, duration, v, stagger=0) {
      if (!keys) return;
      const chord=[].concat(keys);
      chord.forEach((m,i) => notes.push([round(t+at+i*stagger),m,
        round(duration-i*stagger),round(v*(i===chord.length-1?1:.79))]));
    }
    play(sound,dt=>{t+=dt;});
    notes.sort((a,b)=>a[0]-b[0]);
    const last={};
    for (const n of notes) {
      const prior=last[n[1]];
      if (prior) prior[2]=round(Math.min(prior[2],n[0]-prior[0]-.026));
      last[n[1]]=n;
    }
    return notes;
  }

  const moonlight = perform((sound,advance)=>{
    const octave = m=>[m,m+12], tune = m=>[0,0,0,[m]], repeat = m=>[m,0,0,[m]];
    const tonic=[56,61,64], dominant=[56,63,66], sub=[61,66,69];
    const low=[37,44,49], leading=[36,44,48], rising=[52,56,61,...tonic,...tonic,...tonic];
    // Four quarters. A single triplet or pair fills the bar when repeated.
    // The melody can share an attack with the inner triplets.
    function bar(v,bass,inner,melody=[],stretch=1,bassTie=0) {
      const q=1.144*stretch, trip=inner.length===3 ? [...inner,...inner,...inner,...inner] :
        inner.length===6 ? [...inner,...inner] : inner;
      const point=x=>x*q+.012*Math.sin(x*Math.PI/2);
      function line(keys,level,isBass) {
        keys.forEach((m,i)=>{
          if (!m) return;
          const beat=i*4/keys.length, at=point(beat);
          const next=keys.findIndex((x,k)=>k>i && x);
          const end=next<0?4:next*4/keys.length;
          if (m<0) return;
          const attack=v*level*(1+.04*Math.sin(beat*1.7));
          if (!isBass && Array.isArray(m)) {
            sound(at,m[0],q*.69,attack*.94);
            sound(at+.75*q,m[0],q*.24,attack*.82);
          } else {
            const tail=isBass && i===0 ? 1.144*bassTie : 0;
            sound(at,isBass && !Array.isArray(m)?octave(m):m,point(end)-at-.018+tail,attack,isBass?.008:0);
          }
        });
      }
      line(bass,.92,true);
      line(melody,1.19,false);
      trip.forEach((m,j)=>{
        if (!m || (j%3===0 && melody[j*melody.length/12]===m)) return;
        const lead=!melody.length;
        const strength=(lead?.92:.71)*[1,.83,.87][j%3]*(1+.06*Math.sin(j*.53));
        sound(point(j/3)+.008,m,q*(lead?.86:.76),v*strength);
      });
      advance(4*q);
    }
    const firstTheme = (v)=>{
      bar(v,[low],rising,tune(68));
      bar(v+.02,[leading],dominant,repeat(68));
      bar(v+.07,[37,30],[...tonic,...tonic,57,61,66,57,61,66],[68,69],.99);
      bar(v+.055,[35,35],[56,59,64,56,59,64,57,59,63,57,59,63],[68,0,66,71],1.02);
    };
    bar(.45,[37],tonic,[],1.035); bar(.435,[35],tonic);
    bar(.48,[33,30],[57,61,64,57,61,64,57,62,66,57,62,66]);
    bar(.515,[32,32],[56,60,66,56,61,64,56,61,63,54,60,63],[],1.04);
    firstTheme(.46);
    bar(.46,[40],[56,59,64],[64,-1,0,0],1.055);
    bar(.45,[40],[55,59,64],tune(67));
    bar(.485,[38],[55,59,65],repeat(67));
    bar(.52,[36,35,34,0],[55,60,64,55,60,64,55,61,64,54,61,64],[67,0,0,66]);
    bar(.54,[35,0,[40],[43]],[54,59,62,54,59,62,55,59,61,52,59,61],[66,0,67,64]);
    bar(.51,[[42],30],[54,59,62,54,59,62,54,58,61,54,58,61],[66,66],1.06);
    const contrast=[59,63,66], minor=[59,64,67];
    bar(.455,[35],[59,62,66,59,62,66,...contrast,...contrast],[59,-1,0,71],1,.975);
    bar(.55,[0,40,43,40],minor,[72,0,0,70],.975);
    bar(.49,[35],contrast,[71,0,0,71],1,.975);
    bar(.585,[0,40,43,40],minor,[72,0,0,70],.975);
    bar(.55,[35,32],[...contrast,...contrast,59,62,65,59,62,65],[71,71]);
    bar(.55,[29,30],[59,61,68,59,61,68,57,61,66,57,61,66],[71,69]);
    bar(.52,[35,36],[55,59,62,55,59,62,54,57,63,54,57,63],[67,66]);
    bar(.47,[[37],[37]],[49,54,57,49,54,57,49,54,56,49,53,56],[61,0,61,61],1.05);
    bar(.49,[[30,37,42]],[54,57,61,57,61,66,...sub,...sub],[54,-1,0,[73]]);
    bar(.51,[[41,49,53]],[61,68,71],repeat(73));
    bar(.54,[42,0,39,37],[...sub,...sub,60,66,69,...sub],[73,0,72,73]);
    bar(.585,[leading,0,0,leading],[63,66,68],[75,0,0,75]);
    bar(.61,[low,0,30,31],[64,68,73,64,68,73,63,66,69,61,64,70],[76,0,75,73],.985);
    bar(.56,[32],[72,60,63,68,60,63,69,60,63,66,60,63],[0,68,69,66]);
    bar(.51,[32],[0,60,63,56,60,63,57,60,63,54,60,63],[0,56,57,54]);
    bar(.55,[32],[52,64,68,73,64,68,76,64,68,73,64,68],[0,73,76,73]);
    bar(.49,[32],[0,52,56,61,52,56,64,52,56,61,52,56],[0,61,64,61]);

    // The upper line climbs nearly four octaves above a G-sharp pedal.
    bar(.50,[32],[51,57,54,60,57,63,60,66,63,69,66,72],[],.99);
    bar(.53,[32],[52,61,56,64,61,68,64,73,68,76,73,68],[],.97);
    bar(.585,[32],[61,67,64,70,67,73,70,76,73,79,76,82],[],.94);
    bar(.645,[32],[66,72,69,75,72,78,75,81,78,84,81,87],[],.97,8.1);
    bar(.595,[],[84,78,81,75,78,72,75,69,72,66,69,63],[],1.025);
    bar(.51,[],[66,60,63,57,60,54,57,51,54,49,54,57]);
    bar(.48,[32],[48,54,56,57,56,54,51,54,57,49,54,57],[48,0,51,49]);
    bar(.46,[32],[48,54,56,57,56,54,50,54,57,49,54,57],[48,0,50,49]);
    bar(.44,[32,33],[48,54,56,57,56,54,49,52,61,49,52,61],[48,-1]);
    bar(.445,[30,32],[51,57,61,51,57,61,51,56,60,51,54,60],[],1.09);

    firstTheme(.445);
    bar(.48,[40],[56,59,64,59,64,68,59,64,68,59,64,68],[64,-1,0,[71]]);
    bar(.515,[39],[59,66,69],repeat(71));
    bar(.54,[40,0,39,37],[59,64,68,59,64,68,60,66,68,61,64,68],[71,0,72,73]);
    bar(.595,[leading,low],[63,66,68,63,66,68,64,68,73,64,68,73],[75,76]);
    bar(.55,[30,32],[62,66,69,62,66,69,60,66,68,60,66,68],[74,72],1.035);
    bar(.515,[37],[61,64,68,61,64,68,61,65,68,61,65,68],[73,0,0,73],1,.98);
    bar(.565,[0,42,45,42],sub,[74,0,0,72],.98);
    bar(.51,[37],[61,65,68],[73,0,0,73],1,.98);
    bar(.59,[0,42,45,42],sub,[74,0,0,72],.98);
    bar(.56,[37,30],[61,65,68,61,65,68,...sub,...sub],[73,73]);
    bar(.53,[39,0,0,40],[59,66,69,59,66,69,59,66,69,59,64,68],[71,0,0,71]);
    bar(.53,[37,39,36,37],[57,64,68,57,63,66,56,63,66,...tonic],[69,69,68,68]);
    bar(.565,[33,0,32,30],[54,61,63,54,61,63,56,61,63,57,61,63],[66,0,68,69]);
    bar(.58,[32,32],[...tonic,...tonic,54,60,63,54,60,63],[68,68],1.085);

    // The dotted rhythm returns in the bass, beneath the last two cascades.
    sound(0,61,.728,.51);
    bar(.45,[[37]],rising,repeat(44));
    bar(.465,[[36]],dominant,repeat(44));
    const ascent=[56,64,61,68,64,73,68,76,73,80,76,73];
    const descent=[72,75,69,72,66,69,63,66,57,57,56,54];
    for (let n=0;n<2;n++) {
      bar(.55-n*.055,[[37]],n?[[52,61],...ascent.slice(1)]:ascent,repeat(44));
      sound(3*1.144,60,1.12,.385);
      bar(.535-n*.065,[[32]],descent,repeat(44));
    }
    sound(0,37,1.144*(4*1.06+2*1.125)-.027,.38);
    bar(.435,[[44],[49]],[[52,61],56,61,64,61,56,0,52,56,61,56,52],[],1.06);
    bar(.405,[[44],-1],[0,49,52,56,52,49,44,49,44,40,44,40],[],1.125);
    sound(0,37,2.43,.34);
    sound(2.51,[37,44,49,52,56,61],2.44,.395,.008);
    advance(5.12);
    sound(0,[37,44,49,52,56,61],5.78,.35,.014);
  });

  const entertainer = perform((sound,advance)=>{
    // The introduction and repeated first strain, with the stop from the reprise.
    const oct=m=>[m,m+12], tri=(m,n)=>[m,n,m+12];
    function rag(right,left=[],seconds=1.264,v=.65) {
      const tick=seconds/8;
      right.forEach((key,i)=>{
        if (!key || key<0) return;
        let j=i+1;
        while (right[j]===-1) ++j;
        const length=j-i>5?(j-i)*tick-.045:((j-i)*tick*(j-i===1?.84:.95));
        sound(i*tick+(i%2?.008:0),key,length,v*(i===3||i===7?1.06:i===5?.92:1),.005);
      });
      left.forEach((key,i)=>sound(2*i*tick,key,tick*(i%2?1.14:1.45),v*(i%2?.72:.79),.004));
      advance(seconds);
    }
    rag([74,76,72,69,-1,71,67,-1].map(x=>x===-1?x:oct(x)),[],1.34,.75);
    rag([62,64,60,57,-1,59,55,-1].map(x=>x===-1?x:oct(x)),[],1.31,.69);
    rag([50,52,48,45,-1,47,45,44].map(x=>x===-1?x:oct(x)),[],1.29,.65);
    rag([oct(43),-1,0,0,[67,71,74,79],-1,62,63],[0,0,oct(31),[55,59]],1.41,.72);

    const c=tri(72,76), d=tri(74,77), e=tri(76,79), b=tri(71,74);
    const motif=[64,72,-1,64,72,-1,64,72], climb=[0,0,0,0,0,c,d,tri(75,78)];
    const answer=[e,c,d,e,-1,b,d,-1], pickup=[c,-1,-1,-1,-1,-1,62,63];
    const turn=[oct(76),oct(72),oct(74),oct(76),-1,oct(72),oct(74),oct(72)];
    const tonic=[52,55,60], fifth=[55,59], top=[55,60,64];
    const swing=[48,tonic,oct(43),[55,58,60]], stride=[oct(41),[57,60],oct(40),[55,60]];
    const walk=[43,tonic,43,[53,55,59]];
    function question(secondEnding,v) {
      rag(motif,swing,1.28,v);
      // The high C is tied over the barline.
      rag(climb,stride,1.25,v);
      rag(answer,walk,1.27,v+.03);
      if (secondEnding) rag([c,-1,-1,-1,-1,-1,oct(72),oct(74)],[48,tonic,top,0],1.30,v);
      else rag(pickup,[48,tonic,tonic,fifth],1.31,v-.03);
    }
    motif.push(-1,-1,-1,-1,-1);
    for (const pass of [0,1]) {
      question(false,.62+pass*.025);
      rag([...motif,-1],swing,1.28,.61);
      rag([0,0,0,0,0,0,tri(69,72),tri(67,72)],[oct(41),[57,60],oct(40),oct(39)]);
      rag([tri(66,72),oct(69),oct(72),oct(76),-1,oct(74),oct(72),oct(69)],
        [oct(38),[50,54,57,60],50,[54,57,60]],1.27,.69);
      rag([d,-1,-1,-1,-1,-1,62,63],[fifth,oct(43),oct(45),oct(47)],1.32,.64);
      question(true,.655);
      rag(turn,[oct(48),top,oct(46),top],1.23,.675);
      rag(turn,[oct(45),[57,60,65],oct(44),[56,60,65]],1.22,.71);
      rag(answer,[oct(43),top,43,fifth],pass?1.38:1.28,.73);
      if (pass) rag([c,-1,-1,-1,c,-1,0,0],[[48,55,60],oct(43),oct(36),0],1.65,.72);
      else rag(pickup,[[48,55,60],oct(43),oct(45),oct(47)],1.29,.66);
    }
  });

  return [
    {title:'Moonlight Sonata',composer:'Ludwig van Beethoven',subtitle:'I. Adagio sostenuto · Op. 27 No. 2',score:moonlight},
    {title:'The Entertainer',composer:'Scott Joplin',subtitle:'Introduction and first strain · Excerpt',score:entertainer}
  ];
})();
