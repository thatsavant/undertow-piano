// Offline smoke tests. Debug hooks are bundled into the temporary test copy only.
const { chromium } = require("playwright-core");
const assert = require("node:assert/strict");
const path = require("node:path");
const fs = require("node:fs");
const os = require("node:os");
const { pathToFileURL } = require("node:url");
const build = require("./build.cjs");

async function check() {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(),"undertow-test-"));
  const plain = path.join(tmp,"Undertow.html");
  const debug = path.join(tmp,"debug.html");
  const recording = path.join(tmp,"take.mid");
  build(plain); build(debug,true);
  const browser = await chromium.launch({
    channel: "chrome", headless: true, args: ["--enable-gpu","--ignore-gpu-blocklist"]
  });
  try {
    const context = await browser.newContext({viewport:{width:1440,height:900},hasTouch:true});
    await context.setOffline(true);
    const p = await context.newPage();
    const errors = [];
    p.on("request", r=>{ if(!r.url().startsWith("file:")) errors.push(r.url()) });
    p.on("pageerror",e=>errors.push(String(e)));
    p.on("console",m=>{if(m.type()==="error") errors.push(m.text())});
    const key = k=>p.keyboard.press(k);
    const click = s=>p.locator("#"+s).click();
    await p.goto(pathToFileURL(plain).href);
    await p.waitForFunction(()=>document.querySelectorAll("#guides span").length===16);
    await click("concert");
    assert.equal(await p.locator("#pieces button").count(),10);
    await p.locator("#pieces button").first().click();
    await p.waitForFunction(()=>Number(document.querySelector("#progress").value)>.65);
    await click("play");
    assert.equal(await p.locator("#play").getAttribute("aria-label"),"Play");
    await click("free");
    await p.goto(pathToFileURL(debug).href);
    await p.waitForFunction(()=>window.metrics&&metrics().frames.triangles>0);
    const centers=await p.evaluate(()=>window.centers());
    assert.equal(centers.length,88);
    assert.ok(centers.every(([expected,actual])=>actual===expected));
    for(const [i,k] of [..."awsedftgyhujkolp"].entries()){
      await p.keyboard.down(k);
      assert.equal(await p.evaluate(()=>metrics().live[0]),60+i);
      await p.keyboard.up(k);
    }
    await key("Escape");
    await click("record");
    await p.keyboard.down("Space");
    for(const k of ["h","g","s"]) { await key(k); await p.waitForTimeout(145); }
    await p.keyboard.up("Space");
    await click("record");
    await click("select");
    const download=p.waitForEvent("download");
    await click("export");
    await (await download).saveAs(recording);
    const notes=await p.evaluate(a=>window.readMidi(Uint8Array.from(a)),[...fs.readFileSync(recording)]);
    assert.deepEqual(notes.map(n=>n[1]),[69,67,62]);
    assert.ok(notes[0][5]>notes[0][2]);
    await p.setInputFiles("#file",recording);
    await p.waitForFunction(()=>metrics().cursor===3);
    await click("free");
    await p.setViewportSize({width:390,height:844});
    for(const octave of [0,4,8]){
      const last=await p.evaluate(()=>metrics().oct);
      for(let i=0;i<Math.abs(octave-last);i++)await key(octave<last?"z":"x");
      await p.waitForTimeout(160);
      const [m,,x,y]=await p.evaluate(()=>centers().find(([n,h,x,y])=>
        h===n&&x>4&&x<innerWidth-4&&document.elementFromPoint(x,y)?.id==="stage"));
      await p.touchscreen.tap(x,y);
      await p.waitForFunction(()=>metrics().bursts.length>0);
      assert.equal(await p.evaluate(()=>metrics().bursts.at(-1)[0]),m);
      await key("Escape");
    }
    await p.evaluate(()=>freeze());
    const results=await p.evaluate(()=>soundQA());
    console.table(results);
    assert.ok(results.every(([,valid,played,expected])=>valid&&played===expected));
    assert.equal(await p.evaluate(()=>metrics().err),0);
    assert.deepEqual(errors,[]);
    console.log("Offline, MIDI, keyboard, touch and score timing checks passed.");
  } finally {
    await browser.close();
    for (const file of [debug,plain,recording]) if(fs.existsSync(file))fs.unlinkSync(file);
    fs.rmdirSync(tmp);
  }
}
check().catch(error=>{console.error(error);process.exitCode=1});
