// 1. HTML の部品を取得する。スクリプトは index.html の末尾で読み込む。
const wordInput = document.getElementById('word');
const demo = document.getElementById('demo');
const practice = document.getElementById('practice');
const pad = document.getElementById('pad');
const playButton = document.getElementById('play');
const seekBar = document.getElementById('seek');
const loopButton = document.getElementById('loop');
const traceCheckbox = document.getElementById('trace');
const undoButton = document.getElementById('undo');
const clearButton = document.getElementById('clear');
const examples = document.getElementById('examples');
const helpDialog = document.getElementById('help');
const demoStage = demo.parentElement.parentElement;

// 2. 関数の間で共有する状態。位置は 0 が先頭、1 が書き終わり。
let currentWord = '';
let parts = [];
let totalDistance = 0;
let position = 1;
let running = false;
let lastTime = 0;
let frameId;
let scale = 1;
let originX = 0;
let originY = 0;
let activeStroke = null;

// 3. 文字の配置と書き順を分ける。to は t の主線、o、t の横棒の順。
function strokeOrder(word) {
  const ordered = [];
  const marks = [];
  let x = 0;
  let index = 0;

  for (const character of word) {
    if (/[A-Z]/.test(character)) {
      // 大文字の直前で、それまで保留していた点や横棒を描く。
      for (const mark of marks) {
        ordered.push(mark);
      }
      marks.length = 0;
    }

    const letter = letters[character];
    const advance = letter[0];
    const paths = letter.slice(1);
    index += 1;

    for (let j = 0; j < paths.length; j += 1) {
      const stroke = {
        c: character,
        d: paths[j],
        j: j,
        x: x,
        index: index,
        advance: advance
      };

      const isExtraStroke = j > 0;
      const writeLater = 'ijtx'.includes(character);
      if (isExtraStroke && writeLater) {
        marks.push(stroke);
      } else {
        ordered.push(stroke);
      }
    }
    x += advance;
  }
  return ordered.concat(marks);
}

// 4. 罫線と文字の表示位置を準備する。
function createGuidelines(width, height, stageWidth) {
  let lines = '';
  for (const y of [8, 44, 80, 116]) {
    const screenY = originY + y * scale;
    let color = '#c6d4df';
    let thickness = 1;
    let dash = 'none';
    if (y === 80) {
      color = '#90a7ba';
      thickness = 1.4;
    }
    if (y === 44) {
      dash = '7 6';
    }
    lines += `<path stroke="${color}" stroke-width="${thickness}"`;
    lines += ` stroke-dasharray="${dash}" d="M0 ${screenY}H${width}"/>`;
  }

  let margin = 49;
  if (stageWidth < 600) {
    margin = 22;
  }
  lines += `<path stroke="#e9bdbb" d="M${margin} 0v${height}"/>`;
  return lines;
}

function render() {
  const width = demoStage.clientWidth;
  const height = demo.clientHeight;
  let wordWidth = 0;
  for (const character of currentWord) {
    wordWidth += letters[character][0];
  }

  const horizontalScale = (width - 105) / (wordWidth + 35);
  scale = Math.min(height / 129, Math.max(1, horizontalScale));
  const sheetWidth = Math.max(width, Math.ceil((wordWidth + 35) * scale + 105));
  originX = (sheetWidth - wordWidth * scale) / 2 - 12 * scale;
  originY = (height - 124 * scale) / 2;
  const lines = createGuidelines(sheetWidth, height, width);
  for (const sheet of [demo, practice]) {
    sheet.parentElement.style.width = sheetWidth + 'px';
    sheet.innerHTML = lines;
  }

  // 基線 y=80 を固定し、上ほど右に傾ける。24.8 は 0.31 × 80。
  const transform = `translate(${originX} ${originY}) scale(${scale}) matrix(1 0 -.31 1 24.8 0)`;
  const viewBox = [-originX / scale, -originY / scale, sheetWidth / scale, height / scale];
  pad.setAttribute('viewBox', viewBox.join(' '));
  const group = document.createElementNS(demo.namespaceURI, 'g');
  group.setAttribute('transform', transform);
  group.classList.add('model-strokes');
  demo.append(group);
  prepareStrokes(group);
  addGuides(group);
  demo.insertAdjacentHTML('beforeend', pen);
  paint();
}

