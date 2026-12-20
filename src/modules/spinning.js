import { validateSpinningName } from '../lib/validators.js';
import { listSessions, getAvailability, bookBike, cancelBike } from './spinning-backend.js';
import './spinning.css';

const BIKE_ICON = `
  <svg class="spinning__bike-art" viewBox="0 0 128 92" aria-hidden="true" focusable="false">
    <ellipse class="spinning__bike-shadow" cx="64" cy="78" rx="47" ry="7" />
    <circle class="spinning__bike-wheel spinning__bike-wheel--rear" cx="29" cy="63" r="19" />
    <circle class="spinning__bike-wheel spinning__bike-wheel--front" cx="99" cy="63" r="19" />
    <circle class="spinning__bike-hub" cx="29" cy="63" r="3" />
    <circle class="spinning__bike-hub" cx="99" cy="63" r="3" />
    <path class="spinning__bike-frame" d="M29 63l21-33 17 33H29l21-33h31l18 33M62 40l-8-20M81 30l18-9M99 21l-2-12" />
    <path class="spinning__bike-bar" d="M43 14h24M96 9h13M96 9l-6-5" />
    <rect class="spinning__bike-seat" x="48" y="15" width="19" height="7" rx="3.5" />
    <circle class="spinning__bike-pedal" cx="67" cy="63" r="5" />
  </svg>`;

const errorCopy = {
  BACKEND_NOT_CONFIGURED: 'La réservation en ligne n’est pas encore connectée. Les créneaux ne sont pas disponibles pour le moment.',
  BACKEND_ERROR: 'Le service de réservation est momentanément indisponible. Réessaie dans quelques instants.',
  SESSION_UNAVAILABLE: 'Cette séance n’est plus disponible à la réservation.',
  BIKE_RESERVED: 'Ce vélo vient d’être réservé. Choisis un autre vélo disponible.',
  SESSION_CLOSED: 'Cette séance n’est plus ouverte à la réservation.',
  SESSION_EXPIRED: 'Cette séance est terminée ou expirée.',
  BOOKING_CLOSED: 'La réservation pour cette séance est terminée.',
  INVALID_FIRST_NAME: 'Indique un prénom valide.',
  INVALID_LAST_NAME: 'Indique un nom valide.',
  INVALID_SESSION: 'Choisis une séance disponible.',
  INVALID_BIKE: 'Choisis un vélo disponible.',
  SESSION_NOT_FOUND: 'Cette séance n’est plus disponible à la réservation.',
  BOOKING_FAILED: 'La réservation n’a pas pu être enregistrée. Réessaie.',
  CHANGE_BIKE_ALREADY_RESERVED: 'Ce vélo est déjà réservé pour cette séance. Choisis un autre vélo.',
  CHANGE_BIKE_INVALID: 'Numéro de vélo invalide. Choisis un numéro entre 1 et 9.',
  CANCELLATION_SUCCESS: 'Votre réservation a été annulée.',
  CANCELLATION_ERROR: 'Impossible d’annuler la réservation. Réessaie.',
  CANCELLATION_INVALID_TOKEN: 'Le code de cancellation est invalide.',
  CANCELLATION_SESSION_ENDED: 'Cette séance a déjà commencé, l’annulation n’est plus possible.',
};

function formatSessionDate(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Date à confirmer';
  return new Intl.DateTimeFormat('fr-TN', {
    weekday: 'long',
    day: '2-digit',
    month: '2-digit',
    timeZone: 'Africa/Tunis',
  }).format(date);
}

function formatSessionTime(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Heure à confirmer';
  return new Intl.DateTimeFormat('fr-TN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    timeZone: 'Africa/Tunis',
  }).format(date);
}

/* Local design preview only: available at /?demo=1 during `npm run dev`.
   The block is stripped from production builds by Vite (import.meta.env.DEV). */
const demoRequested =
  import.meta.env.DEV && new URLSearchParams(window.location.search).has('demo');

function demoTimestamp(daysAhead, hour) {
  const date = new Date();
  date.setDate(date.getDate() + daysAhead);
  date.setHours(hour, 30, 0, 0);
  return date.toISOString();
}

const demoState = {
  sessions: [
    { id: 'demo-session-a', starts_at: demoTimestamp(2, 18), available_bikes: 6 },
    { id: 'demo-session-b', starts_at: demoTimestamp(3, 10), available_bikes: 5 },
  ],
  reserved: {
    'demo-session-a': [2, 5, 9],
    'demo-session-b': [1, 3, 6, 8],
  },
  booked: {},
};

