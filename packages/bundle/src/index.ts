/**
 * The whole player in one file, batteries included, for a single `<script>` tag.
 * Unlike the core's headless `create()`, controls come already attached.
 *
 * ```html
 * <div id="player"></div>
 * <script src="sweetamp.min.js"></script>
 * <script>
 *   SweetAmp.create('#player', { manifest: '/api/video/123' });
 * </script>
 * ```
 *
 * It bundles the core: loading `@sweetamp/core` separately on the same page
 * would create a second plugin registry and a second exclusive-playback policy.
 */
import {
  create as createHeadless, nativeEngineFactory, plugins, registry, Player, PlayerRegistry,
  PluginRegistry, VERSION, type CreateConfig, type EngineFactory,
} from '@sweetamp/core';
import { createHlsEngineFactory, type HlsConstructor } from '@sweetamp/engine-hls';
import {
  createPlaylist as createPlaylistWith, Playlist, type PlaylistItem,
} from '@sweetamp/playlist';
import { attachControls, type ControlBarOptions } from '@sweetamp/ui';
import '@sweetamp/plugin-captions';
import '@sweetamp/plugin-chapters';
import '@sweetamp/plugin-pip';
import '@sweetamp/plugin-audio-tracks';
import '@sweetamp/plugin-media-session';
import '@sweetamp/plugin-quality';
import '@sweetamp/plugin-resume';
import '@sweetamp/plugin-transcript';
import '@sweetamp/plugin-xapi';
import '@sweetamp/plugin-thumbnails';
import '@sweetamp/plugin-cast';
import '@sweetamp/plugin-h5p';
import '@sweetamp/plugin-time-links';
import '@sweetamp/plugin-sign-language';
import '@sweetamp/plugin-analytics';

export interface Config extends CreateConfig {
  /** Control bar, on by default. `false` leaves it out; an object configures it. */
  controls?: boolean | ControlBarOptions;
}

const pageHls = () => (globalThis as { Hls?: HlsConstructor }).Hls;

/**
 * HLS on Chrome, Firefox and Edge through a `window.Hls` the page loaded from a
 * CDN. The bundle never carries hls.js: a `<script>` cannot resolve the npm
 * package, and MP4-only pages would pay for it. Without it, Safari and iOS
 * still play HLS natively.
 */
const hlsFromPage = createHlsEngineFactory(
  async () => {
    const Hls = pageHls();
    if (!Hls) throw new Error('window.Hls is gone');
    return Hls;
  },
  { isAvailable: () => typeof pageHls() === 'function' },
);

const ENGINES: readonly EngineFactory[] = [hlsFromPage, nativeEngineFactory];

/** Creates a player with controls. Still downloads nothing until play. */
export function create(target: string | HTMLElement, config: Config): Player {
  const player = createHeadless(target, { engines: ENGINES, ...config });
  if (config.controls !== false) {
    attachControls(player, typeof config.controls === 'object' ? config.controls : {});
  }
  return player;
}

export interface PlaylistConfig extends Omit<Config, 'manifest' | 'loop'> {
  items: readonly PlaylistItem[];
  start?: number;
  /** Start the next one when one ends. On by default. */
  autoAdvance?: boolean;
  /** Here `loop` is the whole list: after the last, the first. */
  loop?: boolean;
}

/** Several lectures in a row, each a player with controls and the rest of `config`. */
export function createPlaylist(target: string | HTMLElement, config: PlaylistConfig): Playlist {
  const { items, start, autoAdvance, loop, ...player } = config;
  return createPlaylistWith(target, {
    items,
    ...(start !== undefined ? { start } : {}),
    ...(autoAdvance !== undefined ? { autoAdvance } : {}),
    ...(loop !== undefined ? { loop } : {}),
    create: (el, manifest) => create(el, { ...player, manifest }),
  });
}

/** The global for the `<script>` case: its `create` is the one with controls. */
export const SweetAmp = {
  VERSION,
  create,
  createPlaylist,
  attachControls,
  registry,
  plugins,
  Player,
  PlayerRegistry,
  PluginRegistry,
} as const;

// Hand-written, not `export *`: Vitest and Rollup disagree on whether an explicit
// `create` beats the core's star-exported one. Guarded by test/create.test.ts.
export {
  // manifest
  INTERPRETER_ROLE, isAudioOnly, isAudioOnlyManifest, isInterpreter, mainStreams, masterStream,
  parseManifest, slaveStreams,
  trimOf, validateManifest,
  // strings
  BASE_LANGUAGE, StringRegistry, strings,
  // errors and events
  playerError, EventBus,
  // lifecycle
  Lifecycle, assertTransition, canTransition, hasEngine, TRANSITIONS, WITH_ENGINE, WITH_MANIFEST,
  // engines
  AUTO_QUALITY, confidenceFor, hasMse, isHlsType, selectEngine,
  MediaElementEngine, mediaElementError, NativeEngine, nativeEngineFactory,
  // sync
  defaultScheduler, detectProfile, SYNC_PROFILES, Synchronizer,
  // player and registry
  createPlayer, createBatchResolver,
  // live
  backoff, LiveTracker,
  // intro and outro
  CHAIN_LEAD_MS, CHAIN_WATCH_MS, FIRST_FRAME_TIMEOUT_MS, firstFrame,
  // plugins
  topoSort,
  // WebVTT
  parseVtt,
  // icons
  icon,
} from '@sweetamp/core';

export type {
  Annotation, Bumper, BumperPhase, ChainPhase, TrimRange, ChapterAnnotation, InteractiveAnnotation, Manifest,
  Source, Stream,
  StreamRole, TextTrackDef, TrimAnnotation, ValidationIssue, ValidationResult,
  Catalogue, Catalogues, Translate, ErrorCode, PlayerError,
  AnyListener, Empty, EventBusOptions, EventMap, Listener, ListenerErrorInfo,
  Unsubscribe, CoreEvents, PlayerState,
  AttachOptions, AudioTrackInfo, Confidence, EngineCallbacks, EngineFactory, MediaEngine,
  QualityInfo,
  MediaElementEngineOptions,
  Scheduler, SyncAction, SyncProfile, SyncProfileName, SyncSample, SynchronizerOptions,
  ManifestResolver, PlayerOptions, BatchResolverOptions, RegistryOptions,
  LiveStatus, RetryPolicy,
  BarControlDecl, OverlayDecl, OverlayHandle, PanelDecl, PanelHandle,
  SettingsActionDecl, SettingsChoiceDecl, SettingsGroupDecl, SettingsOptionDecl, SettingsPanelDecl,
  TimelineImage, TimelineMarkerDecl, TimelineMarkersDecl, TimelinePreviewDecl, UiSlots, ActivationResult, PluginConfig, PluginContext, PluginImpl, PluginManifest,
  CreateConfig,
} from '@sweetamp/core';

export {
  ControlBar, Poster, SettingsMenu, applyLayout, layoutsFor,
  formatPercent, formatTime, spokenTime, CSS, injectStyles, ICONS,
} from '@sweetamp/ui';

export type {
  ControlBarOptions, SettingsAction, SettingsChoicePanel, SettingsGroupPanel, SettingsOption, SettingsPanel,
  LayoutDef, LayoutId,
} from '@sweetamp/ui';

export {
  Player, PlayerRegistry, PluginRegistry, plugins, registry, VERSION, attachControls, Playlist,
};
export type { PlaylistItem };
