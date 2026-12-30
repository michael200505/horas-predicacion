const STORAGE_KEY = 'predicacion_records_v1';
const REVISITS_KEY = 'predicacion_revisits_v1';
const STUDIES_COUNT_KEY = 'predicacion_studies_count_v1';
const ACTIVE_SESSION_KEY = 'predicacion_active_start_v1';
const GOAL_KEY = 'predicacion_goal_hours_v1';
const USER_NAME_KEY = 'predicacion_user_name_v1';

const MONTHS_ES = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
];

const DAYS_ES = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];

// Estado en memoria
let records = loadJSON(STORAGE_KEY, []);
let revisits = loadJSON(REVISITS_KEY, []);
let studiesByMonth = loadJSON(STUDIES_COUNT_KEY, {});
let activeStart = loadActiveStart();
let monthlyGoalHours = loadGoal();
let userName = localStorage.getItem(USER_NAME_KEY) || '';
let editingRecordId = null;
let timerInterval = null;

const nowInit = new Date();
let selectedYear = nowInit.getFullYear();
let selectedMonth = nowInit.getMonth();

// Elementos del DOM
const headerGreeting = document.getElementById('header-greeting');
const statusBadge = document.getElementById('status-badge');
const btnTimerToggle = document.getElementById('btn-timer-toggle');
const timerIcon = document.getElementById('timer-icon');
const timerLabel = document.getElementById('timer-label');
const timerDisplay = document.getElementById('timer-display');
const statusDot = document.getElementById('status-dot');
const timerStatusLabel = document.getElementById('timer-status-label');
const timerMonthLabel = document.getElementById('timer-month-label');
const timerMonthTotal = document.getElementById('timer-month-total');
const revisitReminderBanner = document.getElementById('revisit-reminder-banner');
const revisitReminderText = document.getElementById('revisit-reminder-text');
const dailyMessageCard = document.getElementById('daily-message-card');
const dailyMessageBody = document.getElementById('daily-message-body');
const lastRecordCard = document.getElementById('last-record-card');
const lastRecordText = document.getElementById('last-record-text');

const revisitForm = document.getElementById('revisit-form');
const revisitNameInput = document.getElementById('revisit-name-input');
const revisitPlaceInput = document.getElementById('revisit-place-input');
const revisitNextDateInput = document.getElementById('revisit-next-date-input');
const revisitNextTimeInput = document.getElementById('revisit-next-time-input');
const revisitNotesInput = document.getElementById('revisit-notes-input');
const revisitsList = document.getElementById('revisits-list');

const historyMonthTitle = document.getElementById('history-month-title');
const summaryTotal = document.getElementById('summary-total');
const statDays = document.getElementById('stat-days');
const statSessions = document.getElementById('stat-sessions');
const statGoal = document.getElementById('stat-goal');
const studiesMonthLabel = document.getElementById('studies-month-label');
const selectStudiesCount = document.getElementById('select-studies-count');
const theocraticRange = document.getElementById('theocratic-range');
const theocraticTotal = document.getElementById('theocratic-total');
const recordsList = document.getElementById('records-list');
const monthlyMessageCard = document.getElementById('monthly-message-card');
const monthlyMessageTitle = document.getElementById('monthly-message-title');
const monthlyMessageBody = document.getElementById('monthly-message-body');

const welcomeModal = document.getElementById('welcome-modal');
const welcomeForm = document.getElementById('welcome-form');
const welcomeNameInput = document.getElementById('welcome-name-input');

const stopConfirmModal = document.getElementById('stop-confirm-modal');
const stopConfirmText = document.getElementById('stop-confirm-text');
const stopRevisitCheck = document.getElementById('stop-revisit-check');
const stopRevisitFields = document.getElementById('stop-revisit-fields');
const stopRevisitName = document.getElementById('stop-revisit-name');
const stopRevisitPlace = document.getElementById('stop-revisit-place');
const stopRevisitNextDate = document.getElementById('stop-revisit-next-date');
const stopRevisitNextTime = document.getElementById('stop-revisit-next-time');
const stopRevisitNotes = document.getElementById('stop-revisit-notes');

const manualModal = document.getElementById('manual-modal');
const manualModalTitle = document.getElementById('manual-modal-title');
const btnSubmitManual = document.getElementById('btn-submit-manual');
const manualForm = document.getElementById('manual-form');
const manualDate = document.getElementById('manual-date');
const manualStart = document.getElementById('manual-start');
const manualEnd = document.getElementById('manual-end');
const manualNote = document.getElementById('manual-note');
const manualDurationPreview = document.getElementById('manual-duration-preview');

const inputUserNameSettings = document.getElementById('input-user-name-settings');
const inputMonthlyGoal = document.getElementById('input-monthly-goal');
const toastEl = document.getElementById('toast');

// ---- Inicialización ----
registerServiceWorker();
updateOnlineStatus();
window.addEventListener('online', updateOnlineStatus);
window.addEventListener('offline', updateOnlineStatus);

