(function () {
  const FPS = 24;
  const TOTAL_FRAMES = 240; // 10 seconds

  const MODES = [
    { id: "edit", label: "01 EDIT", color: "#38BDF8" },
    { id: "color", label: "02 COLOR", color: "#F59E0B" },
    { id: "audio", label: "03 AUDIO", color: "#22C55E" },
    { id: "motion", label: "04 MOTION", color: "#A855F7" },
    { id: "effects", label: "05 EFFECTS", color: "#EC4899" },
  ];

  const MARKER_COLORS = ["#22C55E", "#EF4444", "#A855F7", "#F97316", "#EAB308", "#E2E8F0", "#38BDF8", "#06B6D4"];

  function initialState() {
    return {
      mode: "color",
      subBank: 0,
      fine: false,
      shiftHeld: false,
      playing: false,
      playhead: 108, // 00:00:04:12
      rippleTrim: false,
      safeMargins: false,
      colorBypass: false,
      fxBypass: false,
      allFxBypass: false,
      activeFxIndex: 0,
      markerColorIdx: 0,
      clips: [
        { id: 1, name: "A001_HERO_4K", start: 0, end: 88 },
        { id: 2, name: "A002_BROLL_CITY", start: 88, end: 174 },
        { id: 3, name: "A003_CLOSEUP", start: 174, end: 240 },
      ],
      markers: [{ frame: 88, color: "#F59E0B" }],
      undoStack: [],
      copiedLook: null,
      color: {
        exposure: 0, contrast: 0, highlights: 0, shadows: 0,
        temperature: 0, tint: 0, saturation: 100, vibrance: 0,
        vignetteAmount: 0, sharpen: 0,
      },
      audio: { track: 1, volumeDb: 0, pan: 0, clipGainDb: 0, muted: false, solo: false },
      motion: { posX: 960, posY: 540, scale: 100, rotation: 0, opacity: 100, cropLeft: 0, cropRight: 0, cropTop: 0, cropBottom: 0 },
      fx: [
        { name: "Color 2027", p0: 25, p1: 50, p2: 10, p3: 0 },
        { name: "Gaussian Blur", p0: 0, p1: 100, p2: 0, p3: 0 },
        { name: "Film Grain", p0: 18, p1: 42, p2: 65, p3: 10 },
      ],
      dialAngles: [0, 0, 0, 0],
    };
  }

  let state = initialState();
  const canvas = document.getElementById("monitorCanvas");
  const ctx = canvas.getContext("2d");

  function logUxp(obj) {
    const feed = document.getElementById("uxpFeed");
    if (feed) feed.textContent = JSON.stringify(obj);
  }

  function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
  }

  function formatTC(frame) {
    const f = Math.max(0, Math.round(frame));
    const ff = f % FPS;
    const totalSec = Math.floor(f / FPS);
    const ss = totalSec % 60;
    const mm = Math.floor(totalSec / 60) % 60;
    const pad = (n) => String(n).padStart(2, "0");
    return `00:${pad(mm)}:${pad(ss)}:${pad(ff)}`;
  }

  function activeClip() {
    return state.clips.find((c) => state.playhead >= c.start && state.playhead < c.end) || state.clips[0];
  }

  function pushUndo() {
    state.undoStack.push(JSON.stringify(state.clips));
    if (state.undoStack.length > 20) state.undoStack.shift();
  }

  // --- Mode Dial Definitions (Primary + Press-and-Turn Shift Pair) ---
  function getModeDials() {
    if (state.mode === "edit") {
      return [
        { id: "jog", title: "TIMECODE", shiftId: "jogFast", shiftTitle: "JOG 10F", color: "#38BDF8" },
        { id: "trimHead", title: state.rippleTrim ? "R-TRIM IN" : "TRIM IN", shiftId: "trimTail", shiftTitle: "TRIM OUT", color: "#38BDF8" },
        { id: "trimTail", title: state.rippleTrim ? "R-TRIM OUT" : "TRIM OUT", shiftId: "trimHead", shiftTitle: "TRIM IN", color: "#38BDF8" },
        { id: "rollEdit", title: "ROLL CUT", shiftId: "jog", shiftTitle: "JOG 1F", color: "#F59E0B" },
      ];
    }
    if (state.mode === "color") {
      if (state.subBank % 2 === 0) {
        return [
          { id: "exposure", title: "EXPOSURE", shiftId: "contrast", shiftTitle: "CONTRAST", color: "#F59E0B" },
          { id: "contrast", title: "CONTRAST", shiftId: "exposure", shiftTitle: "EXPOSURE", color: "#F59E0B" },
          { id: "temperature", title: "TEMP", shiftId: "tint", shiftTitle: "TINT", color: "#38BDF8" },
          { id: "saturation", title: "SATURATION", shiftId: "vignetteAmount", shiftTitle: "VIGNETTE", color: "#F59E0B" },
        ];
      }
      return [
        { id: "highlights", title: "HIGHLIGHTS", shiftId: "shadows", shiftTitle: "SHADOWS", color: "#F59E0B" },
        { id: "shadows", title: "SHADOWS", shiftId: "highlights", shiftTitle: "HIGHLIGHTS", color: "#F59E0B" },
        { id: "tint", title: "TINT", shiftId: "temperature", shiftTitle: "TEMP", color: "#EC4899" },
        { id: "vignetteAmount", title: "VIGNETTE", shiftId: "sharpen", shiftTitle: "SHARPEN", color: "#A855F7" },
      ];
    }
    if (state.mode === "audio") {
      return [
        { id: "volumeDb", title: "VOLUME", shiftId: "clipGainDb", shiftTitle: "CLIP GAIN", color: "#22C55E" },
        { id: "pan", title: "PAN", shiftId: "volumeDb", shiftTitle: "VOLUME", color: "#22C55E" },
        { id: "clipGainDb", title: "CLIP GAIN", shiftId: "volumeDb", shiftTitle: "VOLUME", color: "#38BDF8" },
        { id: "jog", title: "TIMECODE", shiftId: "jogFast", shiftTitle: "JOG 10F", color: "#38BDF8" },
      ];
    }
    if (state.mode === "motion") {
      if (state.subBank % 2 === 0) {
        return [
          { id: "posX", title: "POS X", shiftId: "posY", shiftTitle: "POS Y", color: "#A855F7" },
          { id: "posY", title: "POS Y", shiftId: "posX", shiftTitle: "POS X", color: "#A855F7" },
          { id: "scale", title: "SCALE", shiftId: "opacity", shiftTitle: "OPACITY", color: "#A855F7" },
          { id: "rotation", title: "ROTATION", shiftId: "scale", shiftTitle: "SCALE", color: "#38BDF8" },
        ];
      }
      return [
        { id: "cropLeft", title: "CROP LEFT", shiftId: "cropRight", shiftTitle: "CROP RIGHT", color: "#A855F7" },
        { id: "cropRight", title: "CROP RIGHT", shiftId: "cropLeft", shiftTitle: "CROP LEFT", color: "#A855F7" },
        { id: "cropTop", title: "CROP TOP", shiftId: "cropBottom", shiftTitle: "CROP BOT", color: "#A855F7" },
        { id: "opacity", title: "OPACITY", shiftId: "scale", shiftTitle: "SCALE", color: "#38BDF8" },
      ];
    }
    return [
      { id: "fx0", title: "FX PARAM 1", shiftId: "fx1", shiftTitle: "FX PARAM 2", color: "#EC4899" },
      { id: "fx1", title: "FX PARAM 2", shiftId: "fx0", shiftTitle: "FX PARAM 1", color: "#EC4899" },
      { id: "fx2", title: "FX PARAM 3", shiftId: "fx3", shiftTitle: "FX PARAM 4", color: "#EC4899" },
      { id: "jog", title: "TIMECODE", shiftId: "jogFast", shiftTitle: "JOG 10F", color: "#38BDF8" },
    ];
  }

  function readDialMetric(paramId) {
    const c = state.color;
    const a = state.audio;
    const m = state.motion;
    const fx = state.fx[state.activeFxIndex];
    switch (paramId) {
      case "jog": return { text: formatTC(state.playhead), pct: (state.playhead / TOTAL_FRAMES) * 100 };
      case "jogFast": return { text: formatTC(state.playhead), pct: (state.playhead / TOTAL_FRAMES) * 100 };
      case "trimHead": {
        const cl = activeClip();
        return { text: cl ? `${cl.start}f` : "--", pct: cl ? (cl.start / TOTAL_FRAMES) * 100 : 0 };
      }
      case "trimTail": {
        const cl = activeClip();
        return { text: cl ? `${cl.end}f` : "--", pct: cl ? (cl.end / TOTAL_FRAMES) * 100 : 0 };
      }
      case "rollEdit": return { text: `${state.playhead}f`, pct: (state.playhead / TOTAL_FRAMES) * 100 };
      case "exposure": return { text: `${c.exposure >= 0 ? "+" : ""}${c.exposure.toFixed(2)}`, pct: ((c.exposure + 3) / 6) * 100 };
      case "contrast": return { text: `${c.contrast >= 0 ? "+" : ""}${Math.round(c.contrast)}`, pct: ((c.contrast + 100) / 200) * 100 };
      case "highlights": return { text: `${c.highlights >= 0 ? "+" : ""}${Math.round(c.highlights)}`, pct: ((c.highlights + 100) / 200) * 100 };
      case "shadows": return { text: `${c.shadows >= 0 ? "+" : ""}${Math.round(c.shadows)}`, pct: ((c.shadows + 100) / 200) * 100 };
      case "temperature": return { text: `${c.temperature >= 0 ? "+" : ""}${c.temperature.toFixed(1)}`, pct: ((c.temperature + 100) / 200) * 100 };
      case "tint": return { text: `${c.tint >= 0 ? "+" : ""}${c.tint.toFixed(1)}`, pct: ((c.tint + 100) / 200) * 100 };
      case "saturation": return { text: `${Math.round(c.saturation)}%`, pct: (c.saturation / 200) * 100 };
      case "vignetteAmount": return { text: `${c.vignetteAmount.toFixed(1)}`, pct: ((c.vignetteAmount + 5) / 10) * 100 };
      case "sharpen": return { text: `${Math.round(c.sharpen)}`, pct: (c.sharpen / 100) * 100 };
      case "volumeDb": return { text: `${a.volumeDb >= 0 ? "+" : ""}${a.volumeDb.toFixed(1)} dB`, pct: ((a.volumeDb + 48) / 60) * 100 };
      case "pan": return { text: a.pan === 0 ? "C" : a.pan < 0 ? `L${Math.abs(a.pan)}` : `R${a.pan}`, pct: ((a.pan + 100) / 200) * 100 };
      case "clipGainDb": return { text: `${a.clipGainDb >= 0 ? "+" : ""}${a.clipGainDb.toFixed(1)} dB`, pct: ((a.clipGainDb + 36) / 60) * 100 };
      case "posX": return { text: `${Math.round(m.posX)} px`, pct: (m.posX / 1920) * 100 };
      case "posY": return { text: `${Math.round(m.posY)} px`, pct: (m.posY / 1080) * 100 };
      case "scale": return { text: `${m.scale.toFixed(0)}%`, pct: clamp((m.scale / 250) * 100, 0, 100) };
      case "rotation": return { text: `${m.rotation.toFixed(0)} deg`, pct: (((m.rotation % 360) + 360) % 360) / 3.6 };
      case "opacity": return { text: `${Math.round(m.opacity)}%`, pct: m.opacity };
      case "cropLeft": return { text: `${Math.round(m.cropLeft)}%`, pct: m.cropLeft * 2 };
      case "cropRight": return { text: `${Math.round(m.cropRight)}%`, pct: m.cropRight * 2 };
      case "cropTop": return { text: `${Math.round(m.cropTop)}%`, pct: m.cropTop * 2 };
      case "cropBottom": return { text: `${Math.round(m.cropBottom)}%`, pct: m.cropBottom * 2 };
      case "fx0": return { text: `${fx.p0}`, pct: fx.p0 };
      case "fx1": return { text: `${fx.p1}`, pct: fx.p1 };
      case "fx2": return { text: `${fx.p2}`, pct: fx.p2 };
      default: return { text: `${fx.p3}`, pct: fx.p3 };
    }
  }

  function applyDialDelta(paramId, ticks) {
    const mult = state.fine ? 0.25 : 1;
    const c = state.color;
    const a = state.audio;
    const m = state.motion;
    const fx = state.fx[state.activeFxIndex];

    switch (paramId) {
      case "jog":
        state.playhead = clamp(state.playhead + ticks * (state.fine ? 1 : 3), 0, TOTAL_FRAMES - 1);
        logUxp({ type: "jogFrames", frames: ticks * (state.fine ? 1 : 3) });
        break;
      case "jogFast":
        state.playhead = clamp(state.playhead + ticks * 10, 0, TOTAL_FRAMES - 1);
        logUxp({ type: "jogFrames", frames: ticks * 10 });
        break;
      case "trimHead": {
        const cl = activeClip();
        if (cl) {
          const d = ticks * 3;
          cl.start = clamp(cl.start + d, 0, cl.end - 12);
          logUxp({ type: "trimClipEdge", edge: "head", frames: d, ripple: state.rippleTrim });
        }
        break;
      }
      case "trimTail": {
        const cl = activeClip();
        if (cl) {
          const d = ticks * 3;
          cl.end = clamp(cl.end + d, cl.start + 12, TOTAL_FRAMES);
          logUxp({ type: "trimClipEdge", edge: "tail", frames: d, ripple: state.rippleTrim });
        }
        break;
      }
      case "rollEdit": {
        const d = ticks * 3;
        for (let i = 0; i < state.clips.length - 1; i++) {
          const left = state.clips[i];
          const right = state.clips[i + 1];
          if (Math.abs(left.end - state.playhead) < 35) {
            const nextCut = clamp(left.end + d, left.start + 12, right.end - 12);
            left.end = nextCut;
            right.start = nextCut;
            state.playhead = nextCut;
            logUxp({ type: "rollingEdit", frames: d });
            break;
          }
        }
        break;
      }
      case "exposure":
        c.exposure = clamp(Number((c.exposure + ticks * 0.15 * mult).toFixed(2)), -3, 3);
        logUxp({ type: "adjustColor", param: "exposure", delta: Number((ticks * 0.15 * mult).toFixed(2)) });
        break;
      case "contrast":
        c.contrast = clamp(c.contrast + ticks * 6 * mult, -100, 100);
        logUxp({ type: "adjustColor", param: "contrast", delta: ticks * 6 * mult });
        break;
      case "highlights":
        c.highlights = clamp(c.highlights + ticks * 6 * mult, -100, 100);
        logUxp({ type: "adjustColor", param: "highlights", delta: ticks * 6 * mult });
        break;
      case "shadows":
        c.shadows = clamp(c.shadows + ticks * 6 * mult, -100, 100);
        logUxp({ type: "adjustColor", param: "shadows", delta: ticks * 6 * mult });
        break;
      case "temperature":
        c.temperature = clamp(c.temperature + ticks * 5 * mult, -100, 100);
        logUxp({ type: "adjustColor", param: "temperature", delta: ticks * 5 * mult });
        break;
      case "tint":
        c.tint = clamp(c.tint + ticks * 5 * mult, -100, 100);
        logUxp({ type: "adjustColor", param: "tint", delta: ticks * 5 * mult });
        break;
      case "saturation":
        c.saturation = clamp(c.saturation + ticks * 6 * mult, 0, 200);
        logUxp({ type: "adjustColor", param: "saturation", delta: ticks * 6 * mult });
        break;
      case "vignetteAmount":
        c.vignetteAmount = clamp(Number((c.vignetteAmount + ticks * 0.4 * mult).toFixed(1)), -5, 5);
        logUxp({ type: "adjustColor", param: "vignetteAmount", delta: ticks * 0.4 * mult });
        break;
      case "sharpen":
        c.sharpen = clamp(c.sharpen + ticks * 5 * mult, 0, 100);
        logUxp({ type: "adjustColor", param: "sharpen", delta: ticks * 5 * mult });
        break;
      case "volumeDb":
        a.volumeDb = clamp(Number((a.volumeDb + ticks * 1.5 * mult).toFixed(1)), -48, 12);
        logUxp({ type: "adjustAudio", param: "volumeDb", delta: ticks * 1.5 * mult });
        break;
      case "pan":
        a.pan = clamp(Math.round(a.pan + ticks * 10 * mult), -100, 100);
        logUxp({ type: "adjustAudio", param: "pan", delta: ticks * 10 * mult });
        break;
      case "clipGainDb":
        a.clipGainDb = clamp(Number((a.clipGainDb + ticks * 1.5 * mult).toFixed(1)), -36, 24);
        logUxp({ type: "adjustAudio", param: "clipGainDb", delta: ticks * 1.5 * mult });
        break;
      case "posX":
        m.posX = clamp(m.posX + ticks * 24 * mult, 0, 1920);
        logUxp({ type: "adjustMotion", param: "posX", delta: ticks * 24 * mult });
        break;
      case "posY":
        m.posY = clamp(m.posY + ticks * 24 * mult, 0, 1080);
        logUxp({ type: "adjustMotion", param: "posY", delta: ticks * 24 * mult });
        break;
      case "scale":
        m.scale = clamp(m.scale + ticks * 5 * mult, 20, 250);
        logUxp({ type: "adjustMotion", param: "scale", delta: ticks * 5 * mult });
        break;
      case "rotation":
        m.rotation = clamp(m.rotation + ticks * 4 * mult, -180, 180);
        logUxp({ type: "adjustMotion", param: "rotation", delta: ticks * 4 * mult });
        break;
      case "opacity":
        m.opacity = clamp(m.opacity + ticks * 5 * mult, 0, 100);
        logUxp({ type: "adjustMotion", param: "opacity", delta: ticks * 5 * mult });
        break;
      case "cropLeft":
        m.cropLeft = clamp(m.cropLeft + ticks * 3 * mult, 0, 45);
        logUxp({ type: "adjustMotion", param: "cropLeft", delta: ticks * 3 * mult });
        break;
      case "cropRight":
        m.cropRight = clamp(m.cropRight + ticks * 3 * mult, 0, 45);
        logUxp({ type: "adjustMotion", param: "cropRight", delta: ticks * 3 * mult });
        break;
      case "cropTop":
        m.cropTop = clamp(m.cropTop + ticks * 3 * mult, 0, 45);
        logUxp({ type: "adjustMotion", param: "cropTop", delta: ticks * 3 * mult });
        break;
      case "cropBottom":
        m.cropBottom = clamp(m.cropBottom + ticks * 3 * mult, 0, 45);
        logUxp({ type: "adjustMotion", param: "cropBottom", delta: ticks * 3 * mult });
        break;
      case "fx0": fx.p0 = clamp(fx.p0 + ticks * 5, 0, 100); logUxp({ type: "adjustEffectParam", paramIndex: 0, delta: ticks * 5 }); break;
      case "fx1": fx.p1 = clamp(fx.p1 + ticks * 5, 0, 100); logUxp({ type: "adjustEffectParam", paramIndex: 1, delta: ticks * 5 }); break;
      case "fx2": fx.p2 = clamp(fx.p2 + ticks * 5, 0, 100); logUxp({ type: "adjustEffectParam", paramIndex: 2, delta: ticks * 5 }); break;
    }
    renderAll();
  }

  function resetDialParam(paramId) {
    switch (paramId) {
      case "jog": state.playing = !state.playing; break;
      case "exposure": state.color.exposure = 0; break;
      case "contrast": state.color.contrast = 0; break;
      case "highlights": state.color.highlights = 0; break;
      case "shadows": state.color.shadows = 0; break;
      case "temperature": state.color.temperature = 0; break;
      case "tint": state.color.tint = 0; break;
      case "saturation": state.color.saturation = 100; break;
      case "vignetteAmount": state.color.vignetteAmount = 0; break;
      case "sharpen": state.color.sharpen = 0; break;
      case "volumeDb": state.audio.volumeDb = 0; break;
      case "pan": state.audio.pan = 0; break;
      case "clipGainDb": state.audio.clipGainDb = 0; break;
      case "posX": state.motion.posX = 960; break;
      case "posY": state.motion.posY = 540; break;
      case "scale": state.motion.scale = 100; break;
      case "rotation": state.motion.rotation = 0; break;
      case "opacity": state.motion.opacity = 100; break;
      case "cropLeft": state.motion.cropLeft = 0; break;
      case "cropRight": state.motion.cropRight = 0; break;
      case "cropTop": state.motion.cropTop = 0; break;
      case "cropBottom": state.motion.cropBottom = 0; break;
      default: state.fine = !state.fine; break;
    }
    logUxp({ type: "resetParam", param: paramId });
    renderAll();
  }

  // --- Mode Key Definitions (8 LCD Keys) ---
  function getModeKeys() {
    const modeObj = MODES.find((m) => m.id === state.mode) || MODES[0];
    const hub = {
      title: modeObj.label,
      val: "MODE",
      sub: "NEXT",
      color: modeObj.color,
      active: true,
      run: () => {
        const idx = MODES.findIndex((m) => m.id === state.mode);
        state.mode = MODES[(idx + 1) % MODES.length].id;
        state.subBank = 0;
        logUxp({ type: "setActiveMode", mode: state.mode });
      },
    };

    if (state.mode === "edit") {
      return [
        hub,
        {
          title: "CUT", val: "SPLIT", sub: "PLAYHEAD", color: "#38BDF8",
          run: () => {
            const cl = activeClip();
            if (cl && state.playhead > cl.start + 6 && state.playhead < cl.end - 6) {
              pushUndo();
              const idx = state.clips.indexOf(cl);
              const right = { id: Date.now(), name: `${cl.name}_B`, start: state.playhead, end: cl.end };
              cl.end = state.playhead;
              state.clips.splice(idx + 1, 0, right);
              logUxp({ type: "smartSplit", playhead: formatTC(state.playhead) });
            }
          },
        },
        {
          title: "RIPPLE", val: "DEL", sub: "CLOSE GAP", color: "#EF4444",
          run: () => {
            const cl = activeClip();
            if (cl && state.clips.length > 1) {
              pushUndo();
              const dur = cl.end - cl.start;
              const idx = state.clips.indexOf(cl);
              state.clips.splice(idx, 1);
              for (let i = idx; i < state.clips.length; i++) {
                state.clips[i].start -= dur;
                state.clips[i].end -= dur;
              }
              logUxp({ type: "rippleDelete" });
            }
          },
        },
        {
          title: state.playing ? "PAUSE" : "PLAY", val: state.playing ? "LIVE" : "STOP", sub: "TRANSPORT", color: "#22C55E", active: state.playing,
          run: () => { state.playing = !state.playing; logUxp({ type: "playToggle", playing: state.playing }); },
        },
        {
          title: "MARKER", val: `+M${state.markers.length + 1}`, sub: "8 COLORS", color: MARKER_COLORS[state.markerColorIdx],
          run: () => {
            state.markers.push({ frame: state.playhead, color: MARKER_COLORS[state.markerColorIdx] });
            state.markerColorIdx = (state.markerColorIdx + 1) % MARKER_COLORS.length;
            logUxp({ type: "addMarker", timecode: formatTC(state.playhead), colorIndex: state.markerColorIdx });
          },
        },
        {
          title: "TRIM MODE", val: state.rippleTrim ? "RIPPLE" : "NORMAL", sub: "DIALS 2-3", color: "#F59E0B", active: state.rippleTrim,
          run: () => { state.rippleTrim = !state.rippleTrim; },
        },
        {
          title: "SAFE", val: state.safeMargins ? "ON" : "OFF", sub: "GUIDES", color: "#38BDF8", active: state.safeMargins,
          run: () => { state.safeMargins = !state.safeMargins; },
        },
        {
          title: "UNDO", val: `${state.undoStack.length}`, sub: "HISTORY", color: "#94A3B8",
          run: () => {
            const prev = state.undoStack.pop();
            if (prev) state.clips = JSON.parse(prev);
            logUxp({ type: "undo" });
          },
        },
      ];
    }

    if (state.mode === "color") {
      return [
        hub,
        {
          title: "SUB-BANK", val: state.subBank % 2 === 0 ? "BASIC" : "DETAIL", sub: "PAGE", color: "#A855F7",
          run: () => { state.subBank = (state.subBank + 1) % 2; },
        },
        {
          title: "BYPASS", val: state.colorBypass ? "OFF" : "ON", sub: "COLOR 2027", color: state.colorBypass ? "#EF4444" : "#22C55E", active: !state.colorBypass,
          run: () => { state.colorBypass = !state.colorBypass; logUxp({ type: "toggleColorBypass", bypassed: state.colorBypass }); },
        },
        {
          title: "RESET", val: "ZERO", sub: "ALL COLOR", color: "#EF4444",
          run: () => {
            state.color = { exposure: 0, contrast: 0, highlights: 0, shadows: 0, temperature: 0, tint: 0, saturation: 100, vibrance: 0, vignetteAmount: 0, sharpen: 0 };
            logUxp({ type: "resetColor" });
          },
        },
        {
          title: "COPY LOOK", val: state.copiedLook ? "SAVED" : "COPY", sub: "GRADE", color: "#F59E0B",
          run: () => { state.copiedLook = { ...state.color }; logUxp({ type: "copyColorLook" }); },
        },
        {
          title: "PASTE", val: "LOOK", sub: "CLIP", color: "#F59E0B",
          run: () => { if (state.copiedLook) { state.color = { ...state.copiedLook }; logUxp({ type: "pasteColorLook" }); } },
        },
        {
          title: "FINE", val: state.fine ? "0.25x" : "1.0x", sub: "STEP", color: "#38BDF8", active: state.fine,
          run: () => { state.fine = !state.fine; },
        },
        {
          title: "CINE PRESET", val: "TEAL", sub: "QUICK", color: "#F59E0B",
          run: () => {
            state.color.exposure = 0.25;
            state.color.contrast = 26;
            state.color.temperature = -14;
            state.color.saturation = 118;
            state.color.vignetteAmount = -1.8;
            state.colorBypass = false;
            logUxp({ type: "applyPreset", preset: "CineTeal" });
          },
        },
      ];
    }

    if (state.mode === "audio") {
      return [
        hub,
        {
          title: "MUTE", val: state.audio.muted ? "MUTED" : "LIVE", sub: `A${state.audio.track}`, color: "#EF4444", active: state.audio.muted,
          run: () => { state.audio.muted = !state.audio.muted; logUxp({ type: "toggleAudioMute" }); },
        },
        {
          title: "SOLO", val: state.audio.solo ? "SOLO" : "OFF", sub: "SMART", color: "#F59E0B", active: state.audio.solo,
          run: () => { state.audio.solo = !state.audio.solo; logUxp({ type: "toggleAudioSolo" }); },
        },
        {
          title: "TRACK", val: `A${state.audio.track}`, sub: "NEXT", color: "#22C55E",
          run: () => { state.audio.track = (state.audio.track % 4) + 1; logUxp({ type: "selectAudioTrack", index: state.audio.track - 1 }); },
        },
        {
          title: "VOL 0dB", val: "UNITY", sub: "RESET", color: "#22C55E",
          run: () => { state.audio.volumeDb = 0; state.audio.pan = 0; },
        },
        {
          title: "PLAY", val: state.playing ? "LIVE" : "STOP", sub: "MONITOR", color: "#38BDF8", active: state.playing,
          run: () => { state.playing = !state.playing; },
        },
        {
          title: "VOL KF", val: "+KF", sub: "PLAYHEAD", color: "#A855F7",
          run: () => { logUxp({ type: "toggleAudioKeyframe", param: "volumeDb" }); },
        },
        {
          title: "FINE", val: state.fine ? "0.25x" : "1.0x", sub: "STEP", color: "#38BDF8", active: state.fine,
          run: () => { state.fine = !state.fine; },
        },
      ];
    }

    if (state.mode === "motion") {
      return [
        hub,
        {
          title: "SUB-BANK", val: state.subBank % 2 === 0 ? "XFORM" : "CROP", sub: "PAGE", color: "#A855F7",
          run: () => { state.subBank = (state.subBank + 1) % 2; },
        },
        {
          title: "FILL", val: "115%", sub: "FRAME", color: "#38BDF8",
          run: () => { state.motion.scale = 115; logUxp({ type: "fitOrFillFrame", mode: "fill" }); },
        },
        {
          title: "FIT", val: "100%", sub: "FRAME", color: "#38BDF8",
          run: () => { state.motion.scale = 100; state.motion.posX = 960; state.motion.posY = 540; logUxp({ type: "fitOrFillFrame", mode: "fit" }); },
        },
        {
          title: "KF SCALE", val: "+KF", sub: "KEYFRAME", color: "#F59E0B",
          run: () => { logUxp({ type: "toggleMotionKeyframe", param: "scale" }); },
        },
        {
          title: "SAFE", val: state.safeMargins ? "ON" : "OFF", sub: "GUIDES", color: "#38BDF8", active: state.safeMargins,
          run: () => { state.safeMargins = !state.safeMargins; },
        },
        {
          title: "RESET", val: "ZERO", sub: "MOTION", color: "#EF4444",
          run: () => {
            state.motion = { posX: 960, posY: 540, scale: 100, rotation: 0, opacity: 100, cropLeft: 0, cropRight: 0, cropTop: 0, cropBottom: 0 };
            logUxp({ type: "resetMotion", scope: "all" });
          },
        },
        {
          title: "FINE", val: state.fine ? "0.25x" : "1.0x", sub: "STEP", color: "#38BDF8", active: state.fine,
          run: () => { state.fine = !state.fine; },
        },
      ];
    }

    const activeFx = state.fx[state.activeFxIndex];
    return [
      hub,
      {
        title: "NEXT FX", val: `${state.activeFxIndex + 1}/${state.fx.length}`, sub: activeFx.name.slice(0, 8), color: "#EC4899",
        run: () => { state.activeFxIndex = (state.activeFxIndex + 1) % state.fx.length; logUxp({ type: "selectEffect", index: state.activeFxIndex }); },
      },
      {
        title: "FX BYPASS", val: state.fxBypass ? "OFF" : "ON", sub: "ACTIVE", color: state.fxBypass ? "#EF4444" : "#22C55E", active: !state.fxBypass,
        run: () => { state.fxBypass = !state.fxBypass; logUxp({ type: "toggleEffectBypass" }); },
      },
      {
        title: "ALL FX", val: state.allFxBypass ? "MUTED" : "ON", sub: "GLOBAL", color: "#F59E0B", active: !state.allFxBypass,
        run: () => { state.allFxBypass = !state.allFxBypass; logUxp({ type: "toggleAllEffectsBypass" }); },
      },
      {
        title: "RESET FX", val: "ZERO", sub: "ACTIVE", color: "#EF4444",
        run: () => { activeFx.p0 = 0; activeFx.p1 = 50; activeFx.p2 = 0; logUxp({ type: "resetEffect" }); },
      },
      {
        title: "ADD BLUR", val: "+FX", sub: "FAVORITE", color: "#EC4899",
        run: () => { state.activeFxIndex = 1; state.fx[1].p0 = 35; logUxp({ type: "addFavoriteEffect", effectName: "Gaussian Blur" }); },
      },
      {
        title: "COPY ATTR", val: "ATTR", sub: "CLIP", color: "#38BDF8",
        run: () => { logUxp({ type: "copyAttributes" }); },
      },
      {
        title: "PASTE ATTR", val: "ALL", sub: "MULTI", color: "#38BDF8",
        run: () => { logUxp({ type: "pasteAttributes" }); },
      },
    ];
  }

  // --- Draw Simulated Premiere Monitor Frame ---
  function drawMonitor() {
    const w = canvas.width;
    const h = canvas.height;
    ctx.save();
    ctx.fillStyle = "#05070a";
    ctx.fillRect(0, 0, w, h);

    const m = state.motion;
    const c = state.color;
    const bypass = state.colorBypass || state.allFxBypass;
    const blurAmt = (!state.fxBypass && !state.allFxBypass && state.fx[1].p0 > 0) ? (state.fx[1].p0 / 12) : 0;

    // Motion Transform + Opacity
    ctx.globalAlpha = clamp(m.opacity / 100, 0, 1);
    const tx = ((m.posX - 960) / 1920) * w;
    const ty = ((m.posY - 540) / 1080) * h;
    ctx.translate(w / 2 + tx, h / 2 + ty);
    ctx.rotate((m.rotation * Math.PI) / 180);
    const sc = m.scale / 100;
    ctx.scale(sc, sc);
    ctx.translate(-w / 2, -h / 2);

    // Crop Clipping Region
    const cl = (m.cropLeft / 100) * w;
    const cr = (m.cropRight / 100) * w;
    const ct = (m.cropTop / 100) * h;
    const cb = (m.cropBottom / 100) * h;
    ctx.beginPath();
    ctx.rect(cl, ct, Math.max(1, w - cl - cr), Math.max(1, h - ct - cb));
    ctx.clip();

    // Color Grading CSS Filter on Canvas
    if (!bypass) {
      const bright = clamp(1 + c.exposure * 0.28 + c.highlights * 0.002 + c.shadows * 0.002, 0.2, 2.5);
      const contr = clamp(1 + c.contrast * 0.008, 0.2, 2.4);
      const sat = clamp(c.saturation / 100, 0, 2.5);
      const hue = clamp(c.tint * 0.45, -60, 60);
      const sepia = c.temperature > 0 ? clamp(c.temperature / 140, 0, 0.65) : 0;
      ctx.filter = `brightness(${bright}) contrast(${contr}) saturate(${sat}) sepia(${sepia}) hue-rotate(${hue}deg) blur(${blurAmt.toFixed(1)}px)`;
    } else {
      ctx.filter = blurAmt > 0 ? `blur(${blurAmt.toFixed(1)}px)` : "none";
    }

    // Scene changes slightly per clip so scrubbing feels real!
    const clip = activeClip();
    const sceneIdx = clip ? state.clips.indexOf(clip) % 3 : 0;
    const palettes = [
      ["#0e1b2e", "#1d3557", "#d97706"],
      ["#121826", "#2b3a55", "#38bdf8"],
      ["#1c1421", "#3f2b47", "#f59e0b"],
    ];
    const pal = palettes[sceneIdx];

    // Sky gradient
    const sky = ctx.createLinearGradient(0, 0, 0, h * 0.72);
    sky.addColorStop(0, pal[0]);
    sky.addColorStop(0.62, pal[1]);
    sky.addColorStop(1, pal[2]);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    // Sun / Key light disk
    const sunX = 160 + (state.playhead / TOTAL_FRAMES) * 320;
    const sunY = 126 + Math.sin(state.playhead * 0.04) * 10;
    const glow = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 110);
    glow.addColorStop(0, "rgba(255,244,214,0.95)");
    glow.addColorStop(0.35, "rgba(245,158,11,0.45)");
    glow.addColorStop(1, "rgba(245,158,11,0)");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);

    // Mountain / skyline silhouette
    ctx.fillStyle = "#0f1522";
    ctx.beginPath();
    ctx.moveTo(0, h * 0.68);
    ctx.lineTo(120, h * 0.46);
    ctx.lineTo(230, h * 0.62);
    ctx.lineTo(360, h * 0.4);
    ctx.lineTo(490, h * 0.58);
    ctx.lineTo(w, h * 0.44);
    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.fill();

    // Foreground water reflection
    const water = ctx.createLinearGradient(0, h * 0.68, 0, h);
    water.addColorStop(0, "#101827");
    water.addColorStop(1, "#070a10");
    ctx.fillStyle = water;
    ctx.fillRect(0, h * 0.68, w, h * 0.32);

    // Studio Color Checker Swatches (bottom-left reference bar)
    const swatches = ["#c94c4c", "#e89f3c", "#4aa366", "#38bdf8", "#a855f7", "#e5e7eb"];
    swatches.forEach((col, i) => {
      ctx.fillStyle = col;
      ctx.fillRect(16 + i * 22, h - 54, 18, 12);
    });

    // Cool temperature tint overlay when temp < 0
    ctx.filter = "none";
    if (!bypass && c.temperature < 0) {
      ctx.fillStyle = `rgba(56, 189, 248, ${Math.min(0.32, Math.abs(c.temperature) / 280)})`;
      ctx.fillRect(0, 0, w, h);
    }

    // Vignette overlay
    if (!bypass && c.vignetteAmount !== 0) {
      const vg = ctx.createRadialGradient(w / 2, h / 2, w * 0.2, w / 2, h / 2, w * 0.62);
      const dark = c.vignetteAmount < 0;
      const alpha = Math.min(0.85, Math.abs(c.vignetteAmount) / 5.5);
      vg.addColorStop(0, "rgba(0,0,0,0)");
      vg.addColorStop(1, dark ? `rgba(0,0,0,${alpha})` : `rgba(255,255,255,${alpha * 0.65})`);
      ctx.fillStyle = vg;
      ctx.fillRect(0, 0, w, h);
    }

    ctx.restore();

    document.getElementById("safeGuides").classList.toggle("hidden", !state.safeMargins);
    document.getElementById("pproTimecode").textContent = formatTC(state.playhead);
    document.getElementById("hudClip").textContent = clip ? `V1 · ${clip.name}.MXF` : "No clip";
    document.getElementById("hudGrade").textContent = bypass
      ? "COLOR BYPASSED"
      : `EXP ${c.exposure >= 0 ? "+" : ""}${c.exposure.toFixed(2)} | CON ${Math.round(c.contrast)} | SAT ${Math.round(c.saturation)}%`;

    // Audio meters
    const levelBase = state.audio.muted ? 0 : clamp(((state.audio.volumeDb + state.audio.clipGainDb + 48) / 60) * 100, 2, 100);
    const jitter = state.playing ? (Math.sin(Date.now() * 0.025) * 12 + 8) : 0;
    const panL = state.audio.pan > 0 ? 1 - state.audio.pan / 140 : 1;
    const panR = state.audio.pan < 0 ? 1 + state.audio.pan / 140 : 1;
    document.getElementById("vuFillL").style.height = `${clamp((levelBase + jitter) * panL, 0, 100)}%`;
    document.getElementById("vuFillR").style.height = `${clamp((levelBase + jitter * 0.8) * panR, 0, 100)}%`;
    document.getElementById("vuTrackLabel").textContent = `A${state.audio.track}`;
    document.getElementById("vuDbLabel").textContent = `${state.audio.volumeDb >= 0 ? "+" : ""}${state.audio.volumeDb.toFixed(1)} dB`;
    document.getElementById("flagMute").className = `vu-flag${state.audio.muted ? " on-mute" : ""}`;
    document.getElementById("flagSolo").className = `vu-flag${state.audio.solo ? " on-solo" : ""}`;
  }

  function renderTimeline() {
    const laneV1 = document.getElementById("laneV1");
    const laneA1 = document.getElementById("laneA1");
    const cur = activeClip();
    laneV1.innerHTML = "";
    laneA1.innerHTML = "";

    for (const cl of state.clips) {
      const left = (cl.start / TOTAL_FRAMES) * 100;
      const width = Math.max(2, ((cl.end - cl.start) / TOTAL_FRAMES) * 100);
      const isSel = cur && cur.id === cl.id;

      const vEl = document.createElement("div");
      vEl.className = `tl-clip video${isSel ? " selected" : ""}`;
      vEl.style.left = `${left}%`;
      vEl.style.width = `${width}%`;
      vEl.textContent = cl.name;
      laneV1.appendChild(vEl);

      const aEl = document.createElement("div");
      aEl.className = `tl-clip audio${isSel ? " selected" : ""}`;
      aEl.style.left = `${left}%`;
      aEl.style.width = `${width}%`;
      aEl.textContent = `${cl.name}_AUD`;
      laneA1.appendChild(aEl);
    }

    const mHost = document.getElementById("tlMarkers");
    mHost.innerHTML = "";
    for (const mk of state.markers) {
      const el = document.createElement("div");
      el.className = "tl-marker";
      el.style.left = `${(mk.frame / TOTAL_FRAMES) * 100}%`;
      el.style.background = mk.color;
      mHost.appendChild(el);
    }

    const ph = document.getElementById("tlPlayhead");
    const trackArea = laneV1.getBoundingClientRect();
    const tracksWrap = document.getElementById("tlTracks").getBoundingClientRect();
    if (trackArea.width > 0) {
      const offsetLeft = trackArea.left - tracksWrap.left;
      ph.style.left = `${offsetLeft + (state.playhead / TOTAL_FRAMES) * trackArea.width}px`;
    }
  }

  function renderStreamDeck() {
    const modeObj = MODES.find((m) => m.id === state.mode) || MODES[0];
    const pill = document.getElementById("sdModePill");
    pill.textContent = modeObj.label;
    pill.style.color = modeObj.color;
    pill.style.borderColor = modeObj.color;

    // Mode quick selector bar
    const quick = document.getElementById("modeQuickBar");
    quick.innerHTML = "";
    for (const m of MODES) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `mode-pill-btn${m.id === state.mode ? " active" : ""}`;
      btn.style.setProperty("--m-col", m.color);
      btn.textContent = m.label.split(" ")[1];
      btn.addEventListener("click", () => {
        state.mode = m.id;
        state.subBank = 0;
        logUxp({ type: "setActiveMode", mode: m.id });
        renderAll();
      });
      quick.appendChild(btn);
    }

    // 8 LCD Keys
    const keysHost = document.getElementById("sdKeys");
    keysHost.innerHTML = "";
    for (const k of getModeKeys()) {
      const el = document.createElement("button");
      el.type = "button";
      el.className = `sd-key${k.active ? " active-state" : ""}`;
      el.style.setProperty("--k-col", k.color);
      el.innerHTML = `<span class="sd-key-title">${k.title}</span><span class="sd-key-val">${k.val}</span><span class="sd-key-sub">${k.sub}</span>`;
      el.addEventListener("click", () => {
        k.run();
        renderAll();
      });
      keysHost.appendChild(el);
    }

    // 4 Touch Strip Zones
    const dials = getModeDials();
    const stripHost = document.getElementById("sdStrip");
    stripHost.innerHTML = "";
    dials.forEach((d, idx) => {
      const shifted = state.shiftHeld;
      const activeParam = shifted ? d.shiftId : d.id;
      const activeTitle = shifted ? d.shiftTitle : d.title;
      const metric = readDialMetric(activeParam);
      const zone = document.createElement("div");
      zone.className = `sd-lcd${shifted ? " shifted" : ""}`;
      zone.innerHTML = `
        <div class="sd-lcd-top">
          <span>${activeTitle}</span>
          <span class="sd-lcd-badge">${shifted ? "SHIFT" : state.fine ? "FINE" : "1x"}</span>
        </div>
        <div class="sd-lcd-val">${metric.text}</div>
        <div class="sd-lcd-bar"><span style="width:${clamp(metric.pct, 0, 100)}%;background:${shifted ? "#F59E0B" : d.color}"></span></div>
        <div class="sd-lcd-sub">${shifted ? `PRIM: ${d.title}` : `HOLD -> ${d.shiftTitle}`}</div>`;
      zone.addEventListener("click", () => {
        state.fine = !state.fine;
        renderAll();
      });
      stripHost.appendChild(zone);
    });

    // 4 Rotary Dials
    const dialsHost = document.getElementById("sdDials");
    if (dialsHost.childElementCount === 0) {
      for (let i = 0; i < 4; i++) {
        const wrap = document.createElement("div");
        wrap.className = "sd-dial-wrap";
        const dial = document.createElement("div");
        dial.className = "sd-dial";
        dial.dataset.slot = String(i);
        dial.innerHTML = `<div class="sd-dial-notch"></div>`;
        const lbl = document.createElement("div");
        lbl.className = "sd-dial-label";
        lbl.textContent = `DIAL ${i + 1}`;
        wrap.appendChild(dial);
        wrap.appendChild(lbl);
        dialsHost.appendChild(wrap);

        // Wheel turn
        dial.addEventListener("wheel", (e) => {
          e.preventDefault();
          const ticks = e.deltaY < 0 ? 1 : -1;
          const curDial = getModeDials()[i];
          const pId = (state.shiftHeld || e.shiftKey) ? curDial.shiftId : curDial.id;
          state.dialAngles[i] += ticks * 22;
          dial.style.transform = `rotate(${state.dialAngles[i]}deg)`;
          applyDialDelta(pId, ticks);
        }, { passive: false });

        // Drag or Click Reset
        let dragging = false;
        let moved = false;
        let startX = 0;
        let acc = 0;
        dial.addEventListener("mousedown", (e) => {
          dragging = true;
          moved = false;
          startX = e.clientX;
          acc = 0;
          const onMove = (ev) => {
            if (!dragging) return;
            const dx = ev.clientX - startX;
            startX = ev.clientX;
            acc += dx;
            if (Math.abs(acc) >= 12) {
              moved = true;
              const ticks = acc > 0 ? 1 : -1;
              acc = 0;
              const curDial = getModeDials()[i];
              const pId = (state.shiftHeld || ev.shiftKey) ? curDial.shiftId : curDial.id;
              state.dialAngles[i] += ticks * 22;
              dial.style.transform = `rotate(${state.dialAngles[i]}deg)`;
              applyDialDelta(pId, ticks);
            }
          };
          const onUp = () => {
            window.removeEventListener("mousemove", onMove);
            window.removeEventListener("mouseup", onUp);
            if (!moved) {
              const curDial = getModeDials()[i];
              resetDialParam(curDial.id);
            }
            dragging = false;
          };
          window.addEventListener("mousemove", onMove);
          window.addEventListener("mouseup", onUp);
        });
      }
    }

    const shiftBtn = document.getElementById("btnShiftHold");
    shiftBtn.textContent = `Hold Shift: ${state.shiftHeld ? "ON (Press-and-Turn)" : "OFF"}`;
    shiftBtn.classList.toggle("btn-primary", state.shiftHeld);
  }

  function renderAll() {
    drawMonitor();
    renderTimeline();
    renderStreamDeck();
  }

  // Click timeline to scrub playhead
  document.getElementById("tlTracks").addEventListener("click", (e) => {
    const rect = document.getElementById("laneV1").getBoundingClientRect();
    if (e.clientX >= rect.left && e.clientX <= rect.right) {
      const ratio = clamp((e.clientX - rect.left) / rect.width, 0, 1);
      state.playhead = Math.round(ratio * (TOTAL_FRAMES - 1));
      renderAll();
    }
  });

  // Shift key for Press-and-Turn
  window.addEventListener("keydown", (e) => {
    if (e.key === "Shift" && !state.shiftHeld) {
      state.shiftHeld = true;
      renderStreamDeck();
    }
  });
  window.addEventListener("keyup", (e) => {
    if (e.key === "Shift" && state.shiftHeld) {
      state.shiftHeld = false;
      renderStreamDeck();
    }
  });

  document.getElementById("btnShiftHold").addEventListener("click", () => {
    state.shiftHeld = !state.shiftHeld;
    renderStreamDeck();
  });

  document.getElementById("btnResetDemo").addEventListener("click", () => {
    state = initialState();
    logUxp({ type: "resetDemo", ok: true });
    renderAll();
  });

  window.addEventListener("resize", renderTimeline);

  // Playback animation loop
  setInterval(() => {
    if (state.playing) {
      state.playhead = (state.playhead + 1) % TOTAL_FRAMES;
      renderAll();
    }
  }, 1000 / 24);

  renderAll();
})();
