# Changelog

Until 1.0, a minor version (0.2.0) may change
the API and a patch (0.1.1) never does.

## Unreleased

- **Colours:** `.sa { --sa-color-accent: … }` in the site's own CSS now works, as
  the documentation said. A rule like that in your pages, without effect until
  now, starts to apply.
- **Documentation:** an [API reference](https://sweetamp.com/api/),
  [guides](https://sweetamp.com/guides/) for Moodle, WordPress and others, and
  [what to look at when something fails](https://sweetamp.com/help/).

## 0.6.1

- **Live:** a stream that drops is retried until it comes back, and playback goes
  on by itself. With two videos, the one still on air no longer waits for ever for
  the other. Pressing play while it waits does not start two at once.
- **Live in Safari:** the arrow keys and the double tap move a few seconds, and no
  longer to the beginning.
- **HLS:** a damaged video says so after a few attempts, where it used to retry
  without end.
- **xAPI and analytics:** what had been watched is no longer lost on going to the
  next video or removing the player, and a seek made by the browser, as in the
  iPhone's full screen, does not count as watched.
- **Position saved:** closing the page while the video loads no longer erases it.
- **Keyboard:** the focus stays in the player after pressing play and when the
  intro ends, does not go through controls that are not in sight yet, and does not
  leave an H5P activity while it is open.
- **"More options":** says which buttons are on, and stays open when they change.
- **Progress bar:** easier to touch, and visible in the high contrast modes of
  Windows.
- **Screen readers:** subtitles, descriptions and the transcript are read with the
  voice of their language.
- A player removed while it loads leaves nothing behind, nor do its controls.

## 0.6.0

When updating from 0.5: the bar is a little darker, and a video with text
descriptions has one more button. If you change `--sa-gradient` or the colours of
the progress bar, check that the time can still be read over a white picture.

- **Audio description:** it has a button in the bar, next to the subtitles. A text
  description is now spoken with the device's own voice, without a screen reader,
  and the video goes quieter meanwhile, except on iPhone. A description in an audio
  track of its own has the same button.
- **Subtitles read aloud:** a new setting, for who cannot follow them by reading.
- **Contrast:** the time and the progress bar can be told apart over a white slide,
  and the focus ring on a light page. A dot always marks the position.
- **Progress bar:** the label over it closes with `Escape`, and the pointer can go
  over it.
- **Licence:** the files to copy to your server now say their author, version and
  licence in the first line.

## 0.5.0

- **No manifest for a single file:** `create('#player', { src: '/talk.mp4' })`
  plays an MP4, WebM, HLS or audio file. The manifest stays for everything else.

## 0.4.0

When updating from 0.3: if your page is in Spanish and does not say so, add
`<html lang="es">` or pass `lang: 'es'`. If it already does, nothing changes.

- **English by default:** a page that does not say its language, or is in one the
  player does not have, now gets the player in English instead of Spanish. Spanish
  is still built in.
- **Your own languages:** times and percentages are now said in the language you
  add with `strings`, like the rest.

## 0.3.2

Update if your titles, chapters or subtitle names are written by other people.

- **Security:** the text of a chapter, a playlist title or a track name was put in
  the menus as HTML, so it could run code in your page. Now it is only text.
- **Resume:** the saved position was ignored when the page opened and play was the
  first thing pressed.
- **Videos of different lengths:** slides that end before the camera stay on their
  last frame, without stuttering or starting over; longer ones stop with it.
- **Back in step, in Safari:** a video that came back with "Try again" could still,
  now and then, be left uncorrected.
- **Pause:** it now works while the video is loading or waiting for data, and the
  button says so.
- **HLS:** a piece that never arrives shows the error and "Try again". It used to
  wait forever.
- **MP4 quality:** choosing twice in a row no longer goes back to the start.
- **Progress bar:** pressing it without moving froze it, and with a trim it showed
  less or more loaded than there was.
- **Subtitles:** two tracks in the same language can both be chosen, also in the
  transcript.
- **Keyboard:** typing in a field over the video no longer triggers the shortcuts.
- **xAPI:** a video with an intro was not reported.
- **Plugins:** one that cannot start says so in the console.

## 0.3.1

- **Back in step:** a video that came back with "Try again", or joined a live
  stream late, was sometimes left uncorrected and could drift from the others.

## 0.3.0

When updating from 0.2: if your page listens to `error` to know that one of several
videos is missing, listen to `stream:unavailable` too.

- **One of several videos missing:** the others go on, and the notice and its retry
  appear only in its place. Only the one with the sound stops everything. It comes
  as `stream:unavailable`, no longer as `error`; `player.unavailableStreams` lists
  them and `player.retryStream(id)` asks again.

## 0.2.1

- **Missing videos:** when an MP4 does not exist or cannot be read, the player says
  so and offers to try again. It used to keep loading forever. A missing intro is
  skipped.

## 0.2.0

Nothing to change when updating from 0.1.

- **Picture in picture:** viewers can move the small video to any corner, in
  Settings → Small video position, and it is remembered. `pipCorner` sets where
  it starts.
- **Narrow players:** the small video and the sign language interpreter no longer
  stick out of the top while the controls are shown.
- **Layout menu:** it ticks the layout in use also when the page chose it with
  `applyLayout`. It no longer gets cut off when the new layout resizes the
  player.

## 0.1.3

- **Speed:** the speed chosen before playing is applied, and kept when the player
  releases the video and takes it back. `player.playbackRate` reads it.
- **Live:** a second video that joins late is kept in sync without pausing first.
- **Loading:** calling `play()` twice while loading no longer makes one of them fail.
- **Events:** each seek sends one `seek:end`, not two.

## 0.1.2

- **Screen readers:** the volume, the position and the buttons that turn things on
  are announced also when changed with a shortcut or the mouse. Playing and pausing
  are said once, without "Player status" in front.
- **Progress bar:** an arrow key moves five seconds. In most videos it moved so
  little that it seemed to do nothing.
- **Subtitles button:** it is called the same on and off, and says which it is.

## 0.1.1

- **Playlists in Safari:** the video after a trimmed one starts on its own, with
  sound. It used to wait for another press of play. The same goes for the
  content behind an intro.

## 0.1.0

First release.

- **Playback:** MP4, HLS through a lazily loaded hls.js, audio only, live with a
  DVR window, trimming, and an intro and outro chained without a gap.
- **Several videos in sync:** two streams, recorded or live, plus an optional sign
  language interpreter, with layouts to arrange them.
- **Accessible interface:** WCAG 2.1 AA and EN 301 549 checked in CI, usable
  entirely from the keyboard and with screen readers, in English and Spanish and
  open to any other language.
- **Nothing downloaded until someone presses play,** and one player at a time
  however many share the page.
- **Plugins:** captions, chapters, transcript, thumbnails, quality, audio tracks,
  picture in picture, media session, cast, resume, links to a moment, sign
  language, H5P, analytics and xAPI. Playlists too.
- **Two ways to install:** one npm package, `sweetamp`, whole or by parts, or one
  file for a `<script>` tag.

Not yet tried against real hardware or services: Chromecast and Apple TV, and
xAPI with a production LRS.