inputMonthlyGoal.value = monthlyGoalHours;
inputUserNameSettings.value = userName;
updateGreetingUI();

if (!userName) {
  welcomeModal.classList.remove('hidden');
}

updateTimerUI();
renderAll();

// ---- Service Worker ----
function registerServiceWorker() {
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }
}

function updateOnlineStatus() {
  if (navigator.onLine) {
    statusBadge.textContent = 'En línea';
    statusBadge.className = 'badge badge-online';
  } else {
    statusBadge.textContent = 'Sin conexión (Offline)';
    statusBadge.className = 'badge badge-offline';
  }
}

function updateGreetingUI() {
  headerGreeting.textContent = userName ? `Hola, ${userName}` : '';
}

// ---- Nombre de usuario ----
welcomeForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const val = welcomeNameInput.value.trim();
  if (!val) return;
  userName = val;
  localStorage.setItem(USER_NAME_KEY, userName);
  inputUserNameSettings.value = userName;
  updateGreetingUI();
  welcomeModal.classList.add('hidden');
  renderAll();
});

document.getElementById('btn-save-name-settings').addEventListener('click', () => {
  const val = inputUserNameSettings.value.trim();
  if (!val) {
    showToast('Escribe un nombre válido');
    return;
  }
  userName = val;
  localStorage.setItem(USER_NAME_KEY, userName);
  updateGreetingUI();
  renderAll();
  showToast('Nombre actualizado');
});

// ---- Almacenamiento ----
function loadJSON(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key)) || fallback;
  } catch {
    return fallback;
  }
}

function saveJSON(key, val) {
  localStorage.setItem(key, JSON.stringify(val));
}

function loadActiveStart() {
  const val = localStorage.getItem(ACTIVE_SESSION_KEY);
  return val ? Number(val) : null;
}

function saveActiveStart(ts) {
  if (ts === null) {
    localStorage.removeItem(ACTIVE_SESSION_KEY);
  } else {
    localStorage.setItem(ACTIVE_SESSION_KEY, String(ts));
  }
}

function loadGoal() {
  const val = Number(localStorage.getItem(GOAL_KEY));
  return val > 0 ? val : 15;
}

function getMonthKey(year, month) {
  return `${year}-${String(month + 1).padStart(2, '0')}`;
}

// ---- Navegación ----
document.querySelectorAll('.nav-btn').forEach((btn) => {
  btn.addEventListener('click', () => switchView(btn.dataset.target));
});

lastRecordCard.addEventListener('click', () => switchView('view-history'));

function switchView(viewId) {
  document.querySelectorAll('.view').forEach((v) => v.classList.remove('active'));
  document.querySelectorAll('.nav-btn').forEach((b) => b.classList.remove('active'));

  document.getElementById(viewId).classList.add('active');
  const activeBtn = document.querySelector(`.nav-btn[data-target="${viewId}"]`);
  if (activeBtn) activeBtn.classList.add('active');

  renderAll();
}

// ---- Casilla desplegable de revisita en modal ----
stopRevisitCheck.addEventListener('change', () => {
  const show = stopRevisitCheck.checked;
  stopRevisitFields.classList.toggle('hidden', !show);
  if (show && !stopRevisitNextDate.value) {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    stopRevisitNextDate.value = formatDateISO(tomorrow);
    stopRevisitNextTime.value = '10:00';
  }
});

// ---- Revisitas ----
revisitForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const name = revisitNameInput.value.trim();
  if (!name) return;

  const nextDateVal = revisitNextDateInput.value
    ? (revisitNextTimeInput.value
        ? `${revisitNextDateInput.value}T${revisitNextTimeInput.value}`
        : revisitNextDateInput.value)
    : '';

  revisits.unshift({
    id: 'rev_' + Date.now(),
    date: formatDateISO(new Date()),
    name,
    place: revisitPlaceInput.value.trim(),
    nextDate: nextDateVal,
    notes: revisitNotesInput.value.trim()
  });
  saveJSON(REVISITS_KEY, revisits);
  revisitNameInput.value = '';
  revisitPlaceInput.value = '';
  revisitNextDateInput.value = '';
  revisitNextTimeInput.value = '';
  revisitNotesInput.value = '';
  renderAll();
  showToast('Revisita guardada');
});

function formatReadableDateTime(isoVal) {
  if (!isoVal) return '';
  const [datePart, timePart] = isoVal.split('T');
  const base = formatReadableDate(datePart);
  return timePart ? `${base} • ${timePart.slice(0, 5)}` : base;
}

