const fs = require("node:fs");
const path = require("node:path");
const esbuild = require("esbuild");
const read = name => fs.readFileSync(path.join(__dirname, name), "utf8").replace(/^\uFEFF/, "");

// Audio, geometry, scores and all shaders are compiled into one local script.
function build(destination, qa = false) {
  const scripts = [
    "grand-audio.js", "study-score.js", "classical.js", "nocturne.js", "read-midi.js", "songbook.js",
    "grand-base.js", "grand-geometry.js", "grand-hall.js", "grand-water.js", "grand-view.js", "grand-input.js"
  ];
  if (qa) scripts.push("grand-debug.js");
  const script = esbuild.buildSync({
    bundle: true, format: "iife", minify: true, legalComments: "none", write: false,
    target: ["chrome107","firefox110","safari16"],
    stdin: { contents: scripts.map(read).join("\n"), resolveDir: __dirname }
  }).outputFiles[0].text;
  const licence = read("node_modules/three/LICENSE");
  const html = read("grand-head.html") + "\n<script>\n/*\n" + licence + "\n*/\n"
    + script.replace(/<\/script/gi, "<\\/script") + "\n</script></body></html>\n";
  fs.writeFileSync(destination, html);
  console.log(path.basename(destination), Buffer.byteLength(html), "bytes");
}
if (require.main === module) build(path.join(__dirname, "..", "index.html"));
module.exports = build;

