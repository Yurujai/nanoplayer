import type { Player } from '@sweetamp/core';

/**
 * Moves the position by `delta` seconds, within what there is to play. Live,
 * that is the DVR window: the duration may be infinite, or not known.
 */
export function seekBy(player: Player, delta: number): void {
  const live = !!player.manifest?.live;
  const end = live ? player.liveEdge : player.duration || 0;
  if (live && end <= 0) return;
  const start = live ? Math.max(0, end - player.dvrWindow) : 0;
  player.seek(Math.min(end, Math.max(start, player.currentTime + delta)));
}

/** Goes to a point of the progress bar, from 0 to 1. In a live stream 1 is the edge. */
export function seekToFraction(player: Player, fraction: number): void {
  if (!player.manifest?.live) {
    player.seek(fraction * (player.duration || 0));
  } else if (player.liveEdge > 0) {
    player.seek(Math.max(0, player.liveEdge - (1 - fraction) * player.dvrWindow));
  }
}
