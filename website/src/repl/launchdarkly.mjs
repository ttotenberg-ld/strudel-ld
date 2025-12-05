
import * as LDClient from 'launchdarkly-js-client-sdk';
import { Pattern, signal, stack, pure } from '@strudel/core';
import { mini } from '@strudel/mini';

let ldClient;
const flags = {};

// Track last values for logging changes
let lastDrumKit = null;
let lastBassSound = null;
let lastLeadSound = null;

export const initLaunchDarkly = async (clientId) => {
  console.log('[LaunchDarkly] initLaunchDarkly called with clientId:', clientId);
  
  if (ldClient) {
    console.log('[LaunchDarkly] Client already exists, skipping init. Current flags:', flags);
    return;
  }

  const user = {
    key: 'strudel-user-' + Math.floor(Math.random() * 10000),
    anonymous: true,
  };
  console.log('[LaunchDarkly] Initializing with user:', user);

  ldClient = LDClient.initialize(clientId, user);

  return new Promise((resolve, reject) => {
    ldClient.on('ready', () => {
      const allFlags = ldClient.allFlags();
      console.log('[LaunchDarkly] Client ready! All flags received:', allFlags);
      console.log('[LaunchDarkly] Flag keys:', Object.keys(allFlags));
      Object.assign(flags, allFlags);
      console.log('[LaunchDarkly] Flags object after assign:', flags);
      resolve();
    });

    ldClient.on('change', (settings) => {
      console.log('[LaunchDarkly] Flags changed:', settings);
      Object.keys(settings).forEach((key) => {
        flags[key] = settings[key].current;
      });
      console.log('[LaunchDarkly] Updated flags object:', flags);
    });
    
    ldClient.on('failed', (err) => {
      console.error('[LaunchDarkly] Client failed to initialize:', err);
      reject(err);
    });
  });
};

// Check if a string value contains mini-notation pattern syntax
const hasMiniNotation = (value) => {
  if (typeof value !== 'string') return false;
  // Check for common mini-notation patterns: <> for slowcat, [] for grouping, * for speed, etc.
  return /[<>\[\]*!@,]/.test(value);
};

export const flag = (key, defaultValue) => {
    console.log('[LaunchDarkly] flag() called with:', { key, defaultValue, keyType: typeof key, keyIsString: typeof key === 'string' });
    
    // If key is not a string, it might be a state object from Strudel - extract the actual key
    if (typeof key !== 'string') {
      console.log('[LaunchDarkly] key is not a string! Full key object:', JSON.stringify(key, null, 2));
    }
    
    // Cache for parsed mini-notation patterns - allows dynamic updates
    let cachedValue = null;
    let cachedPattern = null;
    
    // Create a dynamic pattern that re-evaluates on each query
    // This allows flag changes to take effect immediately
    return new Pattern((state) => {
      const value = flags[key] ?? defaultValue;
      
      // If value contains mini-notation, parse it as a pattern
      if (hasMiniNotation(value)) {
        // Re-parse only if the value changed (for efficiency)
        if (value !== cachedValue) {
          console.log(`[LaunchDarkly] flag '${key}' mini-notation ${cachedValue ? 'changed' : 'detected'}, parsing: ${value}`);
          try {
            cachedPattern = mini(value);
            cachedValue = value;
          } catch (e) {
            console.error(`[LaunchDarkly] Failed to parse mini-notation for flag '${key}':`, e);
            // Return a pure pattern with the raw value as fallback
            return pure(value).query(state);
          }
        }
        return cachedPattern.query(state);
      }
      
      // For plain values, return a pure pattern query
      return pure(value).query(state);
    });
};

/**
 * Creates polyphonic (layered) speed multiplication from a flag value.
 * Unlike fast() which sequences speeds, this stacks multiple copies of the pattern
 * running at different speeds simultaneously - equivalent to mini-notation *[a,b,c].
 * 
 * @name polySpeed
 * @param {string} flagKey - The LaunchDarkly flag key containing speed value(s)
 * @param {number|number[]} defaultValue - Default speed(s) if flag is not set
 * @example
 * // Flag 'melodySpeed' can be a single number (16) or array ([16, 4])
 * // Single number: plays at that speed
 * // Array: creates polyphonic layers at each speed (like *[16,4] in mini-notation)
 * 
 * n("<0 2 0 4 9 7>")
 *   .polySpeed('melodySpeed', [16, 4])
 *   .scale("<g:minor eb:major bb:major d:major>")
 *   ._punchcard()
 */