function downloadRevisitICS(rev) {
  if (!rev.nextDate) return;
  const [datePart, timePart] = rev.nextDate.split('T');
  const dateCompact = datePart.replace(/-/g, '');
  const title = `Revisitar a ${rev.name}${rev.place ? ' (' + rev.place + ')' : ''}`;
  const desc = (rev.notes || 'Recordatorio de revisita').replace(/\n/g, '\\n');

  let dtStartLine = `DTSTART;VALUE=DATE:${dateCompact}`;
  if (timePart) {
    const timeCompact = timePart.slice(0, 5).replace(':', '') + '00';
    dtStartLine = `DTSTART:${dateCompact}T${timeCompact}`;
  }

  const ics = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Mi Predicacion//ES',
    'BEGIN:VEVENT',
    `UID:${rev.id}@mipredicacion`,
    dtStartLine,
    `SUMMARY:${title}`,
    `DESCRIPTION:${desc}`,
    'BEGIN:VALARM',
    'TRIGGER:-P1D',
    'ACTION:DISPLAY',
    `DESCRIPTION:Mañana toca ${title}`,
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR'
  ].join('\r\n');

  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `revisita-${rev.name.toLowerCase().replace(/\s+/g, '-')}.ics`;
  a.click();
  URL.revokeObjectURL(url);
  showToast('Abriendo calendario...');
}

function renderRevisitReminderBanner() {
  const today = new Date();
  const todayISO = formatDateISO(today);
  const tomorrow = new Date(today);
  tomorrow.setDate(today.getDate() + 1);
  const tomorrowISO = formatDateISO(tomorrow);

  const upcoming = revisits.filter((r) => {
    if (!r.nextDate) return false;
    const onlyDate = r.nextDate.split('T')[0];
    return onlyDate === todayISO || onlyDate === tomorrowISO;
  });

  if (upcoming.length === 0) {
    revisitReminderBanner.classList.add('hidden');
    return;
  }

  revisitReminderText.innerHTML = upcoming.map((r) => {
    const [onlyDate, timePart] = r.nextDate.split('T');
    const when = onlyDate === todayISO ? 'Hoy' : 'Mañana';
    const hora = timePart ? ` a las ${timePart.slice(0, 5)}` : '';
    const placeTxt = r.place ? ` (${escapeHtml(r.place)})` : '';
    return `• <strong>${when}${hora}:</strong> ${escapeHtml(r.name)}${placeTxt}`;
  }).join('<br />');
  revisitReminderBanner.classList.remove('hidden');
}

function renderRevisits() {
  renderRevisitReminderBanner();

  if (revisits.length === 0) {
    revisitsList.innerHTML = '<div class="empty-state">Aún no tienes revisitas anotadas.</div>';
    return;
  }

  revisitsList.innerHTML = revisits.map((rev) => `
    <div class="record-item" style="flex-direction: column; align-items: stretch;">
      <div style="display: flex; justify-content: space-between; align-items: flex-start; gap: 8px;">
        <div>
          <div class="record-date">${escapeHtml(rev.name)} ${rev.place ? `• <span style="color: var(--primary); font-weight: 600;">${escapeHtml(rev.place)}</span>` : ''}</div>
          <div class="record-time">Anotada el ${formatReadableDate(rev.date)}</div>
          ${rev.nextDate ? `<div class="study-tag">Próxima visita: ${formatReadableDateTime(rev.nextDate)}</div>` : ''}
          ${rev.notes ? `<div class="record-note">${escapeHtml(rev.notes)}</div>` : ''}
        </div>
        <button class="btn-icon-action btn-delete-revisit" data-id="${rev.id}" type="button" aria-label="Eliminar">🗑</button>
      </div>
      ${rev.nextDate ? `<button class="btn-outline btn-calendar-ics" data-id="${rev.id}" type="button" style="margin-top: 8px; padding: 8px 12px; font-size: 0.84rem;">📅 Recordar 1 día antes en Calendario</button>` : ''}
    </div>
  `).join('');

  revisitsList.querySelectorAll('.btn-delete-revisit').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (confirm('¿Eliminar esta revisita?')) {
        revisits = revisits.filter((r) => r.id !== btn.dataset.id);
        saveJSON(REVISITS_KEY, revisits);
        renderRevisits();
        showToast('Revisita eliminada');
      }
    });
  });

  revisitsList.querySelectorAll('.btn-calendar-ics').forEach((btn) => {
    btn.addEventListener('click', () => {
      const rev = revisits.find((r) => r.id === btn.dataset.id);
      if (rev) downloadRevisitICS(rev);
    });
  });
}

// ---- Cursos bíblicos (selector 0 - 15 por mes) ----
selectStudiesCount.addEventListener('change', () => {
  const key = getMonthKey(selectedYear, selectedMonth);
  studiesByMonth[key] = Number(selectStudiesCount.value) || 0;
  saveJSON(STUDIES_COUNT_KEY, studiesByMonth);
  showToast('Cursos bíblicos actualizados');
});

