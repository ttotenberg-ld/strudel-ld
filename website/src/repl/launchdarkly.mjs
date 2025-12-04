
import * as LDClient from 'launchdarkly-js-client-sdk';
import { Pattern, signal } from '@strudel/core';

let ldClient;
const flags = {};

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
 * The flag should be a JSON object with:
 *   - type: string - the visualization type (pianoroll, punchcard, wordfall, spiral, pitchwheel)
 *   - params: object - optional parameters for the visualization
 * 
 * @name visualization
 * @param {string} flagKey - The LaunchDarkly flag key to read visualization settings from
 * @param {Object} defaultValue - Default visualization if flag is not set: { type: 'pianoroll', params: {} }
 * @example
 * note("c a f e")
 *   .visualization('visualization-settings')
 */
Pattern.prototype.visualization = function(flagKey, defaultValue = { type: 'pianoroll', params: {} }) {
  const flagValue = flags[flagKey] ?? defaultValue;
  const { type, params = {} } = flagValue;
  
  // Debug logging
  console.log('[LaunchDarkly] visualization flag:', flagKey, '=', JSON.stringify(flagValue));
  console.log('[LaunchDarkly] type:', type, 'params:', JSON.stringify(params));
  
  // Supported overlay visualizations
  const visualizationMethods = ['pianoroll', 'punchcard', 'wordfall', 'spiral', 'pitchwheel'];
  
  if (visualizationMethods.includes(type) && typeof this[type] === 'function') {
    return this[type](params);
  }
  
  // Default to pianoroll if type not recognized
  console.warn(`Unknown visualization type: ${type}, falling back to pianoroll`);
  return this.pianoroll(params);
};

