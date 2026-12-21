<div align="center">

# UNDERTOW
**An 88-key grand piano that remembers your last phrase.**

[Play live](https://undertow-piano.vercel.app) · [Download the piano](https://github.com/thatsavant/undertow-piano/releases/latest/download/Undertow.html) · [Watch Für Elise](https://github.com/thatsavant/undertow-piano/releases/latest/download/Fur-Elise-X.mp4)

[![A black grand piano surrounded by blue filaments in a circular concert hall](media/hall.jpg)](https://undertow-piano.vercel.app)

**88 keys** · **10 performances** · **4,887 scored notes** · **1 offline HTML file**

</div>

## Try three notes

Press **S**, then **F**, then **K**. Leave a longer gap before the last note. Each key sends a bubble into the glass above it. Take your hands off the keyboard and watch the beads fall back to their keys. The melody returns in reverse, including the uneven rhythm.

Water Echo listens to the last four seconds of playing. Turn it off for a conventional piano, or improvise a second voice over the returning phrase.

| At the keyboard | Inside a bubble |
|:---:|:---:|
| ![Keys lit by rising plumes](media/keys.jpg) | ![Curved reflection of the playing keyboard](media/reflection.jpg) |
| A strike drives the sound, key hinge and light. | A second camera renders the moving keys into the bead. |

## Take a seat

Open [the live piano](https://undertow-piano.vercel.app) or save **index.html** and double-click it. Use a browser with WebGL 2 and hardware acceleration. The first interaction starts audio. You can also click, touch or drag along the keys.

| Control | What it does |
| --- | --- |
| A S D F G H J K L | White keys from middle C |
| W E T Y U O P | Black keys |
| Z / X | Move down or up an octave |
| Space / Shift | Hold sustain / strike harder |
| V / B | Toggle key guides / hide the interface |
| Enter / Esc | Play or pause a concert / stop |

**Record** saves your performance for the current session. To keep it, open the concert library with the take selected and choose **Download take**. MIDI export includes pedal timing. **Open MIDI file** accepts local format 0 and 1 files and combines pitched tracks into one piano part.

## Choose a performance

Start with **Für Elise** for the reflected keyboard at five seconds. Choose **Glass Tide** for the full concert hall reveal. Director follows the score, Keys holds still, and Orbit lets you drag around the grand and zoom with the wheel.

| Program | Included music |
| --- | --- |
| Beethoven | Für Elise · Moonlight Sonata, first movement · Ode to Joy, arranged theme |
| Bach and Satie | Prelude in C Major, BWV 846 · Gymnopédie No. 1 |
| Scott Joplin | The Entertainer, introduction and repeated first strain |
| Traditional | Greensleeves · Amazing Grace |
| Original miniatures | Glass Tide · First Light |

## Inside the instrument

Built with **Astra**. Three.js geometry, shader code, scores and Web Audio synthesis are bundled into the page. The sound engine generates hammer attacks, detuned string vibrations, soundboard resonance and a stereo room response. The water uses animated particles and shader effects. The browser does not fetch a model, a recording or a texture.

The score transcriptions reference [Beethoven](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=931), [Moonlight](https://github.com/craigsapp/beethoven-piano-sonatas/blob/main/reference-edition/sonata14-1.pdf), [Bach](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=5), [Satie](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=37) and [Joplin](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=263). Timing and dynamics are programmed performances.

### Rebuild and test

Use Node.js and local Chrome for development. From the repository root run

```sh
cd Source
npm ci
npm run build
npm test
```

The build writes **index.html** at the repository root. The test suite opens the instrument offline and checks key positions, typing, simulated touch, note scheduling and a MIDI round trip. The media directory is only for this README.