// 5. 各画の始点・終点を調べ、移動を含む再生距離を計算する。
function prepareStrokes(group) {
  parts = [];
  totalDistance = 0;
  let entryY = 80;
  for (const stroke of strokeOrder(currentWord)) {
    const path = document.createElementNS(demo.namespaceURI, 'path');
    const main = stroke.j === 0;
    let commands = stroke.d;
    if (main && stroke.c === stroke.c.toLowerCase()) {
      commands = commands.replace(/^M0 80/, 'M0 ' + entryY);
    }
    path.setAttribute('d', commands);
    path.setAttribute('transform', `translate(${stroke.x} 0)`);
    group.append(path);
    const length = path.getTotalLength();
    const start = path.getPointAtLength(0);
    const end = path.getPointAtLength(length);

    // 追加の画は次の文字の開始位置に影響させない。
    if (main) {
      entryY = 80;
      if (Math.abs(end.x - stroke.advance) < 0.1) {
        entryY = end.y;
      }
    } else if (length < 3) {
      path.style.strokeWidth = 4;
    } else {
      path.style.strokeWidth = 2.5;
    }

    let lift = 0;
    if (parts.length > 0) {
      const previous = parts[parts.length - 1];
      const dx = previous.end.x + previous.x - start.x - stroke.x;
      const dy = previous.end.y - start.y;
      const gap = Math.hypot(dx, dy);
      if (gap > 0.2) {
        lift = Math.min(42, gap * 0.55);
      }
    }
    parts.push({
      path: path,
      index: stroke.index,
      x: stroke.x,
      length: length,
      from: totalDistance,
      lift: lift,
      end: end
    });
    totalDistance += length + lift;
  }
}

function addGuides(group) {
  const ghost = group.cloneNode(true);
  ghost.style.stroke = '#d5d9df';
  practice.append(ghost);
  updateGuideVisibility();
  const guide = ghost.cloneNode(true);
  guide.style.display = '';
  guide.style.stroke = '#efede8';
  demo.insertBefore(guide, group);
}

// 6. 同じ距離を使ってインクの長さとペン先の位置をそろえる。
function paint() {
  const progress = position * totalDistance;
  let penPlaced = false;
  for (let i = 0; i < parts.length; i += 1) {
    const part = parts[i];
    const local = progress - part.from;
    const distance = Math.max(0, Math.min(part.length, local - part.lift));
    if (distance === 0) {
      part.path.style.visibility = 'hidden';
    } else {
      part.path.style.visibility = 'visible';
    }
    if (distance >= part.length) {
      part.path.style.strokeDasharray = 'none';
    } else {
      part.path.style.strokeDasharray = distance + ' ' + (part.length + 1);
    }

    const inRange = local <= part.length + part.lift;
    const isLast = i === parts.length - 1;
    if (!penPlaced && (inRange || isLast)) {
      movePen(i, local, distance);
      penPlaced = true;
    }
  }
  seekBar.value = Math.round(position * 10000);
}

function movePen(i, local, distance) {
  const part = parts[i];
  const point = part.path.getPointAtLength(distance);
  let x = point.x + part.x;
  let y = point.y;
  const nib = document.getElementById('nib');
  nib.style.opacity = 1;
  if (local < part.lift && i > 0) {
    nib.style.opacity = 0.45;
    const previous = parts[i - 1];
    const ratio = local / part.lift;
    x = ratio * x + (1 - ratio) * (previous.x + previous.end.x);
    y = ratio * y + (1 - ratio) * previous.end.y;
    y -= 8 * Math.sin(Math.PI * ratio);
  }

  const penX = originX + scale * (x + 0.31 * (80 - y));
  const penY = originY + scale * y;
  nib.setAttribute('transform', `translate(${penX} ${penY}) scale(1.28)`);
  const rightLimit = demoStage.scrollLeft + demoStage.clientWidth - 85;
  const leftLimit = demoStage.scrollLeft + 45;
  if (penX > rightLimit || penX < leftLimit) {
    demoStage.scrollLeft = penX - demoStage.clientWidth * 0.45;
  }
  const character = currentWord[part.index - 1];
  document.getElementById('count').textContent = `${character}　${part.index} / ${currentWord.length}`;
}

// 7. 再生時間とボタンの表示を管理する。
function stop() {
  running = false;
  playButton.innerHTML = icon('play') + '再生';
}

function pause() {
  cancelAnimationFrame(frameId);
  stop();
}

function frame(now) {
  if (!running) {
    return;
  }
  // タブを切り替えてから戻ったときに、一気に先へ進むのを防ぐ。
  const elapsed = Math.min(now - lastTime, 70);
  const speed = Number(document.getElementById('speed').value);
  const step = elapsed * 0.135 * speed;
  position = Math.min(1, position + step / totalDistance);
  lastTime = now;
  paint();

  if (position === 1) {
    if (loopButton.ariaPressed === 'true') {
      position = 0;
    } else {
      stop();
      return;
    }
  }
  frameId = requestAnimationFrame(frame);
}

