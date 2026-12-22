import { validateSpinningName } from '../lib/validators.js';
import {
  listSessions,
  getAvailability,
  bookBike,
  cancelBike,
  changeBike,
  getReservation,
} from './spinning-backend.js';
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
  ALREADY_RESERVED: 'Tu as déjà un vélo réservé pour cette séance. Utilise « Gérer ma réservation » avec ta référence et ton code pour le changer ou l’annuler.',
  CHANGE_BIKE_ALREADY_RESERVED: 'Ce vélo est déjà réservé pour cette séance. Choisis un autre vélo.',
  CHANGE_BIKE_INVALID: 'Numéro de vélo invalide. Choisis un numéro entre 1 et 9.',
  CHANGE_BIKE_FAILED: 'Le vélo n’a pas pu être changé. Réessaie.',
  CANCELLATION_SUCCESS: 'Ta réservation a été annulée.',
  CANCELLATION_ERROR: 'Impossible d’annuler la réservation. Réessaie.',
  CANCELLATION_INVALID_TOKEN: 'Le code d’annulation est invalide.',
  CANCELLATION_SESSION_ENDED: 'Cette séance a déjà commencé, l’annulation n’est plus possible.',
  ALREADY_CANCELLED: 'Cette réservation a déjà été annulée.',
  RESERVATION_NOT_FOUND: 'Réservation introuvable. Vérifie ta référence et ton code.',
  INVALID_INPUT: 'Entre ta référence et ton code d’annulation.',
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

function formatSessionSlot(value) {
  if (!value) return '—';
  return `${formatSessionDate(value)} · ${formatSessionTime(value)}`;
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
  reservations: [],
  nextId: 1,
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
    const active = demoState.reservations
      .filter((reservation) => reservation.sessionId === sessionId && !reservation.cancelled)
      .map((reservation) => reservation.bikeNumber);
    const reserved = [...new Set([...demoState.reserved[sessionId], ...active])].sort((a, b) => a - b);
    const available = [];
    for (let bikeNumber = 1; bikeNumber <= 9; bikeNumber += 1) {
      if (!reserved.includes(bikeNumber)) available.push(bikeNumber);
    }
    return {
      ok: true,
      data: {
        session_id: sessionId,
        starts_at: session.starts_at,
        available_bikes: available.length,
        reserved_bike_numbers: reserved,
        available_bike_numbers: available,
      },
    };
  },
  async bookBike({ sessionId, bikeNumber, firstName, lastName }) {
    await demoDelay(650);
    const active = demoState.reservations.filter(
      (reservation) => reservation.sessionId === sessionId && !reservation.cancelled,
    );
    const duplicate = active.find(
      (reservation) =>
        reservation.firstName.toLowerCase() === firstName.trim().toLowerCase() &&
        reservation.lastName.toLowerCase() === lastName.trim().toLowerCase(),
    );
    if (duplicate) return { ok: false, code: 'ALREADY_RESERVED', existingBike: duplicate.bikeNumber };
    if (demoState.reserved[sessionId].includes(bikeNumber) || active.some((r) => r.bikeNumber === bikeNumber)) {
      return { ok: false, code: 'BIKE_RESERVED' };
    }
    const id = demoState.nextId++;
    const reservation = {
      reservationId: `demo-res-${id}`,
      token: `demo-code-${id}`,
      sessionId,
      bikeNumber,
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      cancelled: false,
    };
    demoState.reservations.push(reservation);
    return {
      ok: true,
      code: 'RESERVED',
      reservationId: reservation.reservationId,
      sessionId,
      bikeNumber,
      cancellationToken: reservation.token,
    };
  },
  async changeBike({ reservationId, token, newBike }) {
    await demoDelay(450);
    const reservation = demoState.reservations.find(
      (item) => item.reservationId === reservationId && item.token === token,
    );
    if (!reservation || reservation.cancelled) return { ok: false, code: 'RESERVATION_NOT_FOUND' };
    if (newBike < 1 || newBike > 9) return { ok: false, code: 'INVALID_BIKE' };
    if (newBike === reservation.bikeNumber) {
      return { ok: true, code: 'CHANGED', newBike, oldBike: newBike, message: `Ton vélo est déjà le numéro ${newBike}.` };
    }
    const taken = demoState.reservations.some(
      (item) =>
        item.sessionId === reservation.sessionId &&
        !item.cancelled &&
        item.bikeNumber === newBike &&
        item.reservationId !== reservationId,
    );
    if (demoState.reserved[reservation.sessionId].includes(newBike) || taken) {
      return { ok: false, code: 'BIKE_RESERVED', message: 'Ce vélo est déjà réservé pour cette séance. Choisis un autre vélo.' };
    }
    const oldBike = reservation.bikeNumber;
    reservation.bikeNumber = newBike;
    return {
      ok: true,
      code: 'CHANGED',
      reservationId,
      sessionId: reservation.sessionId,
      oldBike,
      newBike,
      message: `Ton vélo a été changé : vélo ${newBike}.`,
    };
  },
  async cancelBike({ reservationId, token }) {
    await demoDelay(450);
    const reservation = demoState.reservations.find(
      (item) => item.reservationId === reservationId && item.token === token,
    );
    if (!reservation) return { ok: false, code: 'CANCELLATION_INVALID_TOKEN' };
    if (reservation.cancelled) return { ok: false, code: 'ALREADY_CANCELLED' };
    reservation.cancelled = true;
    return { ok: true, code: 'CANCELLED', message: 'Ta réservation a été annulée.' };
  },
  async getReservation({ reservationId, token }) {
    await demoDelay(350);
    const reservation = demoState.reservations.find(
      (item) => item.reservationId === reservationId && item.token === token,
    );
    if (!reservation) return { ok: false, code: 'RESERVATION_NOT_FOUND' };
    if (reservation.cancelled) return { ok: false, code: 'ALREADY_CANCELLED' };
    const session = demoState.sessions.find((item) => item.id === reservation.sessionId);
    return {
      ok: true,
      reservation: {
        reservation_id: reservation.reservationId,
        session_id: reservation.sessionId,
        starts_at: session?.starts_at,
        first_name: reservation.firstName,
        last_name: reservation.lastName,
        bike_number: reservation.bikeNumber,
        can_manage: true,
      },
    };
  },
};

