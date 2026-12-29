// ボタンの data-icon に対応する SVG パス。文字のお手本は alphabet.js で定義する。
const icons = {
  help: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0 M9 9a3 3 0 1 1 4 3q-1 .5-1 2 M12 17v.1',
  pen: 'M3 21L6 9 15 4 20 9 15 18Z M3 21L11 13 M17 2L22 7 M12 12h.1',
  edit: 'M4 20l1-5L17 3q1-1 2 0l2 2q1 1 0 2L9 19z M15 5l4 4 M13 21h8',
  reset: 'M3 4v6h6 M3 10a9 9 0 1 1 1 7',
  loop: 'M16 2l4 4-4 4 M20 6H8Q3 6 3 12 M8 22l-4-4 4-4 M4 18h12q5 0 5-6',
  undo: 'M9 5l-6 6 6 6 M3 11h11q7 0 7 8',
  erase: 'M10 20H7L2 15 15 2l7 7-11 11H21 M8 9l8 8',
  play: 'M6 4L20 12 6 20Z',
  pause: 'M6 4h4v16H6z M15 4h4v16h-4z'
};

function icon(name) {
  let fill = 'none';
  if (name === 'play' || name === 'pause') {
    fill = 'currentColor';
  }
  return `<svg aria-hidden="true" viewBox="0 0 24 24"><path d="${icons[name]}" fill="${fill}"/></svg>`;
}

// data-icon="help" なら icons.help の図形を要素の先頭に入れる。
for (const element of document.querySelectorAll('[data-icon]')) {
  const name = element.dataset.icon;
  element.insertAdjacentHTML('afterbegin', icon(name));
}