function togglePlayback() {
  if (running) {
    pause();
    return;
  }
  if (position === 1) {
    position = 0;
  }
  running = true;
  lastTime = performance.now();
  playButton.innerHTML = icon('pause') + '一時停止';
  frameId = requestAnimationFrame(frame);
}

function resetPlayback() {
  pause();
  position = 0;
  paint();
}

function seekPlayback() {
  pause();
  position = Number(seekBar.value) / 10000;
  paint();
}

function toggleLoop() {
  const enabled = loopButton.ariaPressed === 'true';
  loopButton.ariaPressed = String(!enabled);
}

function updateGuideVisibility() {
  const guide = practice.lastElementChild;
  if (traceCheckbox.checked) {
    guide.style.display = '';
  } else {
    guide.style.display = 'none';
  }
}

// 8. 練習欄ではペンを離すまでの1画を1つの SVG パスにする。
function updateDrawingButtons() {
  const empty = pad.childElementCount === 0;
  clearButton.disabled = empty;
  undoButton.disabled = empty;
}

function clearDrawing() {
  activeStroke = null;
  pad.replaceChildren();
  updateDrawingButtons();
}

function undoDrawing() {
  activeStroke = null;
  if (pad.lastElementChild) {
    pad.lastElementChild.remove();
  }
  updateDrawingButtons();
}

function point(event) {
  const screenPoint = new DOMPoint(event.clientX, event.clientY);
  const inverseMatrix = pad.getScreenCTM().inverse();
  const localPoint = screenPoint.matrixTransform(inverseMatrix);
  return localPoint.x.toFixed(2) + ' ' + localPoint.y.toFixed(2);
}

function startDrawing(event) {
  if (activeStroke || event.button !== 0) {
    return;
  }
  pad.setPointerCapture(event.pointerId);
  const path = document.createElementNS(pad.namespaceURI, 'path');
  path.classList.add('handwriting');
  path.setAttribute('d', 'M' + point(event) + 'l.01 0');
  pad.append(path);
  activeStroke = { path: path, id: event.pointerId };
  updateDrawingButtons();
}

function continueDrawing(event) {
  if (!activeStroke || activeStroke.id !== event.pointerId) {
    return;
  }
  const path = activeStroke.path;
  const commands = path.getAttribute('d');
  path.setAttribute('d', commands + 'L' + point(event));
}

function finishDrawing(event) {
  if (activeStroke && activeStroke.id === event.pointerId) {
    activeStroke = null;
  }
}

// 9. 単語を確認し、有効な入力だけを画面に反映する。
function isWord(value) {
  return /^[A-Za-z]{1,30}$/.test(value);
}

function change() {
  const value = wordInput.value;
  const valid = isWord(value);
  const error = document.getElementById('err');
  wordInput.setAttribute('aria-invalid', String(!valid));
  if (!valid) {
    error.textContent = '半角英字（A〜Z、a〜z）で1〜30文字の単語を入力してください。';
    return;
  }
  error.textContent = '';
  if (currentWord === value) {
    return;
  }

  pause();
  currentWord = value;
  position = 1;
  clearDrawing();
  for (const button of examples.children) {
    button.classList.toggle('active', button.textContent === currentWord);
  }
  render();
  for (const stage of document.querySelectorAll('.stage')) {
    stage.scrollLeft = 0;
  }
}

function addExamples() {
  for (const sample of ['Hello', 'Apple', 'Dream', 'Love']) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = sample;
    button.onclick = function selectExample() {
      wordInput.value = sample;
      change();
    };
    examples.append(button);
  }
}

// 10. 操作と関数を結びつけ、最後に初期画面を表示する。
document.getElementById('wordForm').onsubmit = function preventReload(event) {
  event.preventDefault();
};
document.getElementById('openHelp').onclick = function openHelp() {
  helpDialog.showModal();
};
document.getElementById('closeHelp').onclick = function closeHelp() {
  helpDialog.close();
};

playButton.onclick = togglePlayback;
document.getElementById('reset').onclick = resetPlayback;
seekBar.oninput = seekPlayback;
loopButton.onclick = toggleLoop;
traceCheckbox.onchange = updateGuideVisibility;
clearButton.onclick = clearDrawing;
undoButton.onclick = undoDrawing;
pad.onpointerdown = startDrawing;
pad.onpointermove = continueDrawing;
pad.onlostpointercapture = finishDrawing;
wordInput.oninput = change;
window.onresize = render;

addExamples();
change();
