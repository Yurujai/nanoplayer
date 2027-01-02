/**
 * UI styles as a string, injected from JavaScript so the `<script>` case stays
 * one tag (a build can turn that off and import the CSS file). CSS variables
 * are the theming API. No Shadow DOM: ARIA relations do not cross it well.
 */
export const CSS = `
:where(.sa) [hidden]{
  /* Any explicit display rule beats the hidden attribute: buttons declaring
     inline-flex stayed visible while hidden. */
  display:none!important;
}

/* --- theming API: override these variables ---
   Without weight, so a site's own .sa{…} wins wherever it loads. */
:where(.sa){
  --sa-color-accent:#6aa9ff;
  --sa-color-bg:#000;
  --sa-color-control:#fff;
  --sa-color-control-dim:rgba(255,255,255,.72);
  --sa-color-bar-bg:rgba(255,255,255,.5);
  --sa-color-bar-buffer:rgba(255,255,255,.68);
  --sa-color-focus:#ffb648;
  --sa-control-size:2.5rem;
  --sa-bar-height:4px;
  --sa-bar-height-active:6px;
  --sa-radius:6px;
  --sa-font:system-ui,-apple-system,sans-serif;
  /* Dark up to the progress bar: over a white slide the time and the bar
     could not be told apart (e2e/a11y.mjs measures both). */
  --sa-gradient:linear-gradient(to top,rgba(0,0,0,.82),rgba(0,0,0,.74) 70%,rgba(0,0,0,0));
  --sa-transition:120ms ease;

  /* One stacking scale: loose z-indexes let picture-in-picture cover the menu. */
  --sa-z-pip:1;
  --sa-z-overlay:2;
  --sa-z-bar:3;
  --sa-z-poster:4;
  --sa-z-alert:5;
}
.sa{
  position:relative;
  container-type:inline-size;
  background:var(--sa-color-bg);
  font-family:var(--sa-font);
  color:var(--sa-color-control);
  overflow:hidden;
  line-height:1;
}
/* The dark edge is for light pages, where the ring alone is nearly invisible. */
.sa:focus-visible{outline:3px solid var(--sa-color-focus);outline-offset:2px;box-shadow:0 0 0 7px #16181d}
.sa__stage{position:relative;display:flex;width:100%;touch-action:manipulation}
.sa__stage>[data-stream]{position:relative;flex:1;min-width:0}
/* A live stream not on air has no video, hence no height for its notice. */
.sa__stage>[data-stream]:not(:has(video)){aspect-ratio:16/9;background:#000}
.sa__stage video{display:block;width:100%;height:auto}
/* A fixed shape: the stage fills it, flex stretches the stream boxes, and each
   video is fitted inside its box. */
.sa--ratio .sa__stage{height:100%}
.sa--ratio .sa__stage>[data-stream]{min-height:0}
.sa--ratio .sa__stage video{height:100%;object-fit:contain}

/* --- poster --- */
.sa__poster{
  position:absolute;inset:0;z-index:var(--sa-z-poster);
  display:flex;align-items:center;justify-content:center;
  background:var(--sa-color-bg) center/cover no-repeat;
}
.sa__poster[hidden]{display:none}
.sa--with-poster{aspect-ratio:16/9}
button.sa__poster-play{
  width:4.5rem;height:4.5rem;border-radius:50%;
  display:inline-flex;align-items:center;justify-content:center;
  border:0;background:rgba(0,0,0,.55);color:var(--sa-color-control);
  cursor:pointer;transition:background var(--sa-transition),transform var(--sa-transition);
}
button.sa__poster-play:hover:not([disabled]){background:rgba(0,0,0,.75);transform:scale(1.06)}
button.sa__poster-play:focus-visible{outline:3px solid var(--sa-color-focus);outline-offset:3px;box-shadow:0 0 0 8px #16181d}
button.sa__poster-play svg{width:45%;height:45%;fill:currentColor;pointer-events:none}
.sa__poster-play{position:relative}
.sa__poster--loading button{cursor:progress;background:rgba(0,0,0,.72)}
.sa__poster--loading button svg{opacity:.55}
/* A ring turning inside the button: a click that is loading must not look
   ignored. Inside the dark disc, not round it, so a light poster cannot wash
   it out (WCAG 1.4.11). */
.sa__poster--loading button::after{
  content:"";position:absolute;inset:5px;border-radius:50%;
  border:3px solid rgba(255,255,255,.22);border-top-color:var(--sa-color-control);
  animation:sa-spin .9s linear infinite;
}
@keyframes sa-pulse{50%{opacity:.35}}
/* Hidden, not transparent: the keyboard would go through controls nobody sees. */
.sa--with-poster .sa__bar{visibility:hidden}

/* Audio only: the poster becomes a backdrop below the bar, or it would cover it. */
.sa__poster--backdrop{z-index:0;pointer-events:none}
.sa--audio-only .sa__stage{display:none}
.sa--audio-only{aspect-ratio:16/9}
.sa--audio-only.sa--no-poster{aspect-ratio:auto;min-height:5.5rem}
.sa--audio-only.sa--no-poster .sa__bar{background:#000}

/* --- control bar --- */
.sa__bar{
  position:absolute;left:0;right:0;bottom:0;
  display:flex;flex-direction:column;gap:.25rem;
  padding:2.5rem .6rem .5rem;
  z-index:var(--sa-z-bar);
  background:var(--sa-gradient);
  transition:opacity var(--sa-transition),transform var(--sa-transition);
}
.sa--inactive .sa__bar{opacity:0;transform:translateY(.5rem);pointer-events:none}
/* Never hide the bar with focus inside it. */
.sa__bar:focus-within{opacity:1!important;transform:none!important;pointer-events:auto!important}
.sa__row{display:flex;align-items:center;gap:.15rem}

button.sa__btn{
  flex:0 0 auto;
  width:var(--sa-control-size);height:var(--sa-control-size);
  display:inline-flex;align-items:center;justify-content:center;
  padding:0;border:0;border-radius:var(--sa-radius);
  background:transparent;color:var(--sa-color-control);
  cursor:pointer;transition:background var(--sa-transition);
}
button.sa__btn:hover{background:rgba(255,255,255,.16)}
button.sa__btn:focus-visible{outline:3px solid var(--sa-color-focus);outline-offset:-3px}
button.sa__btn svg{width:60%;height:60%;fill:currentColor;pointer-events:none}
/* A soft shadow keeps the icons legible over a white slide or a bright frame. */
button.sa__btn svg,button.sa__skip svg{filter:drop-shadow(0 1px 1.5px rgba(0,0,0,.55))}
button.sa__btn[disabled]{opacity:.4;cursor:default}

.sa__time{
  font-size:.8125rem;font-variant-numeric:tabular-nums;
  color:var(--sa-color-control-dim);padding:0 .5rem;white-space:nowrap;
}
.sa__spacer{flex:1 1 auto}
.sa__segment{
  flex:0 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;
  font-size:.8125rem;color:var(--sa-color-control);
}
.sa__segment:empty{display:none}

/* --- segment marks --- */
.sa__row--progress{position:relative}
.sa__marks{
  position:absolute;left:0;right:0;top:50%;height:var(--sa-bar-height-active);
  transform:translateY(-50%);pointer-events:none;
}
.sa__mark{position:absolute;top:0;bottom:0;width:3px;margin-left:-1.5px;background:rgba(0,0,0,.7)}
.sa__tip{
  /* Right where the slider's own room ends: the pointer reaches the label without
     closing it, and the label takes no clicks meant for the bar. */
  position:absolute;bottom:calc(100% + 14px);transform:translateX(-50%);
  padding:.25rem .55rem;border-radius:4px;
  background:rgba(20,22,26,.94);color:var(--sa-color-control);
  font-size:.78rem;white-space:nowrap;
}
.sa__thumb{
  display:block;margin:0 auto .3rem;border-radius:3px;
  background:#000 no-repeat;
}
/* A whole image per point, of unknown size: fitted into a 16:9 box. */
.sa__thumb--whole{width:10rem;height:5.625rem;background-size:contain;background-position:center}
.sa__tip span:last-child{display:block;text-align:center}
.sa__plugins{display:inline-flex;align-items:center}

/* --- sliders: native range inputs keep keyboard, touch and announcements ---
   The dot is always there: the colours before and after it are too alike to
   show the position by themselves. */
.sa__range{
  -webkit-appearance:none;appearance:none;
  width:100%;
  margin:0;padding:0;background:transparent;cursor:pointer;
}
/* A finger needs more than the line: a taller slider, mostly upwards, away from
   the buttons, with the line lowered to where it was. */
.sa__range{height:24px}
.sa__row--progress .sa__range{--sa-lowered:5px;margin:-14px 0 -4px}
.sa__range::-webkit-slider-runnable-track{
  height:var(--sa-bar-height);border-radius:99px;
  transform:translateY(var(--sa-lowered,0));
  background:linear-gradient(to right,
    var(--sa-color-accent) var(--sa-progress,0%),
    var(--sa-color-bar-buffer) var(--sa-progress,0%),
    var(--sa-color-bar-buffer) var(--sa-buffered,0%),
    var(--sa-color-bar-bg) var(--sa-buffered,0%));
  transition:height var(--sa-transition);
}
.sa__range::-moz-range-track{
  height:var(--sa-bar-height);border-radius:99px;
  transform:translateY(var(--sa-lowered,0));
  background:linear-gradient(to right,
    var(--sa-color-accent) var(--sa-progress,0%),
    var(--sa-color-bar-buffer) var(--sa-progress,0%),
    var(--sa-color-bar-buffer) var(--sa-buffered,0%),
    var(--sa-color-bar-bg) var(--sa-buffered,0%));
}
.sa__range::-webkit-slider-thumb{
  -webkit-appearance:none;appearance:none;
  width:13px;height:13px;border-radius:50%;border:0;
  background:var(--sa-color-accent);
  margin-top:calc((var(--sa-bar-height) - 13px) / 2);
  transform:scale(.7);transition:transform var(--sa-transition);
}
.sa__range::-moz-range-thumb{
  width:13px;height:13px;border-radius:50%;border:0;
  background:var(--sa-color-accent);
  transform:translateY(var(--sa-lowered,0)) scale(.7);transition:transform var(--sa-transition);
}
.sa__range:hover::-webkit-slider-thumb,
.sa__range:focus-visible::-webkit-slider-thumb{transform:scale(1)}
.sa__range:hover::-moz-range-thumb,
.sa__range:focus-visible::-moz-range-thumb{transform:translateY(var(--sa-lowered,0)) scale(1)}
.sa__range:hover::-webkit-slider-runnable-track{height:var(--sa-bar-height-active)}
.sa__range:focus-visible{outline:3px solid var(--sa-color-focus);outline-offset:-5px;border-radius:2px}
@supports selector(:has(a)){
  .sa__row--progress .sa__range:focus-visible{outline:0}
  .sa__row--progress:has(.sa__range:focus-visible){outline:3px solid var(--sa-color-focus);outline-offset:4px;border-radius:2px}
}

.sa__volume{display:flex;align-items:center}
.sa__volume .sa__range{width:0;opacity:0;transition:width var(--sa-transition),opacity var(--sa-transition)}
.sa__volume:hover .sa__range,
.sa__volume:focus-within .sa__range{width:5rem;opacity:1;margin:0 .5rem 0 .25rem}

/* --- overlays --- */
.sa__overlay{position:absolute;z-index:var(--sa-z-overlay);pointer-events:none}
.sa__overlay--fill{inset:0}
/* Above the bar and the poster, and it takes clicks: an activity, not a layer. */
.sa__overlay--interactive{inset:0;z-index:var(--sa-z-alert);pointer-events:auto}
.sa__overlay--center{inset:0;display:flex;align-items:center;justify-content:center}
.sa__overlay--captions{
  left:0;right:0;bottom:1.5rem;
  display:flex;flex-direction:column;align-items:center;gap:.25rem;
  padding:0 5%;text-align:center;
  transition:bottom var(--sa-transition);
}
.sa:not(.sa--inactive) .sa__overlay--captions{bottom:5.25rem}
/* Over the bar's shade, which dimmed their last line; under its thumbnails. */
.sa__overlay--captions{z-index:var(--sa-z-poster)}
.sa:has(.sa__tip:not([hidden])) .sa__overlay--captions{z-index:var(--sa-z-overlay)}

/* Caption styling: the API to replace the native caption preferences we lose. */
.sa__cue{
  --sa-cue-size:clamp(.95rem,2.6cqw,1.6rem);
  display:inline-block;max-width:100%;
  background:var(--sa-cue-bg,rgba(0,0,0,.78));
  color:var(--sa-cue-color,#fff);
  /* Capped by the player's width: 200 % in a phone-sized player ran off its top. */
  font-size:min(calc(var(--sa-cue-size) * var(--sa-cue-scale,1)), 8cqw);
  font-family:var(--sa-cue-font,inherit);
  font-variant:var(--sa-cue-variant,normal);
  text-shadow:var(--sa-cue-edge,none);
  line-height:1.35;padding:.15em .5em;border-radius:3px;
  text-wrap:balance;
}
.sa__cue b,.sa__cue strong{font-weight:700}
.sa__cue i,.sa__cue em{font-style:italic}

/* --- loading and error --- */
.sa__loading{
  position:absolute;inset:0;z-index:var(--sa-z-overlay);
  display:flex;align-items:center;justify-content:center;pointer-events:none;
  /* A short wait shows nothing: a spinner flashing on every seek is noise. */
  animation:sa-appear .2s .4s both;
}
.sa__spinner{
  width:3.5rem;height:3.5rem;border-radius:50%;
  border:.3rem solid rgba(255,255,255,.25);border-top-color:var(--sa-color-control);
  animation:sa-spin .9s linear infinite;
}
@keyframes sa-appear{from{opacity:0}to{opacity:1}}
@keyframes sa-spin{to{transform:rotate(360deg)}}
.sa__error{
  position:absolute;inset:0;z-index:var(--sa-z-alert);
  display:flex;align-items:center;justify-content:center;
  padding:1rem;pointer-events:none;
}
.sa__error-box{
  display:flex;flex-direction:column;align-items:center;gap:.8rem;
  max-width:min(26rem,90%);padding:1rem 1.25rem;border-radius:var(--sa-radius);
  background:rgba(0,0,0,.82);text-align:center;pointer-events:auto;
}
.sa__error-text{margin:0;font-size:clamp(.9rem,2.4cqw,1.1rem);line-height:1.4}
button.sa__error-retry{
  padding:.55rem 1.1rem;min-height:2.5rem;border:0;border-radius:var(--sa-radius);
  background:var(--sa-color-control);color:#000;
  font:inherit;font-size:.9375rem;font-weight:600;cursor:pointer;
}
button.sa__error-retry:focus-visible{outline:3px solid var(--sa-color-focus);outline-offset:2px}

/* --- a video the others go on without --- */
.sa__missing{
  position:absolute;inset:0;container-type:size;
  display:flex;flex-direction:column;align-items:center;justify-content:center;gap:.6rem;
  padding:.25rem;background:#16181d;text-align:center;line-height:1.3;
  font-size:clamp(.75rem,2cqw,1rem);
}
.sa__missing p{margin:0}
.sa__missing button.sa__error-retry{min-height:2rem;padding:.35rem .8rem;font-size:inherit}
.sa__missing button[aria-disabled="true"]{opacity:.5;cursor:default}
/* The small video or the interpreter: one line, so that the button fits, and
   at the top, as the bar's shade reaches over the bottom and takes the click. */
@container (max-width:14rem) or (max-height:8rem){
  .sa__missing p{max-width:100%;font-size:.75rem;line-height:1.2}
  .sa__missing p:not(:last-child){overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
  .sa__missing button.sa__error-retry{
    min-height:1.5rem;margin:-.5rem 0 auto;padding:0 .6rem;font-size:.75rem;white-space:nowrap;
  }
}

/* --- short notices from plugins --- */
.sa__notice{
  position:absolute;top:.75rem;left:.75rem;margin:0;
  padding:.45rem .8rem;border-radius:var(--sa-radius);
  background:rgba(0,0,0,.72);font-size:.875rem;line-height:1.3;
  animation:sa-notice 5s ease-out both;
}
@keyframes sa-notice{0%{opacity:0}6%,85%{opacity:1}100%{opacity:0}}

/* --- double-tap seek --- */
.sa__seek-hint{
  position:absolute;top:50%;z-index:var(--sa-z-overlay);
  padding:.55rem 1rem;border-radius:99px;
  background:rgba(0,0,0,.62);font-size:1rem;font-weight:600;
  font-variant-numeric:tabular-nums;pointer-events:none;
  transform:translateY(-50%);animation:sa-hint .7s ease-out both;
}
.sa__seek-hint[data-side="back"]{left:12%}
.sa__seek-hint[data-side="forward"]{right:12%}
@keyframes sa-hint{0%{opacity:0}15%,70%{opacity:1}100%{opacity:0}}

/* --- live waiting notice --- */
.sa__waiting{
  position:absolute;inset:0;z-index:var(--sa-z-overlay);
  display:flex;align-items:center;justify-content:center;
  background:#000 center/cover no-repeat;
  padding:1rem;text-align:center;
}
.sa__waiting-text{
  margin:0;padding:.5em .9em;border-radius:var(--sa-radius);
  background:rgba(0,0,0,.72);font-size:clamp(.85rem,2.4cqw,1.1rem);
  max-width:90%;
}
.sa__stage>[data-stream]{position:relative}

button.sa__live{
  display:inline-flex;align-items:center;gap:.4rem;
  width:auto;height:auto;
  font:inherit;font-size:.7rem;font-weight:700;letter-spacing:.06em;
  padding:.3rem .55rem;margin-left:.4rem;border:0;border-radius:3px;
  background:#c8102e;color:#fff;cursor:default;
}
button.sa__live::before{
  content:'';width:.45rem;height:.45rem;border-radius:50%;background:#fff;
}
/* Behind the edge: from indicator to action. */
button.sa__live--behind{
  background:rgba(255,255,255,.2);cursor:pointer;opacity:1;
}
button.sa__live--behind::before{background:var(--sa-color-control-dim)}
button.sa__live--behind:hover{background:rgba(255,255,255,.32)}
button.sa__live:focus-visible{outline:3px solid var(--sa-color-focus);outline-offset:2px}

/* --- settings menu --- */
.sa__menu-anchor{position:relative;display:inline-flex}
.sa__menu{
  /* In the player (see SettingsMenu#place), never wider than it. */
  position:absolute;right:.5rem;z-index:var(--sa-z-alert);
  min-width:min(12rem,calc(100% - 1rem));max-width:min(18rem,calc(100% - 1rem));
  overflow-y:auto;
  background:rgba(20,22,26,.96);border-radius:var(--sa-radius);
  box-shadow:0 8px 28px rgba(0,0,0,.5);
  padding:.3rem;font-size:.875rem;
}
.sa__menu--sheet{top:.5rem;bottom:.5rem}
.sa__menu [role="menu"]{display:flex;flex-direction:column}
.sa__menu button{
  display:flex;align-items:center;gap:.5rem;
  width:100%;padding:.6rem .7rem;min-height:2.5rem;
  border:0;border-radius:calc(var(--sa-radius) - 2px);
  background:transparent;color:var(--sa-color-control);
  font:inherit;text-align:left;cursor:pointer;
}
.sa__menu button:hover{background:rgba(255,255,255,.12)}
.sa__menu button:focus-visible{outline:3px solid var(--sa-color-focus);outline-offset:-3px}
.sa__menu-item--parent{justify-content:space-between}
.sa__menu-value{
  display:inline-flex;align-items:center;gap:.15rem;flex-shrink:0;
  color:var(--sa-color-control-dim);
  white-space:nowrap;
}
/* A long label wraps instead of running out of a narrow menu. */
.sa__menu-item--parent>span:first-child{min-width:0;overflow-wrap:anywhere}
.sa__menu-chevron{font-size:1.15em;line-height:1}
.sa__menu-tick{width:1rem;flex:0 0 1rem;color:var(--sa-color-accent)}
.sa__menu-back{
  border-bottom:1px solid rgba(255,255,255,.14)!important;
  border-radius:0!important;margin-bottom:.2rem;font-weight:600;
}

/* --- stream layouts, from the data-role on each stream box --- */
.sa--layout-presenter .sa__stage>[data-role="presentation"],
.sa--layout-presentation .sa__stage>[data-role="presenter"]{display:none}

.sa--layout-pip .sa__stage{position:relative;display:block}
.sa--layout-pip .sa__stage>[data-role="presentation"]{width:100%}
.sa--layout-pip .sa__stage>[data-role="presenter"]{
  position:absolute;right:1rem;bottom:7rem;width:28%;min-width:min(8rem,40%);
  transition:bottom var(--sa-transition);
  border-radius:var(--sa-radius);overflow:hidden;
  box-shadow:0 4px 16px rgba(0,0,0,.6);z-index:var(--sa-z-pip);
}

.sa--inactive.sa--layout-pip .sa__stage>[data-role="presenter"]{bottom:1rem}
.sa--layout-pip[data-pip-corner^="top"] .sa__stage>[data-role="presenter"]{top:1rem;bottom:auto}
.sa--layout-pip[data-pip-corner$="left"] .sa__stage>[data-role="presenter"]{left:1rem;right:auto}

/* --- sign language interpreter ---
   Over the picture in a corner, never laid out beside it, and big enough to
   read the signs. Bottom right unless the plugin says otherwise; above the
   bar while it shows. */
.sa{--sa-interpreter-width:28%}
.sa__stage>[data-role="interpreter"]{
  position:absolute;right:1rem;bottom:7rem;z-index:var(--sa-z-pip);
  flex:none;width:var(--sa-interpreter-width);min-width:min(7.5rem,45%);
  border-radius:var(--sa-radius);overflow:hidden;
  box-shadow:0 4px 16px rgba(0,0,0,.6);
  transition:bottom var(--sa-transition);
}
.sa--inactive .sa__stage>[data-role="interpreter"]{bottom:1rem}
.sa[data-interpreter-corner^="top"] .sa__stage>[data-role="interpreter"]{top:1rem;bottom:auto}
.sa[data-interpreter-corner$="left"] .sa__stage>[data-role="interpreter"]{left:1rem;right:auto}
/* Hidden, not removed: it keeps in step and comes back without a seek. */
.sa[data-interpreter="off"] .sa__stage>[data-role="interpreter"]{visibility:hidden}
/* The two never share a corner: picture in picture's speaker moves across.
   Without the plugin the interpreter says no corner: it is bottom right. */
.sa--layout-pip:has(.sa__stage>[data-role="interpreter"]):not([data-interpreter="off"])[data-pip-corner="bottom-right"]:not([data-interpreter-corner$="left"]):not([data-interpreter-corner^="top"]) .sa__stage>[data-role="presenter"],
.sa--layout-pip:has(.sa__stage>[data-role="interpreter"]):not([data-interpreter="off"])[data-pip-corner="top-right"][data-interpreter-corner="top-right"] .sa__stage>[data-role="presenter"]{right:auto;left:1rem}
.sa--layout-pip:has(.sa__stage>[data-role="interpreter"]):not([data-interpreter="off"])[data-pip-corner="bottom-left"][data-interpreter-corner="bottom-left"] .sa__stage>[data-role="presenter"],
.sa--layout-pip:has(.sa__stage>[data-role="interpreter"]):not([data-interpreter="off"])[data-pip-corner="top-left"][data-interpreter-corner="top-left"] .sa__stage>[data-role="presenter"]{left:auto;right:1rem}
/* Captions leave it room: whoever needs the interpreter often reads the captions too. */
.sa:has(.sa__stage>[data-role="interpreter"]):not([data-interpreter="off"]):not([data-interpreter-corner^="top"]) .sa__overlay--captions{
  padding-right:calc(var(--sa-interpreter-width) + 2rem);
}
.sa[data-interpreter-corner="bottom-left"]:has(.sa__stage>[data-role="interpreter"]):not([data-interpreter="off"]) .sa__overlay--captions{
  padding-right:5%;padding-left:calc(var(--sa-interpreter-width) + 2rem);
}

/* By the player's width, not the window's: a player in a narrow column of a
   wide page must adapt too. */
@container (max-width:640px){
  .sa--layout-side-by-side .sa__stage{flex-direction:column}
  /* Lower, or the small video would be halfway up, or out of the top. */
  .sa--layout-pip .sa__stage>[data-role="presenter"],.sa__stage>[data-role="interpreter"]{bottom:5.75rem}
}

/* --- narrow players ---
   Every control stays reachable and inside the box: what goes first is what
   is said elsewhere (the slider speaks the time and chapter, the arrow keys
   set the volume), never a control. */
@container (max-width:480px){
  .sa__bar{--sa-control-size:2.25rem;padding:2rem .4rem .35rem}
  /* Just above the compact controls: the full bar's offset left a short
     player no room for a caption. */
  .sa:not(.sa--inactive) .sa__overlay--captions{bottom:3.4rem}
  .sa--layout-pip .sa__stage>[data-role="presenter"],.sa__stage>[data-role="interpreter"]{bottom:3.9rem}
  /* Too short for the small video and the interpreter one above the other. */
  .sa--layout-pip:has(.sa__stage>[data-role="interpreter"]):not([data-interpreter="off"])[data-pip-corner$="right"]:not([data-interpreter-corner$="left"]) .sa__stage>[data-role="presenter"]{right:auto;left:1rem}
  .sa--layout-pip:has(.sa__stage>[data-role="interpreter"]):not([data-interpreter="off"])[data-pip-corner$="left"][data-interpreter-corner$="left"] .sa__stage>[data-role="presenter"]{left:auto;right:1rem}
  .sa__cue{--sa-cue-size:clamp(.8rem,4.5cqw,.95rem)}
  .sa__volume .sa__range{display:none}
  .sa__segment{display:none}
  .sa__time{padding:0 .3rem}
}
@container (max-width:360px){
  .sa__time-total{display:none}
}
@container (max-width:250px){
  .sa__time{display:none}
}

/* --- intro and outro ---
   Over the content, shown by data-phase alone. Transparent, not display:none,
   so the waiting piece keeps decoding (see docs/browser-quirks.md#first-frame-latency). */
.sa__stage>[data-bumper]{
  position:absolute;inset:0;z-index:var(--sa-z-pip);
  background:#000;opacity:0;pointer-events:none;
}
.sa__stage>[data-bumper] video{width:100%;height:100%;object-fit:contain}
.sa[data-phase="intro"] .sa__stage>[data-bumper="intro"],
.sa[data-phase="outro"] .sa__stage>[data-bumper="outro"]{opacity:1}
/* Audio only hides the stage; an intro with a picture still needs it. */
.sa--audio-only:is([data-phase="intro"],[data-phase="outro"]) .sa__stage{
  display:block;position:absolute;inset:0;
}

/* Skip intro: over the video, and it does not hide with the bar. */
button.sa__skip{
  position:absolute;right:0;bottom:5.25rem;z-index:var(--sa-z-bar);
  display:inline-flex;align-items:center;gap:.5rem;
  padding:.65rem .9rem .65rem 1.1rem;
  border:1px solid rgba(255,255,255,.35);border-right:0;
  border-radius:var(--sa-radius) 0 0 var(--sa-radius);
  background:rgba(0,0,0,.72);color:var(--sa-color-control);
  font:inherit;font-size:.9375rem;cursor:pointer;
  transition:bottom var(--sa-transition),background var(--sa-transition);
}
button.sa__skip:hover{background:rgba(0,0,0,.88)}
button.sa__skip:focus-visible{outline:3px solid var(--sa-color-focus);outline-offset:-3px}
button.sa__skip svg{width:1.25rem;height:1.25rem;fill:currentColor;pointer-events:none}
.sa--inactive button.sa__skip{bottom:1.5rem}

/* --- H5P activities, over the whole player --- */
.sa-h5p{
  position:absolute;inset:0;display:flex;flex-direction:column;
  background:rgba(10,12,16,.96);
}
.sa-h5p:focus{outline:none}
.sa-h5p__header{display:flex;flex-wrap:wrap;align-items:center;gap:.5rem .75rem;padding:.5rem .75rem}

button.sa-h5p__continue{
  padding:.5rem 1rem;min-height:2.5rem;border:0;border-radius:var(--sa-radius);
  background:var(--sa-color-control);color:#000;font:inherit;font-weight:600;cursor:pointer;
}
button.sa-h5p__continue:focus-visible{outline:3px solid var(--sa-color-focus);outline-offset:2px}
.sa-h5p__frame{flex:1;width:100%;border:0;background:#fff}

/* --- dialogs over the player --- */
.sa__dialog-layer{
  position:absolute;inset:0;z-index:var(--sa-z-alert);
  display:flex;align-items:center;justify-content:center;
  padding:.6rem;background:rgba(0,0,0,.6);
}
.sa__dialog{
  width:min(28rem,100%);max-height:100%;overflow-y:auto;
  padding:.9rem 1rem 1rem;border-radius:var(--sa-radius);
  background:rgba(20,22,26,.97);box-shadow:0 8px 28px rgba(0,0,0,.5);
  font-size:.875rem;line-height:1.4;
}
.sa__dialog-header{display:flex;align-items:center;gap:.75rem;margin-bottom:.6rem}
/* Every property set: the host page's h2 styles reach inside the player. */
.sa__dialog-title,.sa-h5p__title{
  margin:0;flex:1;font:600 1rem/1.3 var(--sa-font);
  text-transform:none;letter-spacing:normal;color:var(--sa-color-control);
}
button.sa__dialog-close{
  padding:.4rem .85rem;min-height:2.25rem;border:0;border-radius:var(--sa-radius);
  background:rgba(255,255,255,.14);color:var(--sa-color-control);font:inherit;cursor:pointer;
}
button.sa__dialog-close:hover{background:rgba(255,255,255,.24)}
button.sa__dialog-close:focus-visible{outline:3px solid var(--sa-color-focus);outline-offset:2px}
.sa__keys{width:100%;border-collapse:collapse}
.sa__keys th{text-align:left;font-weight:600;color:var(--sa-color-control-dim);font-size:.75rem;
  text-transform:uppercase;letter-spacing:.05em;padding:0 .4rem .35rem}
.sa__keys td{padding:.4rem;border-top:1px solid rgba(255,255,255,.1);vertical-align:top}
.sa__keys td:first-child{white-space:nowrap}
.sa__keys kbd{
  display:inline-block;min-width:1.6em;padding:.1em .45em;border-radius:4px;text-align:center;
  background:rgba(255,255,255,.14);font:inherit;font-weight:600;
}

/* --- panels below the player ---
   Outside .sa, on the host page: colours inherit from it, light or dark. */
.sa-panel{
  margin-top:.5rem;border:1px solid rgba(127,127,127,.4);border-radius:6px;
  font-family:system-ui,-apple-system,sans-serif;color:inherit;
}
.sa-panel[hidden]{display:none}
.sa-transcript__header{
  display:flex;flex-wrap:wrap;align-items:center;gap:.5rem;
  padding:.5rem .75rem;border-bottom:1px solid rgba(127,127,127,.3);
}
.sa-transcript__title{margin:0;flex:1;font-size:1rem;font-weight:600}
.sa-transcript__header select{font:inherit;padding:.2rem .4rem}
.sa-transcript__list{
  position:relative;list-style:none;margin:0;padding:.25rem;
  max-height:18rem;overflow-y:auto;
}
.sa-transcript__cue{
  display:flex;gap:.75rem;width:100%;padding:.4rem .5rem;
  border:0;border-radius:4px;background:transparent;color:inherit;
  font:inherit;line-height:1.4;text-align:left;cursor:pointer;
}
.sa-transcript__cue:hover{background:rgba(127,127,127,.15)}
/* The text's colour: this one sits on the page, light or dark. */
.sa-transcript__cue:focus-visible{outline:3px solid currentColor;outline-offset:-3px}
/* Not colour alone: the current phrase is also bold. */
.sa-transcript__cue[aria-current="true"]{background:rgba(106,169,255,.25);font-weight:600}
.sa-transcript__time{flex:0 0 auto;font-variant-numeric:tabular-nums;opacity:.8}
.sa-transcript__status{margin:0;padding:.75rem}

/* --- accessibility --- */
.sa__sr{
  position:absolute;width:1px;height:1px;padding:0;margin:-1px;
  overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap;border:0;
}

@media (prefers-reduced-motion:reduce){
  .sa *,.sa *::before,.sa *::after{transition-duration:.01ms!important}
  .sa__spinner,.sa__poster--loading button::after{animation:sa-pulse 1.6s ease-in-out infinite}
}
/* Forced colours drop translucent backgrounds: borders keep controls visible. */
@media (forced-colors:active){
  button.sa__btn,button.sa__skip,button.sa__error-retry,button.sa__dialog-close{border:1px solid ButtonText}
  .sa__dialog{border:1px solid CanvasText}
  .sa__error-box{border:1px solid CanvasText}
  .sa__bar{background:Canvas}
  /* Gradients are dropped too: the line, what has played and the dot, in the
     system's own colours. */
  .sa__range,.sa__mark{forced-color-adjust:none}
  .sa__range::-webkit-slider-runnable-track{
    box-sizing:border-box;height:var(--sa-bar-height-active);border:1px solid CanvasText;
    background:linear-gradient(to right,Highlight var(--sa-progress,0%),Canvas var(--sa-progress,0%));
  }
  .sa__range::-moz-range-track{
    box-sizing:border-box;height:var(--sa-bar-height-active);border:1px solid CanvasText;
    background:linear-gradient(to right,Highlight var(--sa-progress,0%),Canvas var(--sa-progress,0%));
  }
  .sa__range::-webkit-slider-thumb{background:CanvasText;margin-top:calc((var(--sa-bar-height-active) - 15px) / 2)}
  .sa__range::-moz-range-thumb{background:CanvasText}
  .sa__range:focus-visible{outline-color:Highlight}
  .sa__mark{background:CanvasText}
}
`;

let injected = false;

/** Adds the styles once per document. */
export function injectStyles(doc: Document = document): void {
  if (injected || doc.getElementById('sweetamp-styles')) return;
  const style = doc.createElement('style');
  style.id = 'sweetamp-styles';
  style.textContent = CSS;
  doc.head.appendChild(style);
  injected = true;
}