// ---- Cronómetro con confirmación anti-error ----
btnTimerToggle.addEventListener('click', () => {
  if (!activeStart) {
    activeStart = Date.now();
    saveActiveStart(activeStart);
    dailyMessageCard.classList.add('hidden');
    updateTimerUI();
    showToast('Cronómetro iniciado');
  } else {
    const durationMin = Math.max(1, Math.round((Date.now() - activeStart) / 60000));
    stopConfirmText.textContent = `Iniciaste a las ${formatTimeHM(new Date(activeStart))} (${formatDuration(durationMin)}). ¿Qué deseas hacer?`;
    stopRevisitCheck.checked = false;
    stopRevisitFields.classList.add('hidden');
    stopRevisitName.value = '';
    stopRevisitPlace.value = '';
    stopRevisitNextDate.value = '';
    stopRevisitNextTime.value = '';
    stopRevisitNotes.value = '';
    stopConfirmModal.classList.remove('hidden');
  }
});

document.getElementById('btn-continue-timer').addEventListener('click', () => {
  stopConfirmModal.classList.add('hidden');
  showToast('El cronómetro sigue corriendo');
});

document.getElementById('btn-confirm-stop').addEventListener('click', () => {
  const endTs = Date.now();
  const durationMin = Math.max(1, Math.round((endTs - activeStart) / 60000));
  const startObj = new Date(activeStart);
  const endObj = new Date(endTs);

  records.push({
    id: 'rec_' + Date.now(),
    date: formatDateISO(startObj),
    startTime: formatTimeHM(startObj),
    endTime: formatTimeHM(endObj),
    durationMinutes: durationMin,
    note: ''
  });
  saveJSON(STORAGE_KEY, records);

  if (stopRevisitCheck.checked && stopRevisitName.value.trim()) {
    const nextDateVal = stopRevisitNextDate.value
      ? (stopRevisitNextTime.value
          ? `${stopRevisitNextDate.value}T${stopRevisitNextTime.value}`
          : stopRevisitNextDate.value)
      : '';

    revisits.unshift({
      id: 'rev_' + Date.now(),
      date: formatDateISO(startObj),
      name: stopRevisitName.value.trim(),
      place: stopRevisitPlace.value.trim(),
      nextDate: nextDateVal,
      notes: stopRevisitNotes.value.trim()
    });
    saveJSON(REVISITS_KEY, revisits);
  }

  activeStart = null;
  saveActiveStart(null);
  stopConfirmModal.classList.add('hidden');
  updateTimerUI();
  renderAll();

  const namePrefix = userName ? `${userName}, ` : '';
  const extra = (stopRevisitCheck.checked && stopRevisitName.value.trim())
    ? ` y revisita a ${stopRevisitName.value.trim()} guardada`
    : '';
  dailyMessageBody.textContent = `${namePrefix}tiempo guardado: ${formatDuration(durationMin)}${extra}. ¡Cada minuto cuenta!`;
  dailyMessageCard.classList.remove('hidden');
  showToast('Jornada guardada');
});

document.getElementById('btn-discard-timer').addEventListener('click', () => {
  if (confirm('¿Seguro que deseas descartar esta sesión sin guardarla?')) {
    activeStart = null;
    saveActiveStart(null);
    stopConfirmModal.classList.add('hidden');
    updateTimerUI();
    showToast('Sesión descartada');
  }
});

function updateTimerUI() {
  if (timerInterval) {
    clearInterval(timerInterval);
    timerInterval = null;
  }

  if (activeStart) {
    btnTimerToggle.classList.remove('stopped');
    btnTimerToggle.classList.add('running');
    timerIcon.textContent = '■';
    timerLabel.innerHTML = 'DETENER<br />PREDICACIÓN';
    statusDot.classList.add('running');
    timerStatusLabel.textContent = `En curso desde las ${formatTimeHM(new Date(activeStart))}`;

    const tick = () => {
      const elapsedSec = Math.floor((Date.now() - activeStart) / 1000);
      timerDisplay.textContent = formatChrono(elapsedSec);
    };
    tick();
    timerInterval = setInterval(tick, 1000);
  } else {
    btnTimerToggle.classList.remove('running');
    btnTimerToggle.classList.add('stopped');
    timerIcon.textContent = '▶';
    timerLabel.innerHTML = 'INICIAR<br />PREDICACIÓN';
    timerDisplay.textContent = '00:00:00';
    statusDot.classList.remove('running');
    timerStatusLabel.textContent = 'En pausa / Detenido';
  }
}

// ---- Modal de Registro Manual y Edición ----
document.getElementById('btn-open-manual').addEventListener('click', () => {
  editingRecordId = null;
  manualModalTitle.textContent = 'Agregar Tiempo Manual';
  btnSubmitManual.textContent = 'Guardar Registro';

  const today = new Date();
  manualDate.value = formatDateISO(today);
  manualStart.value = '08:30';
  manualEnd.value = '10:00';
  manualNote.value = '';
  updateManualDurationPreview();
  manualModal.classList.remove('hidden');
});

function openEditModal(recordId) {
  const rec = records.find((r) => r.id === recordId);
  if (!rec) return;

  editingRecordId = recordId;
  manualModalTitle.textContent = 'Editar Registro';
  btnSubmitManual.textContent = 'Guardar Cambios';

  manualDate.value = rec.date;
  manualStart.value = rec.startTime;
  manualEnd.value = rec.endTime;
  manualNote.value = rec.note || '';
  updateManualDurationPreview();
  manualModal.classList.remove('hidden');
}