const demoDelay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const demoBackend = {
  async listSessions() {
    await demoDelay(220);
    return { ok: true, sessions: demoState.sessions.map((session) => ({ ...session })) };
  },
  async getAvailability(sessionId) {
    await demoDelay(220);
    const session = demoState.sessions.find((item) => item.id === sessionId);
    if (!session) return { ok: false, code: 'SESSION_UNAVAILABLE', data: null };
    const reserved = [
      ...demoState.reserved[sessionId],
      ...(demoState.booked[sessionId] || []),
    ].sort((a, b) => a - b);
    const free = [];
    for (let bikeNumber = 1; bikeNumber <= 9; bikeNumber += 1) {
      if (!reserved.includes(bikeNumber)) free.push(bikeNumber);
    }
    return {
      ok: true,
      data: {
        session_id: sessionId,
        starts_at: session.starts_at,
        available_bikes: free.length,
        reserved_bike_numbers: reserved,
        available_bike_numbers: free,
      },
    };
  },
  async bookBike({ sessionId, bikeNumber }) {
    await demoDelay(650);
    const reserved = [
      ...demoState.reserved[sessionId],
      ...(demoState.booked[sessionId] || []),
    ];
    if (reserved.includes(bikeNumber)) return { ok: false, code: 'BIKE_RESERVED' };
    demoState.booked[sessionId] = [...(demoState.booked[sessionId] || []), bikeNumber];
    return { ok: true, code: 'RESERVED', reservationId: 'demo', sessionId, bikeNumber };
  },
};

const backend = demoRequested ? demoBackend : { listSessions, getAvailability, bookBike };

