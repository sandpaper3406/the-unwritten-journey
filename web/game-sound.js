// Use one media element so a tap authorizes the loop and every subsequent cue.
let player;
let enabled = false;
let loopPosition = 0;
let playbackId = 0;
let pendingPlay;
let onPlaybackChange;

export function observeGameSound(callback) {
  onPlaybackChange = callback;
}

function getPlayer() {
  if (player) return player;
  player = document.createElement('audio');
  player.hidden = true;
  player.preload = 'none';
  document.body.append(player);
  player.addEventListener('playing', () => onPlaybackChange?.());
  player.addEventListener('pause', () => onPlaybackChange?.());
  player.addEventListener('error', () => {
    if (enabled) playbackFailed(playbackId);
  });
  player.addEventListener('ended', () => {
    if (enabled && !player.loop) playClip('riddle-loop').catch(() => {});
  });
  return player;
}

function playbackFailed(id) {
  if (id !== playbackId || !enabled) return;
  stopSound();
  onPlaybackChange?.('Game audio couldn’t play. Tap the sound button to try again.');
}

function playClip(name) {
  const media = getPlayer();
  const id = ++playbackId;
  if (media.loop && Number.isFinite(media.currentTime)) loopPosition = media.currentTime;
  media.loop = name === 'riddle-loop';
  media.src = './audio/' + name + '.m4a';
  if (media.loop && loopPosition > 0) media.currentTime = loopPosition;
  pendingPlay = media.play().catch(error => {
    playbackFailed(id);
    throw error;
  });
  return pendingPlay;
}

export function soundRunning() {
  return Boolean(enabled && player && !player.paused && !player.ended && !player.error &&
    player.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA);
}

export function startSound(check = false) {
  if (enabled && player && !player.paused && !player.error) return pendingPlay;
  enabled = true;
  return playClip(check ? 'check' : 'riddle-loop');
}

export function stopSound() {
  enabled = false;
  playbackId++;
  player?.pause();
}

export function chime(name) {
  if (soundRunning()) playClip(name).catch(() => {});
}
