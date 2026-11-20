import { frameAt, nextIndex } from './replay-state.js';

const replay = await fetch('./sample-replay.json').then(response => response.json());
let index = 0;
let playing = false;

const elements = {
  tick: document.querySelector('[data-tick]'),
  agents: document.querySelector('[data-agents]'),
  events: document.querySelector('[data-events]'),
  play: document.querySelector('[data-play]'),
  step: document.querySelector('[data-step]'),
  reset: document.querySelector('[data-reset]'),
};

function render() {
  const frame = frameAt(replay, index);
  elements.tick.textContent = `Tick ${frame.tick}`;
  elements.agents.replaceChildren(...frame.agents.map(agent => {
    const item = document.createElement('li');
    item.innerHTML = `<strong>${agent.name}</strong><span>${agent.activity}</span><em>${agent.status}</em>`;
    return item;
  }));
  elements.events.replaceChildren(...frame.events.map(event => {
    const item = document.createElement('li');
    item.textContent = event;
    return item;
  }));
}

elements.play.addEventListener('click', () => {
  playing = !playing;
  elements.play.textContent = playing ? 'Pause' : 'Play';
  if (playing) playNext();
});
elements.step.addEventListener('click', () => {
  index = nextIndex(replay, index);
  render();
});
elements.reset.addEventListener('click', () => {
  playing = false;
  elements.play.textContent = 'Play';
  index = 0;
  render();
});

function playNext() {
  if (!playing || index >= replay.frames.length - 1) {
    playing = false;
    elements.play.textContent = 'Play';
    return;
  }
  index = nextIndex(replay, index);
  render();
  window.setTimeout(playNext, 650);
}

render();
