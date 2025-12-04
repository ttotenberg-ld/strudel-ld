
import * as LDClient from 'launchdarkly-js-client-sdk';
import { Pattern, signal } from '@strudel/core';
import { __pianoroll, getDrawOptions, pitchwheel, drawSpiral } from '@strudel/draw';

let ldClient;
const flags = {};
let lastVisualizationType = null;

export const initLaunchDarkly = async (clientId) => {
  if (ldClient) return;

  const user = {
    key: 'strudel-user-' + Math.floor(Math.random() * 10000),
    anonymous: true,
  };

  ldClient = LDClient.initialize(clientId, user);

  return new Promise((resolve) => {
    ldClient.on('ready', () => {
      const allFlags = ldClient.allFlags();
      Object.assign(flags, allFlags);
      resolve();
    });

    ldClient.on('change', (settings) => {
      Object.keys(settings).forEach((key) => {
        flags[key] = settings[key].current;
      });
    });
  });
};

export const flag = (key, defaultValue) => {
    return signal(() => flags[key] ?? defaultValue);
};

/**
 * Applies a visualization based on the LaunchDarkly flag value.
 * The flag is read dynamically on each frame, so changes take effect immediately.
 * The flag should be a JSON object with:
 *   - type: string - the visualization type (punchcard, wordfall, spiral, pitchwheel)
 *   - params: object - optional parameters for the visualization
 * 
 * @name visualization
 * @param {string} flagKey - The LaunchDarkly flag key to read visualization settings from
 * @param {Object} defaultValue - Default visualization if flag is not set: { type: 'punchcard', params: {} }
 * @example
 * note("c a f e")
 *   .visualization('visualization-settings')
 */
Pattern.prototype.visualization = function(flagKey, defaultValue = { type: 'punchcard', params: {} }) {
  // Use onPaint to dynamically check the flag on each frame
  // This allows the visualization to change when the flag changes without restarting
  return this.onPaint((ctx, time, haps, drawTime) => {
    const flagValue = flags[flagKey] ?? defaultValue;
    const { type, params = {} } = flagValue;
    
    // Clear canvas when visualization type changes
    if (lastVisualizationType !== type) {
      console.log('[LaunchDarkly] Visualization changed:', lastVisualizationType, '->', type);
      ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
      lastVisualizationType = type;
    }
    
    // Call the appropriate visualization function based on the current flag value
    switch (type) {
      case 'punchcard':
        __pianoroll({ ctx, time, haps, ...getDrawOptions(drawTime, { fold: 1, ...params }) });
        break;
      case 'wordfall':
        __pianoroll({ ctx, time, haps, ...getDrawOptions(drawTime, { 
          vertical: 1, labels: 1, stroke: 0, fillActive: 1, active: 'white', fold: 1, ...params 
        }) });
        break;
      case 'spiral':
        drawSpiral({ ctx, time, haps, drawTime, ...params });
        break;
      case 'pitchwheel':
        pitchwheel({ ctx, haps: haps.filter((hap) => hap.isActive(time)), ...params });
        break;
      default:
        // Default to punchcard
        __pianoroll({ ctx, time, haps, ...getDrawOptions(drawTime, { fold: 1, ...params }) });
    }
  });
};

