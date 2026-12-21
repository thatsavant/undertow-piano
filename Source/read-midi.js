// Standard MIDI Files, formats 0 and 1. No playback device or network access.
window.readMidi = function readMidi(buffer) {
  const fail = (message = 'This MIDI file is incomplete or malformed.') => {
    throw new Error(message);
  };
  if (!buffer || !Number.isSafeInteger(buffer.byteLength) || buffer.byteLength < 14)
    fail('Choose a Standard MIDI File (.mid or .midi).');
  if (buffer.byteLength > 8*1024*1024) fail('Choose a MIDI file under 8 MB.');
  const bytes = ArrayBuffer.isView(buffer)
    ? new Uint8Array(buffer.buffer,buffer.byteOffset,buffer.byteLength)
    : new Uint8Array(buffer);
  const fileEnd = bytes.length;
  let p = 0, end = fileEnd;
  function byte() {
    if (p >= end) fail();
    return bytes[p++];
  }
  function data() {
    const n = byte();
    if (n > 127) fail();
    return n;
  }
  function u16() { return byte()*256 + byte(); }
  function u32() { return u16()*65536 + u16(); }
  function variable() {
    let n = 0;
    for (let j=0; j<4; j++) {
      const b = byte();
      n = n*128 + (b & 127);
      if (b < 128) return n;
    }
    fail();
  }
  function skip(n) {
    if (n > end-p) fail();
    p += n;
  }
  if (u32() !== 0x4d546864) fail('Choose a Standard MIDI File (.mid or .midi).');
  const length = u32();
  if (length < 6) fail();
  const format = u16(), tracks = u16(), division = u16();
  if (format > 1) fail('Choose a format 0 or 1 MIDI file.');
  if (!tracks || (!format && tracks !== 1) || !division) fail();
  if (tracks > 256) fail('Choose a MIDI file with 256 tracks or fewer.');
  skip(length-6);

  // Time-code divisions have a fixed tick rate independent of tempo changes.
  const smpte = division & 0x8000;
  let secondsPerTick = .5 / division;
  if (smpte) {
    const frames = 256-(division>>8), subframes = division & 255;
    if (![24,25,29,30].includes(frames) || !subframes) fail();
    secondsPerTick = 1 / (subframes * (frames===29 ? 30000/1001 : frames));
  }

  // Gather channel events in ticks. A tempo track may come after the piano.
  const stream = [];
  let totalEvents = 0, strikes = 0, lastTick = 0, chunks = 0;
  for (let tr=0; tr<tracks;) {
    if (++chunks > 1024) fail();
    const type = u32(), size = u32();
    if (type !== 0x4d54726b) { skip(size); continue; }
    if (size > fileEnd-p) fail();
    end = p+size;
    let tick = 0, running = 0;
    while (p < end) {
      if (++totalEvents > 300000) fail('This MIDI file has too many events.');
      tick += variable();
      let status = byte();
      if (status < 128) {
        if (!running) fail();
        status = running;
        --p;
      }
      if (status >= 0xf0) {
        running = 0;
        if (status === 0xf0 || status === 0xf7) { skip(variable()); continue; }
        if (status !== 0xff) fail();
        const meta = data(), len = variable();
        if (meta === 0x2f) {
          if (len !== 0) fail();
          break;
        }
        if (meta === 0x51) {
          if (len !== 3) fail();
          const micros = byte()*65536 + u16();
          if (!micros) fail();
          if (!smpte) stream.push([tick,-1,micros]);
        } else skip(len);
        continue;
      }
      running = status;
      const op = status >> 4, ch = status & 15;
      const key = data();
      if (op===12 || op===13) continue;
      const value = data();
      if (ch===9) continue;
      if (op===11 && (key===120 || key===123)) stream.push([tick,-2,ch]);
      if (op===11 && key===64) stream.push([tick,-3,ch,value>=64]);
      if (op===11 && (key===120 || key===121)) stream.push([tick,-3,ch,false]);
      // CC64 holds the sound, not the physical key. Lift keys on note-off.
      if ((op!==8 && op!==9) || key<21 || key>108) continue;
      const velocity = op===9 ? value : 0;
      if (velocity && ++strikes > 24000) fail('Choose a MIDI file with at most 24,000 piano notes.');
      stream.push([tick,ch*128+key,velocity]);
    }
    lastTick = Math.max(lastTick,tick);
    p = end;
    end = fileEnd;
    tr++;
  }
  if (!strikes) fail('No playable piano notes found in this MIDI file.');
  stream.sort((a,b)=>a[0]-b[0]);

  const held = new Map(), notes = [], dampers = Array.from({length:16},()=>[]);
  const sustain = Array(16).fill(false);
  let t = 0, previous = 0;
  function setPedal(channel,pressed){
    sustain[channel]=pressed;
    if(!pressed){
      for(const note of dampers[channel]){
        if(t>note[0]+note[2]) note[5]=Math.min(3600-note[0],t-note[0]);
      }
      dampers[channel].length=0;
    }
  }
  function lift(id, all=false) {
    const q = held.get(id);
    if (!q) return;
    do {
      const note = q.notes[q.head++];
      note[2] = Math.max(.025,t-note[0]);
      if(sustain[id>>7])dampers[id>>7].push(note);
    } while (all && q.head < q.notes.length);
    if (q.head === q.notes.length) held.delete(id);
  }
  for (const [tick,id,value,pressed] of stream) {
    // Trim the lead-in while honoring every tempo mark before the first note.
    if (notes.length) t += (tick-previous)*secondsPerTick;
    previous = tick;
    if (id===-1) { secondsPerTick = value/(1000000*division); continue; }
    if (id===-3) { setPedal(value,pressed); continue; }
    if (id===-2) {
      for (let m=21; m<=108; m++) lift(value*128+m,true);
      continue;
    }
    if (!value) { lift(id); continue; }
    if (t>3600) fail('Choose a MIDI performance shorter than one hour.');
    const note = [t,id & 127,0,value/127];
    notes.push(note);
    if (!held.has(id)) held.set(id,{head:0,notes:[]});
    held.get(id).notes.push(note);
  }
  t += (lastTick-previous)*secondsPerTick;
  for (const id of held.keys()) lift(id,true);
  for (let i=0;i<16;i++) setPedal(i,false);

  // Orchestral tracks often double a pitch. Give it one hammer and one key.
  const result = [], last = [];
  for (const n of notes) {
    if (n[0]+n[2]>3600) fail('Choose a MIDI performance shorter than one hour.');
    const old = last[n[1]];
    if (old && n[0]===old[0]) {
      old[2] = Math.max(old[2],n[2]);
      old[3] = Math.max(old[3],n[3]);
      if(old[5]||n[5])old[5]=Math.max(old[5]||0,n[5]||0,old[2]);
      continue;
    }
    if (old && old[0]+old[2]>n[0]) old[2] = n[0]-old[0];
    if (old && old[5] && old[0]+old[5]>n[0]) old[5] = n[0]-old[0];
    last[n[1]] = n;
    if (result.length>=160 && n[0]-result[result.length-160][0]<.25)
      fail('This MIDI file plays too many notes at once.');
    result.push(n);
  }
  return result;
};
