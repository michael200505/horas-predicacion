const STORAGE_KEY = 'predicacion_records_v1';
const ACTIVE_SESSION_KEY = 'predicacion_active_start_v1';
const GOAL_KEY = 'predicacion_goal_hours_v1';
const USER_NAME_KEY = 'predicacion_user_name_v1';

const MONTHS_ES = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
];

const DAYS_ES = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];

// Estado en memoria
let records = loadRecords();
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
const dailyMessageCard = document.getElementById('daily-message-card');
const dailyMessageBody = document.getElementById('daily-message-body');
const lastRecordCard = document.getElementById('last-record-card');
const lastRecordText = document.getElementById('last-record-text');

const historyMonthTitle = document.getElementById('history-month-title');
const summaryTotal = document.getElementById('summary-total');
const statDays = document.getElementById('stat-days');
const statSessions = document.getElementById('stat-sessions');
const statGoal = document.getElementById('stat-goal');
const recordsList = document.getElementById('records-list');
const monthlyMessageCard = document.getElementById('monthly-message-card');
const monthlyMessageTitle = document.getElementById('monthly-message-title');
const monthlyMessageBody = document.getElementById('monthly-message-body');

const welcomeModal = document.getElementById('welcome-modal');
const welcomeForm = document.getElementById('welcome-form');
const welcomeNameInput = document.getElementById('welcome-name-input');

const stopConfirmModal = document.getElementById('stop-confirm-modal');
const stopConfirmText = document.getElementById('stop-confirm-text');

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
function loadRecords() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
  } catch {
    return [];
  }
}

function saveRecords() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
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
    stopConfirmModal.classList.remove('hidden');
  }
});

// Opción 1: Seguir predicando (si lo presionó por error)
document.getElementById('btn-continue-timer').addEventListener('click', () => {
  stopConfirmModal.classList.add('hidden');
  showToast('El cronómetro sigue corriendo');
});

// Opción 2: Guardar y terminar
document.getElementById('btn-confirm-stop').addEventListener('click', () => {
  const endTs = Date.now();
  const durationMin = Math.max(1, Math.round((endTs - activeStart) / 60000));
  const startObj = new Date(activeStart);
  const endObj = new Date(endTs);

  const newRecord = {
    id: 'rec_' + Date.now(),
    date: formatDateISO(startObj),
    startTime: formatTimeHM(startObj),
    endTime: formatTimeHM(endObj),
    durationMinutes: durationMin,
    note: ''
  };

  records.push(newRecord);
  saveRecords();

  activeStart = null;
  saveActiveStart(null);
  stopConfirmModal.classList.add('hidden');
  updateTimerUI();
  renderAll();

  const namePrefix = userName ? `${userName}, ` : '';
  dailyMessageBody.textContent = `${namePrefix}tiempo guardado: ${formatDuration(durationMin)} (${newRecord.startTime} - ${newRecord.endTime}). ¡Cada minuto cuenta!`;
  dailyMessageCard.classList.remove('hidden');
  showToast('Jornada guardada');
});

// Opción 3: Descartar sesión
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

  saveRecords();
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

  summaryTotal.textContent = formatDuration(totalMin);
  statDays.textContent = uniqueDays;
  statSessions.textContent = monthRecords.length;
  statGoal.textContent = `${monthlyGoalHours}h`;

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
        saveRecords();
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

// ---- Copiar informe para WhatsApp ----
document.getElementById('btn-copy-whatsapp').addEventListener('click', () => {
  const monthRecords = getRecordsForMonth(selectedYear, selectedMonth);
  const totalMin = getTotalMinutes(monthRecords);
  const uniqueDays = new Set(monthRecords.map((r) => r.date)).size;
  const headerName = userName ? `Publicador: ${userName}\n` : '';

  const text = `Informe de predicación - ${MONTHS_ES[selectedMonth]} ${selectedYear}\n` +
    headerName +
    `• Total: ${formatDuration(totalMin)}\n` +
    `• Días predicados: ${uniqueDays}\n` +
    `• Sesiones: ${monthRecords.length}`;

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
  const data = JSON.stringify({ userName, records, monthlyGoalHours }, null, 2);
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
        saveRecords();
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
    saveRecords();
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