Pattern.prototype.polySpeed = function(flagKey, defaultValue = 1) {
  // We need to return a pattern that dynamically reads the flag
  // and applies the appropriate speed transformation
  const self = this;
  
  // Get the current flag value
  const getValue = () => flags[flagKey] ?? defaultValue;
  
  // Create a new pattern that queries the flag and builds the appropriate structure
  return new Pattern((state) => {
    const speeds = getValue();
    
    // If it's an array, create polyphonic layers (stack)
    if (Array.isArray(speeds)) {
      if (speeds.length === 0) {
        return self.query(state);
      }
      // Stack multiple copies at different speeds
      const layeredPattern = stack(...speeds.map(speed => self._fast(speed)));
      return layeredPattern.query(state);
    }
    
    // If it's a single number, just apply fast
    return self._fast(speeds).query(state);
  });
};

/**
 * Applies drum kit settings from a LaunchDarkly flag.
 * The flag is read dynamically, so changes take effect on the next trigger.
 * The flag should be a JSON object with:
 *   - bank: string - the drum machine bank name (e.g., 'RolandTR808', 'RolandTR909')
 *   - gain: number - optional gain multiplier (default: 1)
 *   - delay: number - optional delay amount (0-1)
 *   - room: number - optional reverb room size (0-1)
 *   - any other Strudel audio effect properties
 * 
 * @name drumKit
 * @param {string} flagKey - The LaunchDarkly flag key to read drum kit settings from
 * @param {Object} defaultValue - Default settings if flag is not set: { bank: 'RolandTR808', gain: 1 }
 * @example
 * s("bd sd [~ bd] sd, hh*8")
 *   .drumKit('drum-kit-settings')
 */
Pattern.prototype.drumKit = function(flagKey, defaultValue = { bank: 'RolandTR808', gain: 1 }) {
  return this.withHap((hap) => {
    const rawFlagValue = flags[flagKey];
    const flagValue = rawFlagValue ?? defaultValue;
    
    // If flagValue is a string, try to parse it as JSON
    let parsedValue = flagValue;
    if (typeof flagValue === 'string') {
      try {
        parsedValue = JSON.parse(flagValue);
      } catch (e) {
        // Keep as-is if not valid JSON
      }
    }
    
    const { bank = 'RolandTR808', gain = 1, ...effects } = parsedValue;
    
    // Log when drum kit changes
    if (lastDrumKit !== bank) {
      console.log('[LaunchDarkly] Drum kit changed:', lastDrumKit, '->', bank);
      console.log('[LaunchDarkly] drumKit effects:', effects);
      lastDrumKit = bank;
    }
    
    // Audio effects (delay, room, gain, etc.) go in hap.value, not context
    // Use withValue to merge the flag effects into the hap's value
    return hap.withValue((v) => ({
      ...v,
      ...effects,
      bank,
      gain: (v.gain ?? 1) * gain,
    }));
  });
};

/**
 * Applies bass sound settings from a LaunchDarkly flag.
 * The flag is read dynamically, so changes take effect on the next trigger.
 * The flag should be a JSON object with:
 *   - sound: string - the sound/synth name (e.g., 'gm_synth_bass_2', 'sawtooth')
 *   - lpf: number - optional low-pass filter cutoff frequency
 *   - gain: number - optional gain multiplier (default: 1)
 * 
 * @name bassSound
 * @param {string} flagKey - The LaunchDarkly flag key to read bass sound settings from
 * @param {Object} defaultValue - Default settings if flag is not set
 * @example
 * note("e2 f2 g2 a2")
 *   .bassSound('bass-sound-settings')
 */