const backend = demoRequested
  ? demoBackend
  : { listSessions, getAvailability, bookBike, cancelBike, changeBike, getReservation };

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
  const resultLabel = document.querySelector('#spinningResultLabel');
  const resultTitle = document.querySelector('#spinningResultTitle');
  const resultNote = document.querySelector('#spinningResultNote');
  const resultSession = document.querySelector('#spinningResultSession');
  const resultName = document.querySelector('#spinningResultName');
  const resultBike = document.querySelector('#spinningResultBike');
  const resultStatus = document.querySelector('#spinningResultStatus');
  const credentials = document.querySelector('#spinningCredentials');
  const refValue = document.querySelector('#refValue');
  const codeValue = document.querySelector('#codeValue');
  const resultActions = document.querySelector('#spinningResultActions');
  const editButton = document.querySelector('#spinningEdit');
  const changeToggle = document.querySelector('#spinningChangeToggle');
  const cancelStart = document.querySelector('#spinningCancelStart');
  const changePanel = document.querySelector('#spinningChangePanel');
  const changeLead = document.querySelector('#spinningChangeLead');
  const changeBikes = document.querySelector('#spinningChangeBikes');
  const changeError = document.querySelector('#spinningChangeError');
  const changeConfirm = document.querySelector('#spinningChangeConfirm');
  const changeCancel = document.querySelector('#spinningChangeCancel');
  const cancelPanel = document.querySelector('#spinningCancelPanel');
  const cancelLead = document.querySelector('#spinningCancelLead');
  const cancelError = document.querySelector('#spinningCancelError');
  const cancelConfirm = document.querySelector('#spinningCancelConfirm');
  const cancelBack = document.querySelector('#spinningCancelBack');
  const manageForm = document.querySelector('#spinningManageForm');
  const manageToggle = document.querySelector('#spinningManageToggle');
  const manageBody = document.querySelector('#spinningManageBody');
  const manageRef = document.querySelector('#spinningManageRef');
  const manageCode = document.querySelector('#spinningManageCode');
  const manageError = document.querySelector('#spinningManageError');
  const manageSubmit = document.querySelector('#spinningManageSubmit');
  const notice = document.querySelector('.spinning__demo');
  const submitButton = form.querySelector('button[type="submit"]');
  const sessionSelect = document.querySelector('#spinningSessionSelect');

  if (!bikes || !form || !sessionSelect) return;

  let selectedSessionId = null;
  let currentSession = null;
  let selectedBike = null;
  let submitting = false;
  let bikeButtons = [];
  let activeReservation = null;
  let changeSelectedBike = null;
  let changeBikeButtons = [];
  let changeBusy = false;
  let cancelBusy = false;
  let manageBusy = false;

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

  function setResultStatus(message = '', state = 'info') {
    if (!resultStatus) return;
    resultStatus.textContent = message;
    resultStatus.dataset.state = state;
  }

  function showBikeError(message) {
    bikeError.textContent = message;
  }

  function buildBikeButton(bikeNumber, { isReserved = false, unavailable = false, isCurrent = false } = {}) {
    const button = document.createElement('button');
    button.className = 'spinning__bike';
    button.type = 'button';
    button.disabled = unavailable || isReserved;
    button.dataset.bike = String(bikeNumber);
    button.setAttribute('aria-pressed', 'false');
    let stateLabel;
    let label;
    if (unavailable) {
      button.classList.add('is-unavailable');
      stateLabel = 'Indisponible';
      label = `Vélo ${bikeNumber} — disponibilité inconnue`;
    } else if (isCurrent) {
      button.classList.add('is-current');
      stateLabel = 'Actuel';
      label = `Vélo ${bikeNumber} — ton vélo actuel`;
    } else if (isReserved) {
      button.classList.add('is-reserved');
      stateLabel = 'Réservé';
      label = `Vélo ${bikeNumber} — réservé`;
    } else {
      stateLabel = 'Disponible';
      label = `Vélo ${bikeNumber} — disponible`;
    }
    button.setAttribute('aria-label', label);
    button.innerHTML = `${BIKE_ICON}<span class="spinning__bike-number">${String(bikeNumber).padStart(2, '0')}</span><span class="spinning__bike-state">${stateLabel}</span>`;
    return button;
  }

  function renderBikeGrid(reservedBikeNumbers = [], { unavailable = false } = {}) {
    bikes.replaceChildren();
    bikeButtons = [];
    selectedBike = null;
    summaryBike.textContent = 'Choisis ton vélo';

    const reserved = new Set(reservedBikeNumbers);
    for (let bikeNumber = 1; bikeNumber <= 9; bikeNumber += 1) {
      const button = buildBikeButton(bikeNumber, {
        unavailable,
        isReserved: !unavailable && reserved.has(bikeNumber),
      });
      bikes.append(button);
      bikeButtons.push(button);
    }
  }

  function updateName() {
    const fullName = `${firstNameInput.value.trim()} ${lastNameInput.value.trim()}`.trim();
    summaryName.textContent = fullName || 'À renseigner';
    return fullName;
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
    summarySession.textContent = formatSessionSlot(data.starts_at);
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

  /* ── Reservation management (reference + cancellation code) ─────────────── */

  let manageOpen = false;

  function setManageOpen(open, { focus = false } = {}) {
    if (!manageToggle || !manageBody) return;
    manageOpen = open;
    manageBody.hidden = !open;
    manageToggle.setAttribute('aria-expanded', String(open));
    manageToggle.closest('.spinning__manage')?.classList.toggle('is-open', open);
    if (!open) {
      manageError.textContent = '';
      manageRef.removeAttribute('aria-invalid');
      manageCode.removeAttribute('aria-invalid');
    } else if (focus) {
      manageRef.focus();
    }
  }

  function resetManagePanels() {
    changePanel.hidden = true;
    cancelPanel.hidden = true;
    changeError.textContent = '';
    cancelError.textContent = '';
    changeSelectedBike = null;
    changeBikeButtons = [];
    changeBikes.replaceChildren();
    changeConfirm.disabled = true;
    changeConfirm.textContent = 'Confirmer le changement';
    cancelConfirm.disabled = false;
    cancelConfirm.textContent = 'Confirmer l’annulation';
  }

  function showReservation(reservation, { focus = false } = {}) {
    activeReservation = reservation;
    selectedSessionId = reservation.sessionId;

    if (resultLabel) resultLabel.textContent = 'Réservation confirmée';
    if (resultTitle) {
      resultTitle.textContent = demoRequested ? 'Réservation simulée.' : 'Ta place est réservée.';
    }
    if (resultNote) {
      resultNote.textContent = demoRequested
        ? 'Démonstration locale : aucune place réelle n’a été enregistrée. Les informations affichées sont fictives.'
        : 'Ta réservation a bien été enregistrée. Présente-toi 5 minutes avant le début du cours avec ta bouteille d’eau.';
    }
    resultSession.textContent = formatSessionSlot(reservation.startsAt);
    resultName.textContent = reservation.name;
    resultBike.textContent = `Vélo ${reservation.bikeNumber}`;
    if (refValue) refValue.textContent = reservation.reservationId || '—';
    if (codeValue) codeValue.textContent = reservation.token || '—';
    if (credentials) credentials.hidden = false;
    if (resultActions) resultActions.hidden = !reservation.canManage;
    if (changeToggle) changeToggle.disabled = !reservation.canManage;
    if (cancelStart) cancelStart.disabled = !reservation.canManage;
    if (editButton) editButton.textContent = 'Réserver une autre séance';

    setResultStatus('');
    resetManagePanels();
    setManageOpen(false);
    form.hidden = true;
    result.hidden = false;
    if (focus) result.focus();
  }

  function renderChangeGrid(reservedBikeNumbers = [], { unavailable = false, currentBike = null } = {}) {
    changeBikes.replaceChildren();
    changeBikeButtons = [];
    changeSelectedBike = null;
    const reserved = new Set(reservedBikeNumbers);
    for (let bikeNumber = 1; bikeNumber <= 9; bikeNumber += 1) {
      const isCurrent = !unavailable && bikeNumber === currentBike;
      const button = buildBikeButton(bikeNumber, {
        unavailable,
        isCurrent,
        isReserved: !unavailable && !isCurrent && reserved.has(bikeNumber),
      });
      changeBikes.append(button);
      changeBikeButtons.push(button);
    }
    changeConfirm.disabled = true;
  }

  async function loadChangeBikes() {
    if (!activeReservation) return;
    changeError.textContent = '';
    renderChangeGrid([], { unavailable: true, currentBike: activeReservation.bikeNumber });
    let availability;
    try {
      availability = await backend.getAvailability(activeReservation.sessionId);
    } catch {
      availability = { ok: false, code: 'BACKEND_ERROR' };
    }
    if (!activeReservation) return;
    if (!availability.ok) {
      changeError.textContent = availabilityErrorCopy(availability.code);
      return;
    }
    const data = availability.data;
    renderChangeGrid(data.reserved_bike_numbers || [], {
      currentBike: activeReservation.bikeNumber,
      unavailable: !activeReservation.canManage,
    });
    if (!activeReservation.canManage) {
      changeError.textContent = errorCopy.CANCELLATION_SESSION_ENDED;
    }
  }

  function openChangePanel() {
    if (!activeReservation) return;
    cancelPanel.hidden = true;
    cancelError.textContent = '';
    changePanel.hidden = false;
    setResultStatus('');
    changeLead.textContent = `Séance : ${formatSessionSlot(activeReservation.startsAt)} · Vélo actuel : ${activeReservation.bikeNumber}`;
    loadChangeBikes();
  }

  function openCancelPanel() {
    if (!activeReservation) return;
    changePanel.hidden = true;
    changeError.textContent = '';
    cancelPanel.hidden = false;
    setResultStatus('');
    cancelLead.textContent = `Annuler ta réservation pour le vélo ${activeReservation.bikeNumber} (${formatSessionSlot(activeReservation.startsAt)}) ? Cette action libère ton vélo définitivement.`;
    cancelError.textContent = activeReservation.canManage
      ? ''
      : 'Cette séance a déjà commencé, l’annulation n’est plus possible.';
    cancelConfirm.disabled = !activeReservation.canManage;
  }

  async function handleChangeConfirm() {
    if (changeBusy || !activeReservation || !changeSelectedBike) return;
    if (changeSelectedBike === activeReservation.bikeNumber) return;
    changeBusy = true;
    changeConfirm.disabled = true;
    changeConfirm.textContent = 'Changement en cours…';
    changeError.textContent = '';

    let outcome;
    try {
      outcome = await backend.changeBike({
        reservationId: activeReservation.reservationId,
        token: activeReservation.token,
        newBike: changeSelectedBike,
      });
    } catch {
      outcome = { ok: false, code: 'BACKEND_ERROR' };
    }

    changeBusy = false;
    changeConfirm.textContent = 'Confirmer le changement';
    if (!activeReservation) return;

    if (!outcome.ok) {
      changeError.textContent = outcome.message || errorCopy[outcome.code] || errorCopy.CHANGE_BIKE_FAILED;
      changeConfirm.disabled = true;
      const failureMessage = changeError.textContent;
      await loadChangeBikes();
      changeError.textContent = failureMessage;
      return;
    }

    const newBike = outcome.newBike ?? changeSelectedBike;
    activeReservation.bikeNumber = newBike;
    resultBike.textContent = `Vélo ${newBike}`;
    changePanel.hidden = true;
    setResultStatus(outcome.message || `Ton vélo a été changé : vélo ${newBike}.`, 'success');
    await loadAvailability(activeReservation.sessionId);
  }

  async function handleCancelConfirm() {
    if (cancelBusy || !activeReservation || !activeReservation.canManage) return;
    cancelBusy = true;
    cancelConfirm.disabled = true;
    cancelConfirm.textContent = 'Annulation en cours…';
    cancelError.textContent = '';

    let outcome;
    try {
      outcome = await backend.cancelBike({
        reservationId: activeReservation.reservationId,
        token: activeReservation.token,
      });
    } catch {
      outcome = { ok: false, code: 'BACKEND_ERROR' };
    }

    cancelBusy = false;
    cancelConfirm.textContent = 'Confirmer l’annulation';

    if (!outcome.ok) {
      cancelError.textContent = outcome.message || errorCopy[outcome.code] || errorCopy.CANCELLATION_ERROR;
      cancelConfirm.disabled = false;
      return;
    }

    activeReservation = null;
    resetManagePanels();
    if (resultLabel) resultLabel.textContent = 'Réservation annulée';
    if (resultTitle) resultTitle.textContent = 'Réservation annulée.';
    if (resultNote) {
      resultNote.textContent = 'Ta réservation a été annulée. Tu peux réserver un nouveau vélo.';
    }
    resultBike.textContent = '—';
    if (credentials) credentials.hidden = true;
    if (resultActions) resultActions.hidden = true;
    if (editButton) editButton.textContent = 'Réserver à nouveau';
    setResultStatus(outcome.message || errorCopy.CANCELLATION_SUCCESS, 'success');
    await loadSessions();
  }

  async function handleManageSubmit(event) {
    event.preventDefault();
    if (manageBusy) return;
    const reference = manageRef.value.trim();
    const code = manageCode.value.trim();
    const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    manageRef.removeAttribute('aria-invalid');
    manageCode.removeAttribute('aria-invalid');
    if (!reference || !code) {
      if (!reference) manageRef.setAttribute('aria-invalid', 'true');
      if (!code) manageCode.setAttribute('aria-invalid', 'true');
      manageError.textContent = errorCopy.INVALID_INPUT;
      (!reference ? manageRef : manageCode).focus();
      return;
    }
    if (!demoRequested && !uuidPattern.test(reference)) {
      manageRef.setAttribute('aria-invalid', 'true');
      manageError.textContent = 'Référence invalide. Copie-la telle qu’elle apparaît après ta réservation.';
      manageRef.focus();
      return;
    }

    manageError.textContent = '';
    manageBusy = true;
    manageSubmit.disabled = true;
    manageSubmit.textContent = 'Recherche en cours…';

    let outcome;
    try {
      outcome = await backend.getReservation({ reservationId: reference, token: code });
    } catch {
      outcome = { ok: false, code: 'BACKEND_ERROR' };
    }

    manageBusy = false;
    manageSubmit.disabled = false;
    manageSubmit.textContent = 'Retrouver ma réservation';

    if (!outcome.ok) {
      manageError.textContent = outcome.message || errorCopy[outcome.code] || errorCopy.RESERVATION_NOT_FOUND;
      return;
    }

    const reservation = outcome.reservation;
    manageRef.value = '';
    manageCode.value = '';
    const name = `${reservation.first_name ?? ''} ${reservation.last_name ?? ''}`.trim();
    showReservation(
      {
        reservationId: reservation.reservation_id,
        token: code,
        sessionId: reservation.session_id,
        bikeNumber: reservation.bike_number,
        name: name || '—',
        startsAt: reservation.starts_at,
        canManage: Boolean(reservation.can_manage),
      },
      { focus: true },
    );
    setResultStatus('Réservation retrouvée.', 'success');
  }

  /* ── Booking form handlers ─────────────────────────────────────────────── */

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
      let bookingError = errorCopy[booking.code] || errorCopy.BOOKING_FAILED;
      if (booking.code === 'ALREADY_RESERVED') {
        bookingError = booking.existingBike
          ? `Tu as déjà le vélo ${booking.existingBike} réservé pour cette séance. Utilise « Gérer ma réservation » avec ta référence et ton code pour le changer ou l’annuler.`
          : errorCopy.ALREADY_RESERVED;
      }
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
    showReservation(
      {
        reservationId: booking.reservationId,
        token: booking.cancellationToken,
        sessionId: selectedSessionId,
        bikeNumber: confirmedBike,
        name: fullName,
        startsAt: currentSession?.starts_at || null,
        canManage: true,
      },
      { focus: true },
    );
    await loadAvailability(selectedSessionId);
  });

  /* ── Reservation management controls ───────────────────────────────────── */

  changeBikes.addEventListener('click', (event) => {
    const button = event.target.closest('button[data-bike]');
    if (!button || button.disabled) return;
    changeSelectedBike = Number(button.dataset.bike);
    changeBikeButtons.forEach((bike) => {
      const bikeNumber = Number(bike.dataset.bike);
      const selected = bikeNumber === changeSelectedBike;
      bike.classList.toggle('is-selected', selected);
      bike.setAttribute('aria-pressed', String(selected));
      const stateLabel = bike.querySelector('.spinning__bike-state');
      if (stateLabel && !bike.classList.contains('is-reserved')) {
        if (selected) stateLabel.textContent = bike.classList.contains('is-current') ? 'Actuel' : 'Ton choix';
        else stateLabel.textContent = bike.classList.contains('is-current') ? 'Actuel' : 'Disponible';
      }
    });
    changeError.textContent = '';
    changeConfirm.disabled =
      !activeReservation?.canManage ||
      !changeSelectedBike ||
      changeSelectedBike === activeReservation?.bikeNumber;
  });

  changeConfirm.addEventListener('click', handleChangeConfirm);
  changeCancel.addEventListener('click', () => {
    changePanel.hidden = true;
    changeError.textContent = '';
    setResultStatus('');
  });

  changeToggle.addEventListener('click', openChangePanel);
  cancelStart.addEventListener('click', openCancelPanel);
  cancelConfirm.addEventListener('click', handleCancelConfirm);
  cancelBack.addEventListener('click', () => {
    cancelPanel.hidden = true;
    cancelError.textContent = '';
    setResultStatus('');
  });

  manageToggle?.addEventListener('click', () => {
    setManageOpen(!manageOpen, { focus: !manageOpen });
  });

  [manageRef, manageCode].forEach((input) => {
    input.addEventListener('input', () => {
      input.removeAttribute('aria-invalid');
      if (manageError.textContent) manageError.textContent = '';
    });
  });

  manageForm.addEventListener('submit', handleManageSubmit);

  editButton.addEventListener('click', async () => {
    result.hidden = true;
    form.hidden = false;
    resetManagePanels();
    setResultStatus('');
    if (activeReservation) {
      const hasOption = [...sessionSelect.options].some(
        (option) => option.value === activeReservation.sessionId,
      );
      if (hasOption) {
        sessionSelect.value = activeReservation.sessionId;
        await loadAvailability(activeReservation.sessionId);
      } else {
        await loadSessions();
      }
    } else {
      await loadSessions();
    }
    updateName();
    firstNameInput.focus();
  });

  renderBikeGrid([], { unavailable: true });
  loadSessions();
}
