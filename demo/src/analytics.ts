import type { AnalyticsConfig } from '@sweetamp/plugin-analytics';
import type { XapiConfig } from '@sweetamp/plugin-xapi';
import { create } from 'sweetamp';
import './copy';
import { film } from './film';

const explainer = film();
const manifest = {
  id: 'analytics-demo',
  title: 'SweetAmp in 40 seconds',
  duration: explainer.duration,
  poster: explainer.poster(false),
  streams: [explainer.picture],
  textTracks: explainer.textTracks,
  annotations: explainer.chapters,
};

/** Newest first, capped: a long session would make the page heavy. */
function logger(id: string) {
  const out = document.getElementById(id)!;
  const entries: string[] = [];
  return (value: unknown) => {
    entries.unshift(JSON.stringify(value, null, 2));
    entries.length = Math.min(entries.length, 30);
    out.textContent = entries.join('\n\n');
  };
}

const logAnalytics = logger('log-analytics');
const logXapi = logger('log-xapi');

const analytics: AnalyticsConfig = {
  send: (events) => logAnalytics(events),
  flushEvery: 3,
  context: { page: 'analytics demo' },
};
const xapi: XapiConfig = {
  send: (statement) => logXapi(statement),
  actor: { objectType: 'Agent', name: 'Demo viewer', mbox: 'mailto:viewer@example.org' },
};

create('#player', {
  manifest, lang: 'en', controls: { label: 'Analytics demo player' }, plugins: { analytics, xapi },
});