document.getElementById('btn-close-manual').addEventListener('click', () => {
  manualModal.classList.add('hidden');
  editingRecordId = null;
});

manualStart.addEventListener('change', updateManualDurationPreview);
manualEnd.addEventListener('change', updateManualDurationPreview);

function updateManualDurationPreview() {
  const mins = calcMinutesBetween(manualStart.value, manualEnd.value);
  if (mins <= 0) {
    manualDurationPreview.textContent = 'La hora de fin debe ser mayor a la de inicio';
  } else {
    manualDurationPreview.textContent = `Duración: ${formatDuration(mins)}`;
  }
}

manualForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const mins = calcMinutesBetween(manualStart.value, manualEnd.value);
  if (mins <= 0) {
    showToast('Verifica la hora de inicio y fin');
    return;
  }

  if (editingRecordId) {
    const idx = records.findIndex((r) => r.id === editingRecordId);
    if (idx !== -1) {
      records[idx] = {
        ...records[idx],
        date: manualDate.value,
        startTime: manualStart.value,
        endTime: manualEnd.value,
        durationMinutes: mins,
        note: manualNote.value.trim()
      };
      showToast('Registro actualizado');
    }
    editingRecordId = null;
  } else {
    records.push({
      id: 'rec_' + Date.now(),
      date: manualDate.value,
      startTime: manualStart.value,
      endTime: manualEnd.value,
      durationMinutes: mins,
      note: manualNote.value.trim()
    });
    dailyMessageBody.textContent = `Registro manual guardado: ${formatDuration(mins)}. ¡Cada minuto cuenta!`;
    dailyMessageCard.classList.remove('hidden');
    showToast('Registro guardado');
  }

  saveJSON(STORAGE_KEY, records);
  manualModal.classList.add('hidden');
  renderAll();
});

// ---- Navegación de meses ----
document.getElementById('btn-prev-month').addEventListener('click', () => {
  selectedMonth--;
  if (selectedMonth < 0) {
    selectedMonth = 11;
    selectedYear--;
  }
  renderHistory();
});

document.getElementById('btn-next-month').addEventListener('click', () => {
  selectedMonth++;
  if (selectedMonth > 11) {
    selectedMonth = 0;
    selectedYear++;
  }
  renderHistory();
});

// ---- Renderizado ----
function renderAll() {
  renderTimerSummary();
  renderRevisits();
  renderHistory();
}

function getRecordsForMonth(year, month) {
  return records
    .filter((r) => {
      const [y, m] = r.date.split('-').map(Number);
      return y === year && (m - 1) === month;
    })
    .sort((a, b) => (b.date + b.startTime).localeCompare(a.date + a.startTime));
}

function getTotalMinutes(list) {
  return list.reduce((sum, r) => sum + (Number(r.durationMinutes) || 0), 0);
}

function getTheocraticTotalMinutes(year, month) {
  const startYear = month >= 8 ? year : year - 1;
  const startKey = `${startYear}-09-01`;
  const endKey = `${startYear + 1}-08-31`;
  const totalMin = records
    .filter((r) => r.date >= startKey && r.date <= endKey)
    .reduce((sum, r) => sum + (Number(r.durationMinutes) || 0), 0);
  return { startYear, endYear: startYear + 1, totalMin };
}

function renderTimerSummary() {
  const now = new Date();
  const currentMonthRecords = getRecordsForMonth(now.getFullYear(), now.getMonth());
  const totalMin = getTotalMinutes(currentMonthRecords);

  timerMonthLabel.textContent = `${MONTHS_ES[now.getMonth()]} ${now.getFullYear()}`;
  timerMonthTotal.textContent = `Total este mes: ${formatDuration(totalMin)}`;

  if (records.length > 0) {
    const sorted = [...records].sort((a, b) => (b.date + b.startTime).localeCompare(a.date + a.startTime));
    const last = sorted[0];
    lastRecordText.textContent = `${formatReadableDate(last.date)} • ${formatDuration(last.durationMinutes)}`;
  } else {
    lastRecordText.textContent = 'Aún no hay registros guardados';
  }
}

