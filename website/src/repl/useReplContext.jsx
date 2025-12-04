/*
Repl.jsx - <short description TODO>
Copyright (C) 2022 Strudel contributors - see <https://codeberg.org/uzu/strudel/src/branch/main/repl/src/App.js>
This program is free software: you can redistribute it and/or modify it under the terms of the GNU Affero General Public License as published by the Free Software Foundation, either version 3 of the License, or (at your option) any later version. This program is distributed in the hope that it will be useful, but WITHOUT ANY WARRANTY; without even the implied warranty of MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the GNU Affero General Public License for more details. You should have received a copy of the GNU Affero General Public License along with this program.  If not, see <https://www.gnu.org/licenses/>.
*/

import { code2hash, getPerformanceTimeSeconds, logger, silence } from '@strudel/core';
import { getDrawContext } from '@strudel/draw';
import { evaluate, transpiler } from '@strudel/transpiler';
import {
  getAudioContextCurrentTime,
  webaudioOutput,
  resetGlobalEffects,
  resetLoadedSounds,
  initAudioOnFirstClick,
  resetDefaults,
} from '@strudel/webaudio';
import { setVersionDefaultsFrom } from './util.mjs';
import { StrudelMirror, defaultSettings } from '@strudel/codemirror';
import { clearHydra } from '@strudel/hydra';
import { useCallback, useEffect, useRef, useState } from 'react';
import { parseBoolean, settingsMap, useSettings } from '../settings.mjs';
import {
  setActivePattern,
  setLatestCode,
  createPatternID,
  userPattern,
  getViewingPatternData,
  setViewingPatternData,
} from '../user_pattern_utils.mjs';
import { superdirtOutput } from '@strudel/osc/superdirtoutput';
import { audioEngineTargets } from '../settings.mjs';
import { useStore } from '@nanostores/react';
import { prebake } from './prebake.mjs';
import { getRandomTune, initCode, loadModules, shareCode } from './util.mjs';
import './Repl.css';
import { setInterval, clearInterval } from 'worker-timers';
import { getMetadata } from '../metadata_parser';
import { initLaunchDarkly, flag } from './launchdarkly.mjs';

const { latestCode, maxPolyphony, audioDeviceName, multiChannelOrbits } = settingsMap.get();
let modulesLoading, presets, audioReady;

if (typeof window !== 'undefined') {
  audioReady = initAudioOnFirstClick({
    maxPolyphony,
    audioDeviceName,
    multiChannelOrbits: parseBoolean(multiChannelOrbits),
  });
  modulesLoading = loadModules();
  presets = prebake();
}

async function getModule(name) {
  if (!modulesLoading) {
    return;
  }
  const modules = await modulesLoading;
  return modules.find((m) => m.packageName === name);
}

const initialCode = `// LOADING`;

