import { readFileSync } from 'node:fs';

const { version } = JSON.parse(readFileSync(new URL('package.json', import.meta.url), 'utf8'));

/**
 * Who wrote it and under which licence, in the files people copy to their own
 * server. `/*!` because many minifiers, though not all, keep those.
 */
export const banner = `/*! SweetAmp ${version} | (c) Pablo Ogando Ferreira | Apache-2.0 | https://sweetamp.com */`;
