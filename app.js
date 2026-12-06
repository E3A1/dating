const welcome = document.querySelector('#welcome');
const details = document.querySelector('#details');
const confirmation = document.querySelector('#confirmation');
const yes = document.querySelector('#say-yes');
const no = document.querySelector('#say-no');
const noLane = document.querySelector('#no-lane');
const back = document.querySelector('#go-back');
const form = document.querySelector('#date-form');
const date = document.querySelector('#date');
const nameInput = document.querySelector('#guest-name');
const customActivity = document.querySelector('#custom-activity');
const suggestion = document.querySelector('#suggestion');
const send = document.querySelector('#send-answer');
const status = document.querySelector('#send-status');

const mailReady = Boolean(datingAccessKey);
document.querySelector('#mail-privacy').hidden = !mailReady;
send.disabled = !mailReady;
if (!mailReady) status.textContent = 'Der E-Mail-Versand wird noch eingerichtet.';

function showPanel(panel, focus) {
  for (const section of [welcome, details, confirmation]) section.hidden = section !== panel;
  focus.focus({ preventScroll: true });
  panel.scrollIntoView({ block: 'nearest' });
}

function setEarliestDate() {
  const today = new Date();
  const month = String(today.getMonth() + 1).padStart(2, '0');
  const day = String(today.getDate()).padStart(2, '0');
  date.min = `${today.getFullYear()}-${month}-${day}`;
}

yes.addEventListener('click', () => {
  setEarliestDate();
  showPanel(details, document.querySelector('#plan'));
});

back.addEventListener('click', () => showPanel(welcome, yes));

function dodge(event) {
  const bounds = noLane.getBoundingClientRect();
  const edge = (no.offsetWidth / 2 + 2) / bounds.width * 100;
  const pointerOnLeft = event.clientX - bounds.left < bounds.width / 2;
  no.style.left = `${pointerOnLeft ? 100 - edge : edge}%`;
}

no.addEventListener('pointerenter', dodge);
no.addEventListener('pointerdown', (event) => {
  event.preventDefault();
  dodge(event);
});
no.addEventListener('click', (event) => event.preventDefault());

function updateActivity() {
  const isCustom = form.elements.activity.value === 'custom';
  customActivity.hidden = !isCustom;
  suggestion.disabled = !isCustom;
  suggestion.required = isCustom;
  suggestion.setCustomValidity('');
}

form.addEventListener('change', (event) => {
  if (event.target.name === 'activity') updateActivity();
});

for (const input of [nameInput, suggestion]) {
  input.addEventListener('input', () => input.setCustomValidity(''));
}

updateActivity();

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (!mailReady || send.disabled) return;

  setEarliestDate();
  for (const field of [nameInput, suggestion]) {
    if (!field.disabled && !field.value.trim()) field.setCustomValidity('Bitte fülle dieses Feld aus.');
  }
  if (!form.reportValidity() || form.elements.botcheck.checked) return;

  const data = new FormData(form);
  const activity = data.get('activity');
  const payload = {
    access_key: datingAccessKey,
    subject: 'Ein neuer Date-Vorschlag',
    from_name: 'Für uns zwei',
    name: data.get('name').trim(),
    email: data.get('email').trim(),
    Datum: data.get('date'),
    Aktivitaet: activity === 'custom' ? data.get('suggestion').trim() : activity,
  };

  send.disabled = true;
  back.disabled = true;
  status.textContent = 'Dein Vorschlag wird gesendet …';

  try {
    const response = await fetch('https://api.web3forms.com/submit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(20_000),
    });
    const result = await response.json();
    if (!response.ok || result.success !== true) throw new Error('Zustellung fehlgeschlagen');

    form.reset();
    updateActivity();
    status.textContent = '';
    showPanel(confirmation, document.querySelector('#thanks'));
  } catch {
    status.textContent = 'Der Versand konnte nicht bestätigt werden. Bitte versuch es gleich noch einmal.';
  } finally {
    send.disabled = false;
    back.disabled = false;
  }
});