export function initSpinning() {
  const section = document.querySelector('#spinning');
  if (!section || section.dataset.initialized === 'true') return;
  section.dataset.initialized = 'true';

  const bikes = document.querySelector('#spinningBikes');
  const date = document.querySelector('#spinningSessionDate');
  const time = document.querySelector('#spinningSessionTime');
  const availableCount = document.querySelector('#spinningAvailable');
  const capacityCount = document.querySelector('#spinningCapacity');
  const summarySession = document.querySelector('#spinningSummarySession');
  const firstNameInput = document.querySelector('#spinningFirstName');
  const lastNameInput = document.querySelector('#spinningLastName');
  const nameError = document.querySelector('#spinningNameError');
  const bikeError = document.querySelector('#spinningBikeError');
  const summaryName = document.querySelector('#spinningSummaryName');
  const summaryBike = document.querySelector('#spinningSummaryBike');
  const form = document.querySelector('#spinningForm');
  const result = document.querySelector('#spinningResult');
  const resultTitle = document.querySelector('#spinningResultTitle');
  const resultNote = document.querySelector('#spinningResultNote');
  const resultSession = document.querySelector('#spinningResultSession');
  const resultName = document.querySelector('#spinningResultName');
  const resultBike = document.querySelector('#spinningResultBike');
  const editButton = document.querySelector('#spinningEdit');
  const notice = document.querySelector('.spinning__demo');
  const submitButton = form.querySelector('button[type="submit"]');
  const sessionSelect = document.querySelector('#spinningSessionSelect');

  if (!bikes || !form || !sessionSelect) return;

  let selectedSessionId = null;
  let currentSession = null;
  let selectedBike = null;
  let submitting = false;
  let bikeButtons = [];

  function setNotice(message, state = 'info') {
    if (!notice) return;
    notice.hidden = false;
    notice.dataset.state = state;
    const copy = notice.querySelector('p');
    if (copy) copy.textContent = message;
  }

  function setSubmitEnabled(enabled) {
    submitButton.disabled = !enabled;
  }

  function renderBikeGrid(reservedBikeNumbers = [], { unavailable = false } = {}) {
    bikes.replaceChildren();
    bikeButtons = [];
    selectedBike = null;
    summaryBike.textContent = 'Choisis ton vélo';

    const reserved = new Set(reservedBikeNumbers);
    for (let bikeNumber = 1; bikeNumber <= 9; bikeNumber += 1) {
      const isReserved = !unavailable && reserved.has(bikeNumber);
      const button = document.createElement('button');
      button.className = 'spinning__bike';
      button.type = 'button';
      button.disabled = unavailable || isReserved;
      button.dataset.bike = String(bikeNumber);
      button.setAttribute('aria-pressed', 'false');
      if (unavailable) {
        button.classList.add('is-unavailable');
        button.setAttribute('aria-label', `Vélo ${bikeNumber} — disponibilité inconnue`);
      } else {
        button.setAttribute('aria-label', `Vélo ${bikeNumber} — ${isReserved ? 'réservé' : 'disponible'}`);
      }
      if (isReserved) button.classList.add('is-reserved');
      const stateLabel = unavailable ? 'Indisponible' : isReserved ? 'Réservé' : 'Disponible';
      button.innerHTML = `${BIKE_ICON}<span class="spinning__bike-number">${String(bikeNumber).padStart(2, '0')}</span><span class="spinning__bike-state">${stateLabel}</span>`;
      bikes.append(button);
      bikeButtons.push(button);
    }
  }

  function updateName() {
    const fullName = `${firstNameInput.value.trim()} ${lastNameInput.value.trim()}`.trim();
    summaryName.textContent = fullName || 'À renseigner';
    return fullName;
  }

  function showBikeError(message) {
    bikeError.textContent = message;
  }

  function availabilityErrorCopy(code) {
    return errorCopy[code] || errorCopy.BACKEND_ERROR;
  }

  function resetUnavailable(message) {
    availableCount.textContent = '—';
    capacityCount.textContent = '9';
    renderBikeGrid([], { unavailable: true });
    setSubmitEnabled(false);
    setNotice(message, 'error');
  }

  async function loadAvailability(sessionId) {
    if (!sessionId) return;
    selectedSessionId = sessionId;
    currentSession = null;
    setSubmitEnabled(false);
    showBikeError('');
    setNotice(
      demoRequested ? 'Chargement de la démonstration locale…' : 'Chargement des places disponibles depuis TitanGYM…',
      'loading',
    );
    renderBikeGrid([], { unavailable: true });

    let resultData;
    try {
      resultData = await backend.getAvailability(sessionId);
    } catch {
      resultData = { ok: false, code: 'BACKEND_ERROR' };
    }
    if (!resultData.ok) {
      currentSession = null;
      resetUnavailable(availabilityErrorCopy(resultData.code));
      return;
    }

    const data = resultData.data;
    currentSession = data;
    date.textContent = formatSessionDate(data.starts_at);
    time.textContent = formatSessionTime(data.starts_at);
    summarySession.textContent = `${formatSessionDate(data.starts_at)} · ${formatSessionTime(data.starts_at)}`;
    availableCount.textContent = String(data.available_bikes);
    capacityCount.textContent = '9';
    setNotice(
      demoRequested
        ? 'Mode démonstration local — données fictives, aucune réservation n’est enregistrée.'
        : 'Disponibilité chargée depuis TitanGYM.',
      demoRequested ? 'demo' : 'info',
    );
    renderBikeGrid(data.reserved_bike_numbers || []);

    if (!data.available_bike_numbers?.length) {
      showBikeError('Cette séance est complète.');
      setSubmitEnabled(false);
    } else {
      showBikeError('');
      setSubmitEnabled(true);
    }
  }

  function fillSessionOptions(sessions) {
    sessionSelect.replaceChildren();
    sessions.forEach((session) => {
      const option = document.createElement('option');
      option.value = session.id;
      option.textContent = `${formatSessionDate(session.starts_at)} · ${formatSessionTime(session.starts_at)} · ${session.available_bikes}/9`;
      sessionSelect.append(option);
    });
  }

  function setNoSessionOption(label) {
    sessionSelect.replaceChildren();
    const option = document.createElement('option');
    option.value = '';
    option.textContent = label;
    sessionSelect.append(option);
    sessionSelect.disabled = true;
  }

  async function loadSessions() {
    setNotice(
      demoRequested ? 'Chargement de la démonstration locale…' : 'Chargement des séances depuis TitanGYM…',
      'loading',
    );
    renderBikeGrid([], { unavailable: true });
    setSubmitEnabled(false);

    let sessions;
    try {
      sessions = await backend.listSessions();
    } catch {
      sessions = { ok: false, code: 'BACKEND_ERROR', sessions: [] };
    }
    if (!sessions.ok) {
      date.textContent = 'Séance indisponible';
      time.textContent = '—';
      setNoSessionOption('Aucune séance disponible');
      resetUnavailable(availabilityErrorCopy(sessions.code));
      return;
    }

    if (!sessions.sessions.length) {
      date.textContent = 'Aucune séance';
      time.textContent = '—';
      setNoSessionOption('Aucune séance à venir');
      resetUnavailable('Aucune séance Spinning n’est actuellement ouverte à la réservation.');
      return;
    }

    sessionSelect.disabled = false;
    fillSessionOptions(sessions.sessions);
    await loadAvailability(sessions.sessions[0].id);
  }

  bikes.addEventListener('click', (event) => {
    const button = event.target.closest('button[data-bike]');
    if (!button || button.disabled) return;
    selectedBike = Number(button.dataset.bike);
    bikeButtons.forEach((bike) => {
      const bikeNumber = Number(bike.dataset.bike);
      const selected = bikeNumber === selectedBike;
      bike.classList.toggle('is-selected', selected);
      bike.setAttribute('aria-pressed', String(selected));
      if (bike.classList.contains('is-reserved')) return;
      bike.setAttribute('aria-label', `Vélo ${bikeNumber} — ${selected ? 'sélectionné' : 'disponible'}`);
      const stateLabel = bike.querySelector('.spinning__bike-state');
      if (stateLabel) stateLabel.textContent = selected ? 'Ton choix' : 'Disponible';
    });
    summaryBike.textContent = `Vélo ${selectedBike}`;
    showBikeError('');
  });

  firstNameInput.addEventListener('input', updateName);
  lastNameInput.addEventListener('input', updateName);

  sessionSelect.addEventListener('change', () => {
    if (!sessionSelect.value) return;
    result.hidden = true;
    form.hidden = false;
    loadAvailability(sessionSelect.value);
  });

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (submitting) return;

    const fullName = updateName();
    const validation = validateSpinningName(fullName);
    nameError.textContent = validation.error;
    const invalid = !validation.valid;
    firstNameInput.setAttribute('aria-invalid', String(invalid));
    lastNameInput.setAttribute('aria-invalid', String(invalid));

    if (!validation.valid) {
      (firstNameInput.value.trim() ? lastNameInput : firstNameInput).focus();
      return;
    }
    if (!selectedSessionId) {
      showBikeError('Choisis une séance disponible.');
      sessionSelect.focus();
      return;
    }
    if (!selectedBike) {
      showBikeError('Choisis un vélo disponible pour continuer.');
      bikes.querySelector('button:not(:disabled)')?.focus();
      return;
    }

    submitting = true;
    submitButton.disabled = true;
    submitButton.textContent = 'Confirmation en cours…';

    let booking;
    try {
      booking = await backend.bookBike({
        sessionId: selectedSessionId,
        bikeNumber: selectedBike,
        firstName: firstNameInput.value.trim(),
        lastName: lastNameInput.value.trim(),
      });
    } catch {
      booking = { ok: false, code: 'BOOKING_FAILED' };
    }

    submitting = false;
    submitButton.textContent = 'Confirmer ma place →';

    if (!booking.ok) {
      const bookingError = errorCopy[booking.code] || errorCopy.BOOKING_FAILED;
      setSubmitEnabled(true);
      showBikeError(bookingError);
      if (
        [
          'BIKE_RESERVED',
          'SESSION_CLOSED',
          'SESSION_EXPIRED',
          'BOOKING_CLOSED',
          'SESSION_UNAVAILABLE',
          'SESSION_NOT_FOUND',
        ].includes(booking.code)
      ) {
        await loadAvailability(selectedSessionId);
        showBikeError(bookingError);
      }
      return;
    }

    const confirmedBike = booking.bikeNumber ?? selectedBike;
    if (resultTitle) {
      resultTitle.textContent = demoRequested ? 'Réservation simulée.' : 'Ta place est réservée.';
    }
    if (resultNote) {
      resultNote.textContent = demoRequested
        ? 'Démonstration locale : aucune place réelle n’a été enregistrée. Les informations affichées sont fictives.'
        : 'Ta réservation a bien été enregistrée. Présente-toi 5 minutes avant le début du cours avec ta bouteille d’eau.';
    }
    resultSession.textContent = currentSession
      ? `${formatSessionDate(currentSession.starts_at)} · ${formatSessionTime(currentSession.starts_at)}`
      : '—';
    resultName.textContent = fullName;
    resultBike.textContent = `Vélo ${confirmedBike}`;
    form.hidden = true;
    result.hidden = false;
    result.focus();
    await loadAvailability(selectedSessionId);
  });

  /* Display reservation reference and cancellation code after booking */
  const reservationRef = document.createElement('div');
  reservationRef.id = 'spinningReservationRef';
  reservationRef.className = 'spinning__reservation-ref';
  reservationRef.style.display = 'none';
  reservationRef.innerHTML = '<span>Référence : </span><span id="refValue">—</span>';

  const cancelCode = document.createElement('div');
  cancelCode.id = 'spinningCancelCode';
  cancelCode.className = 'spinning__cancel-code';
  cancelCode.style.display = 'none';
  cancelCode.innerHTML = '<span>Code annulation : </span><span id="codeValue">—</span>';

  result.appendChild(reservationRef);
  result.appendChild(cancelCode);

  editButton.addEventListener('click', () => {
    result.hidden = true;
    form.hidden = false;
    updateName();
    submitButton.focus();
  });

  renderBikeGrid([], { unavailable: true });
  loadSessions();
}