function renderHistory() {
  historyMonthTitle.textContent = `${MONTHS_ES[selectedMonth]} ${selectedYear}`;
  const monthRecords = getRecordsForMonth(selectedYear, selectedMonth);
  const totalMin = getTotalMinutes(monthRecords);
  const uniqueDays = new Set(monthRecords.map((r) => r.date)).size;
  const mKey = getMonthKey(selectedYear, selectedMonth);
  const studiesCount = Number(studiesByMonth[mKey]) || 0;
  const theo = getTheocraticTotalMinutes(selectedYear, selectedMonth);

  summaryTotal.textContent = formatDuration(totalMin);
  statDays.textContent = uniqueDays;
  statSessions.textContent = monthRecords.length;
  statGoal.textContent = `${monthlyGoalHours}h`;

  studiesMonthLabel.textContent = MONTHS_ES[selectedMonth];
  selectStudiesCount.value = String(studiesCount);

  theocraticRange.textContent = `Sep ${theo.startYear} - Ago ${theo.endYear}`;
  theocraticTotal.textContent = `${formatDuration(theo.totalMin)} acumulados`;

  renderMonthlyMessage(selectedYear, selectedMonth, totalMin, uniqueDays);

  if (monthRecords.length === 0) {
    recordsList.innerHTML = '<div class="empty-state">No hay registros en este mes todavía.</div>';
    return;
  }

  recordsList.innerHTML = monthRecords.map((r) => `
    <div class="record-item">
      <div>
        <div class="record-date">${formatReadableDate(r.date)}</div>
        <div class="record-time">${r.startTime} - ${r.endTime} • <strong>${formatDuration(r.durationMinutes)}</strong></div>
        ${r.note ? `<div class="record-note">${escapeHtml(r.note)}</div>` : ''}
      </div>
      <div class="record-actions">
        <button class="btn-icon-action btn-edit" data-id="${r.id}" type="button" aria-label="Editar">✏️</button>
        <button class="btn-icon-action btn-delete" data-id="${r.id}" type="button" aria-label="Eliminar">🗑</button>
      </div>
    </div>
  `).join('');

  recordsList.querySelectorAll('.btn-edit').forEach((btn) => {
    btn.addEventListener('click', () => openEditModal(btn.dataset.id));
  });

  recordsList.querySelectorAll('.btn-delete').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (confirm('¿Eliminar este registro?')) {
        records = records.filter((r) => r.id !== btn.dataset.id);
        saveJSON(STORAGE_KEY, records);
        renderAll();
        showToast('Registro eliminado');
      }
    });
  });
}

function renderMonthlyMessage(year, month, currentMin, uniqueDays) {
  if (currentMin === 0) {
    monthlyMessageCard.classList.add('hidden');
    return;
  }

  const prevMonth = month === 0 ? 11 : month - 1;
  const prevYear = month === 0 ? year - 1 : year;
  const prevMin = getTotalMinutes(getRecordsForMonth(prevYear, prevMonth));

  const now = new Date();
  const isCurrentMonth = year === now.getFullYear() && month === now.getMonth();
  const isNearEndOfMonth = now.getDate() >= 28;
  const nameSuffix = userName ? `, ${userName}` : '';

  monthlyMessageCard.className = 'message-card';

  if (prevMin === 0) {
    monthlyMessageCard.classList.add('message-encourage');
    monthlyMessageTitle.textContent = `🌱 ¡Buen comienzo${nameSuffix}!`;
    monthlyMessageBody.textContent = `Llevas ${formatDuration(currentMin)} en ${uniqueDays} día(s) registrado(s). Todo esfuerzo sincero cuenta mucho.`;
    return;
  }

  if (currentMin >= prevMin) {
    const diff = currentMin - prevMin;
    monthlyMessageCard.classList.add('message-celebrate');
    monthlyMessageTitle.textContent = `🎉 ¡Felicidades${nameSuffix}!`;
    monthlyMessageBody.textContent = diff > 0
      ? `Este mes sumaste ${formatDuration(currentMin)} (+${formatDuration(diff)} respecto al mes pasado). ¡Gracias por tu dedicación constante!`
      : `Igualaste tu marca del mes pasado con ${formatDuration(currentMin)}. ¡Excelente constancia!`;
  } else if (!isCurrentMonth || isNearEndOfMonth) {
    monthlyMessageCard.classList.add('message-encourage');
    monthlyMessageTitle.textContent = `💙 Cada esfuerzo cuenta${nameSuffix}`;
    monthlyMessageBody.textContent = `Mes cerrado con ${formatDuration(currentMin)}. Cada circunstancia es diferente y todo esfuerzo sincero vale mucho. ¡Mucho ánimo para el próximo mes!`;
  } else {
    monthlyMessageCard.classList.add('message-encourage');
    monthlyMessageTitle.textContent = `✨ ¡Vas muy bien${nameSuffix}!`;
    monthlyMessageBody.textContent = `Has salido ${uniqueDays} día(s) este mes y sumas ${formatDuration(currentMin)}. La constancia es lo que más cuenta.`;
  }
}

