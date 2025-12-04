
import * as LDClient from 'launchdarkly-js-client-sdk';
import { signal } from '@strudel/core';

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

