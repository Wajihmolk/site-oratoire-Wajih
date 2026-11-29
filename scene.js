(() => {
  const dialog = document.querySelector('.scene-dialog');
  const scroller = dialog.querySelector('.scene-scroll');
  const shots = [...dialog.querySelectorAll('.scene-picture > div')];
  const captions = [...dialog.querySelectorAll('[data-beat]')];
  const eye = shots[1].querySelector('img');
  const people = shots[2].querySelector('img');
  const guide = dialog.querySelector('#scene-guide');
  const announcement = dialog.querySelector('.scene-announcement');
  const nib = dialog.querySelector('.scene-nib');
  const ink = [...dialog.querySelectorAll('.signature-strokes path')].map(path => ({path, length: path.getTotalLength()}));
  const inkLength = ink.reduce((total, stroke) => total + stroke.length, 0);
  const previous = dialog.querySelector('[data-prev]');
  const next = dialog.querySelector('[data-next]');
  const counter = dialog.querySelector('.scene-count');
  const theme = dialog.querySelector('.scene-theme');
  const progress = dialog.querySelector('.scene-progress div');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const faces = [[.125, .29], [.364, .30], [.611, .30], [.859, .42]];
  const themes = ['Intention', 'Regard', 'Regard', 'Regard', 'Dos et voix', 'Regard'];
  const shotByBeat = [0, 1, 2, 2, 3, 2];
  let beat = 0;
  let trigger;
  let shownBeat = -1;
  let penFrame = 0;
  const calm = () => reduced.matches;
  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
  const mix = (a, b, amount) => a + (b - a) * amount;
  const ease = amount => {
    const x = clamp(amount, 0, 1);
    return x * x * (3 - 2 * x);
  };

  function frameImage(img, zoom, x, y, pullBack = 0) {
    const { clientWidth, clientHeight } = img.parentElement;
    if (!img.naturalWidth || !clientWidth || !clientHeight) return;
    const horizontal = clientWidth / img.naturalWidth;
    const vertical = clientHeight / img.naturalHeight;
    const base = mix(Math.max(horizontal, vertical), Math.min(horizontal, vertical), pullBack);
    const width = img.naturalWidth * base * zoom;
    const height = img.naturalHeight * base * zoom;
    img.style.width = width + 'px';
    img.style.height = height + 'px';
    img.style.left = (width < clientWidth ? (clientWidth - width) / 2 :
      clamp(clientWidth / 2 - width * x, clientWidth - width, 0)) + 'px';
    img.style.top = (height < clientHeight ? (clientHeight - height) / 2 :
      clamp(clientHeight * .46 - height * y, clientHeight - height, 0)) + 'px';
  }

  function traceSignature(fraction) {
    let remaining = inkLength * fraction;
    ink.forEach(({path, length}) => {
      const drawn = clamp(remaining, 0, length);
      path.style.strokeDasharray = length + ' ' + length;
      path.style.strokeDashoffset = length - drawn;
      if (remaining > 0 && remaining < length) {
        const point = path.getPointAtLength(drawn);
        nib.setAttribute('transform', 'translate(' + point.x + ' ' + point.y + ') rotate(27)');
      }
      remaining -= length;
    });
    nib.setAttribute('opacity', fraction > 0 && fraction < 1 ? '1' : '0');
  }

  function startSignature() {
    cancelAnimationFrame(penFrame);
    if (calm()) { traceSignature(1); return; }
    traceSignature(0);
    const start = performance.now() + 140;
    function draw(now) {
      const phase = clamp((now - start) / 1640, 0, 1);
      traceSignature(phase);
      if (phase < 1 && dialog.open && beat === 0) penFrame = requestAnimationFrame(draw);
    }
    penFrame = requestAnimationFrame(draw);
  }

  function updateCaption(index) {
    if (index === shownBeat) return;
    shownBeat = index;
    captions.forEach((caption, i) => { caption.hidden = i !== index; });
    counter.textContent = (index + 1) + ' / ' + captions.length;
    announcement.textContent = 'Étape ' + (index + 1) + ' sur ' + captions.length + '. ' +
      captions[index].querySelector('h3').textContent;
    theme.textContent = themes[index];
    previous.disabled = index === 0;
    previous.setAttribute('aria-disabled', String(previous.disabled));
    const last = index === captions.length - 1;
    next.setAttribute('aria-label', last ? 'Terminer la scène' : 'Étape suivante');
    next.textContent = last ? 'Terminer' : '›';
    next.classList.toggle('finish', last);
    if (index === 0) startSignature();
    else cancelAnimationFrame(penFrame);
  }

  function showScene(index, phase) {
    updateCaption(index);
    shots.forEach((shot, i) => shot.classList.toggle('is-visible', i === shotByBeat[index]));
    if (index === 1) {
      const aperture = calm() ? 0 : (1 - ease(phase * 3.0)) * 42;
      shots[1].style.clipPath = 'inset(' + aperture + '% 0)';
      const dive = calm() ? 0 : ease((phase - .35) / .65);
      frameImage(eye, mix(1, 2.65, dive), .5, .5);
    }
    if (index === 2 || index === 3) {
      // Start on a listener, then leave a small pause between each pan.
      const position = index === 2 ? phase * 2 : 2 + phase;
      const from = Math.floor(position);
      const to = Math.min(3, from + 1);
      const amount = ease((position - from - .37) / .56);
      frameImage(people, 2.65, mix(faces[from][0], faces[to][0], amount), mix(faces[from][1], faces[to][1], amount));
    }
    if (index === 5) {
      const reveal = calm() ? 1 : ease(phase);
      frameImage(people, mix(1.35, 1, reveal), .5, .46, reveal);
    }
    progress.style.transform = 'scaleX(' + ((index + 1) / captions.length) + ')';
  }

  function render() {
    if (!dialog.open) return;
    guide.textContent = calm() ? 'Utilisez les flèches.' : 'Défilez ou utilisez les flèches.';
    const distance = scroller.scrollHeight - scroller.clientHeight;
    if (calm() || distance <= 0) {
      showScene(beat, .6);
      return;
    }
    const position = clamp(scroller.scrollTop / distance * captions.length, 0, captions.length);
    beat = Math.min(Math.floor(position), captions.length - 1);
    showScene(beat, position - beat);
  }

  function jump(index) {
    beat = clamp(index, 0, captions.length - 1);
    const distance = scroller.scrollHeight - scroller.clientHeight;
    const phase = beat === captions.length - 1 ? .98 : .44;
    scroller.scrollTop = beat === 0 ? 0 : distance * (beat + phase) / captions.length;
    render();
  }

  function close() { dialog.close(); }

  document.querySelectorAll('[data-open-stage]').forEach(link => {
    link.addEventListener('click', event => {
      if (typeof dialog.showModal !== 'function') return;
      event.preventDefault();
      trigger = link;
      if (!eye.src) {
        eye.src = eye.dataset.src;
        people.src = people.dataset.src;
      }
      shownBeat = -1;
      document.documentElement.classList.add('scene-active');
      dialog.showModal();
      jump(0);
      scroller.focus({preventScroll: true});
    });
  });
  dialog.addEventListener('close', () => {
    cancelAnimationFrame(penFrame);
    document.documentElement.classList.remove('scene-active');
    trigger?.focus({preventScroll: true});
  });
  dialog.querySelector('.scene-close').addEventListener('click', close);
  previous.addEventListener('click', () => jump(beat - 1));
  next.addEventListener('click', () => {
    if (beat === captions.length - 1) close();
    else jump(beat + 1);
  });
  scroller.addEventListener('keydown', event => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const step = {ArrowRight: beat + 1, ArrowLeft: beat - 1, Home: 0, End: captions.length - 1}[event.key];
    if (step === undefined) return;
    event.preventDefault();
    jump(step);
  });
  scroller.addEventListener('scroll', render, {passive: true});
  window.addEventListener('resize', render);
  reduced.addEventListener('change', () => {
    if (dialog.open) {
      if (beat === 0) startSignature();
      jump(beat);
    }
  });
  [eye, people].forEach(img => img.addEventListener('load', render));
  traceSignature(0);
})();