export function useReplContext() {
  const { isSyncEnabled, audioEngineTarget, prebakeScript, includePrebakeScriptInShare } = useSettings();
  const shouldUseWebaudio = audioEngineTarget !== audioEngineTargets.osc;
  const defaultOutput = shouldUseWebaudio ? webaudioOutput : superdirtOutput;
  const getTime = shouldUseWebaudio ? getAudioContextCurrentTime : getPerformanceTimeSeconds;
  const canvasRef = useRef();
  const init = useCallback(() => {
    const drawTime = [-2, 2];
    // Use inline canvas if available, otherwise fall back to fullscreen overlay
    const drawContext = canvasRef.current
      ? canvasRef.current.getContext('2d')
      : getDrawContext();
    const editor = new StrudelMirror({
      sync: isSyncEnabled,
      defaultOutput,
      getTime,
      setInterval,
      clearInterval,
      transpiler,
      autodraw: false,
      root: containerRef.current,
      initialCode,
      pattern: silence,
      drawTime,
      drawContext,
      prebake: async () =>
        Promise.all([modulesLoading, presets]).then(() => {
          initLaunchDarkly('609ead905193530d7c28647b');
          globalThis.flag = flag;
          if (prebakeScript?.length) {
            return evaluate(prebakeScript ?? '');
          }
        }),
      onUpdateState: (state) => {
        setReplState({ ...state });
      },
      onToggle: (playing) => {
        if (!playing) {
          clearHydra();
        }
      },
      beforeEval: () => audioReady,
      afterEval: (all) => {
        const { code } = all;
        //post to iframe parent (like Udels) if it exists...
        window.parent?.postMessage(code);

        setLatestCode(code);
        window.location.hash = '#' + code2hash(code);
        setDocumentTitle(code);
        const viewingPatternData = getViewingPatternData();
        setVersionDefaultsFrom(code);
        const data = { ...viewingPatternData, code };
        let id = data.id;
        const isExamplePattern = viewingPatternData.collection !== userPattern.collection;

        if (isExamplePattern) {
          const codeHasChanged = code !== viewingPatternData.code;
          if (codeHasChanged) {
            // fork example
            const newPattern = userPattern.duplicate(data);
            id = newPattern.id;
            setViewingPatternData(newPattern.data);
          }
        } else {
          id = userPattern.isValidID(id) ? id : createPatternID();
          setViewingPatternData(userPattern.update(id, data).data);
        }
        setActivePattern(id);
      },
      bgFill: false,
    });
    window.strudelMirror = editor;

    // init settings
    initCode().then(async (decoded) => {
      let code, msg;
      if (decoded) {
        code = decoded;
        msg = `I have loaded the code from the URL.`;
      } else if (latestCode) {
        code = latestCode;
        msg = `Your last session has been loaded!`;
      } else {
        /* const { code: randomTune, name } = await getRandomTune();
        code = randomTune; */
        code = `/*

  @title Charli xcx - 360 (cover / remix)

  @by KAIXI

  @details Brat  and it's  the same  but 

           we're live coding so it's not

*/



let cpm = 120/4;



samples({

  camera_flash: '360_camera_flash.wav',

  vox: '360_vocals.wav'

}, 'https://raw.githubusercontent.com/kai-xi/360/main/samples/');



// section 1: intro

let lead_synth = arrange(

  [3, "<[[e3,b3] - c4 -] [e3 - f3 c4] [- c4 a4 -] [- - - -]>*4"],

  [1, "<[- - [g3,b3] -] [g3 - a3 c4] [- c4 c5 -] [c4 - g4 -]>*4"]

)

  .note().sound("sawtooth")

  .attack(0).decay(.25).sustain(0).release(.3)

  .lpf(300).lpq(0).lpenv(3).lpa(0).lpd(.15).lps(0)

  .delay(.2).delaytime(.25).delayfeedback(.1);



let section_1 = lead_synth;



// section 2: i went my own way and i made it

let bass = arrange(

  [2, "<[e2 -] [- - e2 f2] [- f1] [-]>*4"],

  [1, "<[- e2] [e2 - e2 f2] [- f1] [-]>*4"],

  [1, "<[g2 -] [g2 - g2 a2] [-] [-]>*4"],

)

  .note().sound("gm_synth_bass_2:0")

  .attack(0).decay(.5).release(.3)

  .lpf(1800);



let sub_bass = bass.transpose(-12);



let bass_drum = arrange(

  [2, "<[bd -] [- - bd bd] [- bd] [-]>*4"],

  [1, "<[- bd] [bd - bd bd] [- bd] [-]>*4"],

  [1, "<[bd -] [bd - bd bd] [-] [-]>*4"],

)

  .sound().bank("RolandTR808").gain(1.5);



let clap = arrange(

  [4, "<[-] [cp] [-] [cp]>*4"]

)

  .sound().bank("RolandTR808").gain(1.15);



let drums = stack(bass_drum, clap);

 

let section_2 = stack(lead_synth, bass, sub_bass, drums);



// section 3: drop down, yeah

let lead_saw = arrange(

  [4, "<[g4 - g4 g4] [g4 g4@2 g4] [g4 g4 g4@2] [g4@2 g4 g4]>*4"]

)

  .note().sound("gm_lead_2_sawtooth:0")

  .attack(0).decay(.3).sustain(0).release(.15)

  .lpf(3000).lpenv(10).lpa(0).lpd(.25).lps(0).lpr(0)

  .gain(.25);



let camera_flash = s("<[- [- camera_flash] - -] [-]>/4");

let section_3 = stack(

  lead_synth, 

  bass,

  sub_bass,

  drums.mask("<[1 [1 0] 1 1] [1 1 1 [1 0]]>/4"),

  lead_saw.mask("<1 [1 1 1 [1 0]]>/4"),

  camera_flash

);



// section 4: yeah, 360

let section_4 = stack(

  lead_synth, 

  bass.lpf("<20000 [20000 20000 20000 500]>/4"), 

  sub_bass.lpf("<20000 [20000 20000 20000 500]>/4"), 

  drums.mask("<1 [1 1 1 [1 0]]>/4")

);



// section 5: bumpin' that

let bass_modified = arrange(

  [1, "<[e2 -] [- - e2 f2] [- f1] [-]>*4"],

  [1, "<[e2 -] [- - e2 f2] [- f1] [e2 e2 e2 -]>*4"],

  [1, "<[e2 e2] [- - e2 f2] [- f1] [-]>*4"],

  [1, "<[g2 -] [g2 - g2 a2] [-] [-]>*4"],

)

  .note().sound("gm_synth_bass_2:0")

  .attack(0).decay(.5).release(.3)

  .lpf(1800);



let sub_bass_modified = bass_modified.transpose(-12);



let bass_drum_modified = arrange(

  [1, "<[bd -] [- - bd bd] [- bd] [-]>*4"],

  [1, "<[bd -] [- - bd bd] [- bd] [bd bd bd -]>*4"],

  [1, "<[bd bd] [- - bd bd] [- bd] [-]>*4"],

  [1, "<[bd -] [bd - bd bd] [-] [-]>*4"],

)

  .sound().bank("RolandTR808").gain(1.5);



let section_5 = stack(

  lead_synth, 

  bass_modified,

  sub_bass_modified,

  bass_drum_modified,

  clap.mask("<1 [1 1 1 [1 0]]>/4"),

  lead_saw.mask("<[1 1 1 [1 0]]>/4")

);



// instrumental arrangement

let instrumental = arrange(

  [4, section_1],

  [8, section_2],

  [8, section_3],

  [8, section_4],

  [4, section_5]

).cpm(cpm);



// slicing the vocals so it stops playing after each cycle

let vocals = s("vox")

  .slice(32, 

         "<0 1 2 3 4 5 6 7 8 9 10 11 12 13 14 15 16 17 18 19 20 21 22 23 24 25 26 27 28 29 30 31>")

  .cpm(cpm);



// cover (1st half of the song)

let cover = stack(instrumental, vocals);



// WORKING IT OUT ON THE REMIX !!!

// extending section 5

let section_5_ext = stack(

  lead_synth, 

  bass,

  sub_bass,

  bass_drum,

  clap.mask("<1 [1 1 1 [1 0]]>/4"),

  lead_saw.mask("<1 [1 1 1 [1 0]]>/4")

);



// bumpin' that

let vox_chop_1 = s("vox").slice(32, "<30 30 30 30>");

// ah-ah ah-ah-ah

let vox_chop_2 = 

    s("<- - - vox>").begin((27*4 + 1)/(32 *4)).end("0.89").late(1/4).gain(.8);



let remix_vox = arrange(

  [4, stack(vox_chop_1.mask("<1 1 1 1 1 1 1 0>"), vox_chop_2.mask("<0 1>/4"))]

);



// section 6

let hihats = arrange(

  [4, "<[hh - hh hh] [hh hh@2 hh] [hh hh hh@2] [hh@2 hh hh]>*4"]

)

  .sound().bank("RolandTR808").gain(.85);



let section_6 = stack(

  bass_modified, 

  sub_bass_modified, 

  bass_drum_modified,

  clap.mask("<1 [1 1 1 [1 0]]>/4"),

  hihats.mask("<1 [1 1 1 [1 0]]>/4")

);



// section 7

let bass_modified_2 = arrange(

  [1, "<[e2 -] [- - e2 f2] [- - f1 -] [-]>*4"],

  [1, "<[e2 -] [- - e2 f2] [- - f1 -] [e2 e2 e2 -]>*4"],

  [1, "<[e2 e2] [- - e2 f2] [- - f1 - ] [-]>*4"],

  [1, "<[g2 -] [g2 - g2 a2] [-] [-]>*4"],

).transpose(24).gain(1.1)

  .note().sound("gm_fx_brightness:4")

  .attack(0).decay(.5).release(.3)

  .lpf(8000).lpa(0).lpd(.08).lpq(10);



let section_7 = stack(

  bass_modified_2,

  sub_bass_modified,

  clap.mask("<1 [1 1 1 [1 0]]>/4")

);



// section 8

let bass_modified_3 = arrange(

  [1, "<[e2 -] [- - e2 f2] [- f1] [-]>*4"],

  [1, "<[e2 -] [- - e2 f2] [- f1] [e2 e2 e2 -]>*4"],

  [1, "<[e2 e2] [- - e2 f2] [- f1] [-]>*4"],

  [1, "<[g2 -] [g2 - g2 a2] [-] [-]>*4"],

).transpose(24)

  .note().sound("gm_lead_2_sawtooth:0")

  .attack(0).decay(.4).release(.3)

  .lpf(500).lpa(0).lpd(.03).lpq(0);



// 360

let vox_chop_3 = s("<vox - - ->*4").begin(79 / (32 * 4)).end((0.630)).gain(.5);



let section_8 = stack(

  bass_modified_3.lpf("<500 600 700 [[800 [1000 1200]] 1200]>"),

  sub_bass_modified,

  clap.mask("<1 [1 1 1 [1 0]]>/4")

);



// section 9

let section_9 = stack(section_5, hihats.gain(.8).mask("<1 [1 1 1 [1 0]]>/4"));



// down

let vox_chop_4 = s("vox").slice(32 * 4, "<- 50 - 50 - 50 - 50>*4");

// bumping that beat

let vox_chop_5 = s("<- - - - vox@2 vox@2>*4").begin(99 / (32 * 4)).end(0.7852)

  .delay(.2).delaytime(.25).delayfeedback(.1);

// i'm everwhere, i'm so julia

let vox_chop_6 = s("vox").slice(32 * 4, "<- - - - 89 90 91 92>*4").gain(.8);



arrange(

  [32, cover],

  [8, stack(section_5_ext, remix_vox.lpf("<1500 1500 1500 1500 1500 1500 1500 2000>"))],

  [8, stack(section_6)],

  [4, stack(section_7)],

  [4, stack(section_8, vox_chop_3.lpf("<600 1000 1350 0>").mask("<1 1 1 0>"))],

  [8, stack(

    section_9, 

    vox_chop_4.mask("<[1 0] [1 0] [1 0] [1 0]>/2"), 

    vox_chop_5.mask("<[0 1] [0 1] [0 1] [0 0]>/2"), 

    vox_chop_6.lpf(1500).lpa(.25).lpd(.25).pan(sine).mask("<[0 0] [0 0] [0 0] [0 1]>/2"), 

    vox_chop_2.mask("<0 1>/4")

  )],

  [8, stack(section_5, remix_vox.mask("<1 1 1 0 1 1 1 1>"))],

  [4, vox_chop_1.delay(.25).delayt(.5).dfb(.2).mask("<1 0 0 0>")]

)

  .cpm(cpm)

  .theme("blackscreen")

  .fontFamily("x3270")

  .visualization('visualization-settings');



// @version 1.2`;
        msg = `Default code has been loaded`;
      }
      editor.setCode(code);
      setDocumentTitle(code);
      logger(`Welcome to Strudel! ${msg} Press play or hit ctrl+enter to run it!`, 'highlight');
    });

    editorRef.current = editor;
  }, []);

  const [replState, setReplState] = useState({});
  const { started, isDirty, error, activeCode, pending } = replState;
  const editorRef = useRef();
  const containerRef = useRef();

  // this can be simplified once SettingsTab has been refactored to change codemirrorSettings directly!
  // this will be the case when the main repl is being replaced
  const _settings = useStore(settingsMap, { keys: Object.keys(defaultSettings) });
  useEffect(() => {
    let editorSettings = {};
    Object.keys(defaultSettings).forEach((key) => {
      if (Object.prototype.hasOwnProperty.call(_settings, key)) {
        editorSettings[key] = _settings[key];
      }
    });
    editorRef.current?.updateSettings(editorSettings);
  }, [_settings]);

  //
  // UI Actions
  //

  const setDocumentTitle = (code) => {
    const meta = getMetadata(code);
    document.title = (meta.title ? `${meta.title} - ` : '') + 'Strudel REPL';
  };

  const handleTogglePlay = async () => {
    editorRef.current?.toggle();
  };

  const clearCanvas = () => {
    if (canvasRef.current) {
      const ctx = canvasRef.current.getContext('2d');
      ctx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
    }
  };

  const resetEditor = async () => {
    (await getModule('@strudel/tonal'))?.resetVoicings();
    resetDefaults();
    resetGlobalEffects();
    clearCanvas();
    clearHydra();
    resetLoadedSounds();
    editorRef.current.repl.setCps(0.5);
    await prebake(); // declare default samples
  };

  const handleUpdate = async (patternData, reset = false) => {
    setViewingPatternData(patternData);
    editorRef.current.setCode(patternData.code);
    if (reset) {
      await resetEditor();
      handleEvaluate();
    }
  };

  const handleEvaluate = () => {
    editorRef.current.evaluate();
  };
  const handleShuffle = async () => {
    const patternData = await getRandomTune();
    const code = patternData.code;
    logger(`[repl] ✨ loading random tune "${patternData.id}"`);
    setActivePattern(patternData.id);
    setViewingPatternData(patternData);
    await resetEditor();
    editorRef.current.setCode(code);
    editorRef.current.repl.evaluate(code);
  };

  const handleShare = async () => {
    let code = replState.code;
    if (includePrebakeScriptInShare) {
      code = prebakeScript + '\n' + code;
    }
    shareCode(code);
  };
  const context = {
    started,
    pending,
    isDirty,
    activeCode,
    handleTogglePlay,
    handleUpdate,
    handleShuffle,
    handleShare,
    handleEvaluate,
    init,
    error,
    editorRef,
    containerRef,
    canvasRef,
  };
  return context;
}