// ---- Generador de Imagen en Cuadro (<canvas>) y Compartir ----
function generateReportCanvas(monthRecords, totalMin, uniqueDays, studiesCount, theo) {
  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 1350;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#f4f7f8';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.roundRect(70, 80, 940, 1190, 40);
  ctx.fill();

  ctx.textAlign = 'center';
  ctx.fillStyle = '#1f4e5a';
  ctx.font = 'bold 54px system-ui, -apple-system, sans-serif';
  ctx.fillText('INFORME DE PREDICACIÓN', 540, 210);

  ctx.fillStyle = '#536b72';
  ctx.font = '40px system-ui, -apple-system, sans-serif';
  ctx.fillText(`${MONTHS_ES[selectedMonth]} ${selectedYear}`, 540, 275);

  ctx.fillStyle = '#e6f2f5';
  ctx.beginPath();
  ctx.roundRect(220, 320, 640, 74, 37);
  ctx.fill();
  ctx.fillStyle = '#2c7a8c';
  ctx.font = 'bold 34px system-ui, -apple-system, sans-serif';
  ctx.fillText(`Publicador: ${userName || 'Sin nombre'}`, 540, 369);

  ctx.fillStyle = '#1b3d46';
  ctx.font = 'bold 124px system-ui, -apple-system, sans-serif';
  ctx.fillText(formatDuration(totalMin), 540, 540);
  ctx.fillStyle = '#536b72';
  ctx.font = '32px system-ui, -apple-system, sans-serif';
  ctx.fillText('Horas totales predicadas', 540, 595);

  const drawStatBox = (x, y, value, label) => {
    ctx.fillStyle = '#f8fbfc';
    ctx.strokeStyle = '#d7e3e6';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(x, y, 390, 175, 24);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#2c7a8c';
    ctx.font = 'bold 64px system-ui, -apple-system, sans-serif';
    ctx.fillText(String(value), x + 195, y + 88);
    ctx.fillStyle = '#536b72';
    ctx.font = '28px system-ui, -apple-system, sans-serif';
    ctx.fillText(label, x + 195, y + 138);
  };

  drawStatBox(125, 650, studiesCount, 'Cursos bíblicos');
  drawStatBox(565, 650, uniqueDays, 'Días predicados');
  drawStatBox(125, 855, monthRecords.length, 'Sesiones');
  drawStatBox(565, 855, `${monthlyGoalHours}h`, 'Meta mensual');

  ctx.fillStyle = '#e6f2f5';
  ctx.beginPath();
  ctx.roundRect(125, 1070, 830, 100, 22);
  ctx.fill();
  ctx.fillStyle = '#1f4e5a';
  ctx.font = 'bold 30px system-ui, -apple-system, sans-serif';
  ctx.fillText(`Año teocrático (Sep ${theo.startYear} - Ago ${theo.endYear})`, 540, 1112);
  ctx.font = '28px system-ui, -apple-system, sans-serif';
  ctx.fillText(`${formatDuration(theo.totalMin)} acumulados`, 540, 1152);

  ctx.fillStyle = '#7c9096';
  ctx.font = '26px system-ui, -apple-system, sans-serif';
  ctx.fillText('Mi Predicación', 540, 1225);

  return canvas;
}

document.getElementById('btn-share-report').addEventListener('click', () => {
  const monthRecords = getRecordsForMonth(selectedYear, selectedMonth);
  const totalMin = getTotalMinutes(monthRecords);
  const uniqueDays = new Set(monthRecords.map((r) => r.date)).size;
  const mKey = getMonthKey(selectedYear, selectedMonth);
  const studiesCount = Number(studiesByMonth[mKey]) || 0;
  const theo = getTheocraticTotalMinutes(selectedYear, selectedMonth);

  const canvas = generateReportCanvas(monthRecords, totalMin, uniqueDays, studiesCount, theo);
  const caption = `Buenas tardes, adjunto mi *informe de predicación* correspondiente a *${MONTHS_ES[selectedMonth]} ${selectedYear}*.\n\n• *Participación:* Sí\n• *Horas:* ${formatDuration(totalMin)}\n• *Cursos bíblicos:* ${studiesCount}\n\n¡Saludos!`;

  canvas.toBlob(async (blob) => {
    const fileName = `informe-${MONTHS_ES[selectedMonth].toLowerCase()}-${selectedYear}.png`;
    const file = new File([blob], fileName, { type: 'image/png' });

    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try {
        await navigator.share({ files: [file], text: caption });
      } catch (err) {
        if (err.name !== 'AbortError') showToast('No se pudo compartir la imagen');
      }
    } else {
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = fileName;
      link.click();
      showToast('Imagen descargada');
    }
  }, 'image/png');
});

// ---- Copiar solo texto profesional para WhatsApp ----
document.getElementById('btn-copy-whatsapp').addEventListener('click', () => {
  const monthRecords = getRecordsForMonth(selectedYear, selectedMonth);
  const totalMin = getTotalMinutes(monthRecords);
  const uniqueDays = new Set(monthRecords.map((r) => r.date)).size;
  const mKey = getMonthKey(selectedYear, selectedMonth);
  const studiesCount = Number(studiesByMonth[mKey]) || 0;
  const theo = getTheocraticTotalMinutes(selectedYear, selectedMonth);

  const text = `*INFORME DE PREDICACIÓN*\n` +
    `*Mes:* ${MONTHS_ES[selectedMonth]} ${selectedYear}\n` +
    `*Publicador:* ${userName || 'Sin nombre'}\n\n` +
    `────────────────────\n` +
    `*Participación:* Sí\n` +
    `*Horas:* ${formatDuration(totalMin)}\n` +
    `*Cursos bíblicos:* ${studiesCount}\n` +
    `────────────────────\n\n` +
    `*Detalle adicional:*\n` +
    `• Días predicados: ${uniqueDays}\n` +
    `• Sesiones registradas: ${monthRecords.length}\n` +
    `• Acumulado año teocrático: ${formatDuration(theo.totalMin)}\n\n` +
    `Quedo atento a cualquier confirmación. ¡Saludos!`;

  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).then(() => {
      showToast('Informe copiado para WhatsApp');
    }).catch(() => fallbackCopy(text));
  } else {
    fallbackCopy(text);
  }
});