Pattern.prototype.bassSound = function(flagKey, defaultValue = { sound: 'gm_synth_bass_2', lpf: 1800, gain: 1 }) {
  return this.withHap((hap) => {
    const flagValue = flags[flagKey] ?? defaultValue;
    const { sound = 'gm_synth_bass_2', lpf, gain = 1 } = flagValue;
    
    // Log when bass sound changes
    if (lastBassSound !== sound) {
      console.log('[LaunchDarkly] Bass sound changed:', lastBassSound, '->', sound);
      lastBassSound = sound;
    }
    
    const newContext = {
      ...hap.context,
      s: sound,
      gain: (hap.context.gain ?? 1) * gain,
    };
    
    if (lpf !== undefined) {
      newContext.lpf = lpf;
    }
    
    return hap.setContext(newContext);
  });
};

/**
 * Applies lead synth settings from a LaunchDarkly flag.
 * The flag is read dynamically, so changes take effect on the next trigger.
 * The flag should be a JSON object with:
 *   - sound: string - the sound/synth name (e.g., 'sawtooth', 'gm_lead_2_sawtooth')
 *   - lpf: number - optional low-pass filter cutoff frequency
 *   - lpq: number - optional filter resonance
 *   - gain: number - optional gain multiplier (default: 1)
 * 
 * @name leadSound
 * @param {string} flagKey - The LaunchDarkly flag key to read lead synth settings from
 * @param {Object} defaultValue - Default settings if flag is not set
 * @example
 * note("c4 e4 g4 b4")
 *   .leadSound('lead-synth-settings')
 */
Pattern.prototype.leadSound = function(flagKey, defaultValue = { sound: 'sawtooth', lpf: 300, lpq: 0, gain: 1 }) {
  return this.withHap((hap) => {
    const flagValue = flags[flagKey] ?? defaultValue;
    const { sound = 'sawtooth', lpf, lpq, gain = 1 } = flagValue;
    
    // Log when lead sound changes
    if (lastLeadSound !== sound) {
      console.log('[LaunchDarkly] Lead sound changed:', lastLeadSound, '->', sound);
      lastLeadSound = sound;
    }
    
    const newContext = {
      ...hap.context,
      s: sound,
      gain: (hap.context.gain ?? 1) * gain,
    };
    
    if (lpf !== undefined) {
      newContext.lpf = lpf;
    }
    if (lpq !== undefined) {
      newContext.lpq = lpq;
    }
    
    return hap.setContext(newContext);
  });
};

// Track last toggle states for logging
const lastToggleStates = {};

/**
 * Conditionally enables or disables a pattern based on a LaunchDarkly flag.
 * When the flag is truthy, the pattern plays normally.
 * When the flag is falsy, the pattern is silenced.
 * 
 * @name toggle
 * @param {string} flagKey - The LaunchDarkly flag key (should be a boolean flag)
 * @param {boolean} defaultValue - Default state if flag is not set (default: true = enabled)
 * @example
 * // Enable/disable drums with a boolean flag 'drums-enabled'
 * $: s("bd!4, [- sd - sd], [hh*8]")
 *   .drumKit('drum-kit-settings', { bank: 'RolandTR808' })
 *   .toggle('drums-enabled', true)
 *   ._scope()
 * 
 * // Enable/disable melody
 * $: n("<0 2 0 3 4 0 9 8>")
 *   .polySpeed('melodySpeed', 16)
 *   .scale(flag('scale', '<g:minor>'))
 *   .toggle('melody-enabled', true)
 *   ._punchcard()
 */
Pattern.prototype.toggle = function(flagKey, defaultValue = true) {
  const self = this;
  return new Pattern((state) => {
    const enabled = flags[flagKey] ?? defaultValue;
    
    // Log when toggle state changes
    if (lastToggleStates[flagKey] !== enabled) {
      console.log(`[LaunchDarkly] Toggle '${flagKey}' changed:`, lastToggleStates[flagKey], '->', enabled);
      lastToggleStates[flagKey] = enabled;
    }
    
    if (enabled) {
      return self.query(state);
    }
    return []; // Return no haps (silence)
  });
};
