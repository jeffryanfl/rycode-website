/* Search box for the compare table on /ai/. Typing looks through every current model, whatever view is picked. */
document.querySelectorAll('[data-model-compare]').forEach((board) => {
  const field = board.querySelector('[data-model-search]');
  const input = field?.querySelector('input');
  const empty = board.querySelector('[data-model-empty]');
  if (!field || !input || !empty) return;
  const rows = [...board.querySelectorAll('tbody tr')];
  const radios = [...board.querySelectorAll('.mc-radio')];
  let before = null;
  field.hidden = false;

  const show = (id) => {
    const radio = radios.find((r) => r.id === id);
    if (radio) radio.checked = true;
  };

  const run = () => {
    const words = input.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
    if (words.length && before === null) {
      before = radios.find((r) => r.checked)?.id ?? 'mc-flagship';
      show('mc-all');
    }
    if (!words.length && before !== null) {
      show(before);
      before = null;
    }
    let found = 0;
    rows.forEach((row) => {
      const hit = words.every((word) => row.dataset.find.includes(word));
      row.hidden = !hit;
      if (hit) found += 1;
    });
    empty.hidden = found > 0;
  };

  input.addEventListener('input', run);
  radios.forEach((radio) => radio.addEventListener('change', () => {
    before = null;
    input.value = '';
    run();
  }));
});

/* Other pages link to /ai/#aiBench, which sits inside a closed fold. Open it on arrival. */
const openFold = () => {
  const target = location.hash.length > 1 && document.getElementById(location.hash.slice(1));
  const fold = target && target.closest('details:not([open])');
  if (!fold) return;
  fold.open = true;
  target.scrollIntoView();
};
window.addEventListener('hashchange', openFold);
openFold();