function fallbackCopy(text) {
  const ta = document.createElement('textarea');
  ta.value = text;
  document.body.appendChild(ta);
  ta.select();
  document.execCommand('copy');
  ta.remove();
  showToast('Informe copiado para WhatsApp');
}

// ---- Ajustes y Respaldo ----
document.getElementById('btn-save-goal').addEventListener('click', () => {
  const val = Number(inputMonthlyGoal.value);
  if (val >= 1) {
    monthlyGoalHours = val;
    localStorage.setItem(GOAL_KEY, String(val));
    renderHistory();
    showToast('Meta actualizada');
  }
});

document.getElementById('btn-export-json').addEventListener('click', () => {
  const data = JSON.stringify({ userName, records, revisits, studiesByMonth, monthlyGoalHours }, null, 2);
  const blob = new Blob([data], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `respaldo-predicacion-${formatDateISO(new Date())}.json`;
  a.click();
  URL.revokeObjectURL(url);
  showToast('Respaldo descargado');
});

document.getElementById('input-import-json').addEventListener('change', (e) => {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const parsed = JSON.parse(reader.result);
      if (Array.isArray(parsed.records)) {
        records = parsed.records;
        saveJSON(STORAGE_KEY, records);
        if (Array.isArray(parsed.revisits)) {
          revisits = parsed.revisits;
          saveJSON(REVISITS_KEY, revisits);
        }
        if (parsed.studiesByMonth && typeof parsed.studiesByMonth === 'object') {
          studiesByMonth = parsed.studiesByMonth;
          saveJSON(STUDIES_COUNT_KEY, studiesByMonth);
        }
        if (parsed.userName) {
          userName = parsed.userName;
          localStorage.setItem(USER_NAME_KEY, userName);
          inputUserNameSettings.value = userName;
          updateGreetingUI();
        }
        if (parsed.monthlyGoalHours) {
          monthlyGoalHours = Number(parsed.monthlyGoalHours);
          localStorage.setItem(GOAL_KEY, String(monthlyGoalHours));
          inputMonthlyGoal.value = monthlyGoalHours;
        }
        renderAll();
        showToast('Respaldo importado');
      } else {
        showToast('Archivo no válido');
      }
    } catch {
      showToast('Error al leer el archivo');
    }
  };
  reader.readAsText(file);
  e.target.value = '';
});

document.getElementById('btn-clear-all').addEventListener('click', () => {
  if (confirm('¿Seguro que deseas borrar TODOS los registros? Esta acción no se puede deshacer.')) {
    records = [];
    saveJSON(STORAGE_KEY, records);
    activeStart = null;
    saveActiveStart(null);
    updateTimerUI();
    renderAll();
    showToast('Todos los registros borrados');
  }
});

// ---- Utilidades ----
function formatDateISO(dateObj) {
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, '0');
  const d = String(dateObj.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function formatTimeHM(dateObj) {
  const h = String(dateObj.getHours()).padStart(2, '0');
  const m = String(dateObj.getMinutes()).padStart(2, '0');
  return `${h}:${m}`;
}

function formatChrono(totalSeconds) {
  const h = String(Math.floor(totalSeconds / 3600)).padStart(2, '0');
  const m = String(Math.floor((totalSeconds % 3600) / 60)).padStart(2, '0');
  const s = String(totalSeconds % 60).padStart(2, '0');
  return `${h}:${m}:${s}`;
}

function formatDuration(totalMinutes) {
  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  return `${h}h ${String(m).padStart(2, '0')}m`;
}

function calcMinutesBetween(startStr, endStr) {
  if (!startStr || !endStr) return 0;
  const [sh, sm] = startStr.split(':').map(Number);
  const [eh, em] = endStr.split(':').map(Number);
  return (eh * 60 + em) - (sh * 60 + sm);
}

function formatReadableDate(isoDate) {
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  const dayName = DAYS_ES[dt.getDay()];
  const monthShort = MONTHS_ES[m - 1].slice(0, 3);
  return `${dayName}, ${d} ${monthShort}`;
}

function escapeHtml(str) {
  return str.replace(/[&<>"']/g, (ch) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  }[ch]));
}

let toastTimeout = null;
function showToast(msg) {
  toastEl.textContent = msg;
  toastEl.classList.remove('hidden');
  if (toastTimeout) clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => {
    toastEl.classList.add('hidden');
  }, 2400);
}