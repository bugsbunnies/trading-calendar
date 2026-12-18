const monthLabel = document.getElementById("monthLabel");
const calendarGrid = document.getElementById("calendarGrid");
const selectedDateLabel = document.getElementById("selectedDateLabel");
const entryForm = document.getElementById("entryForm");
const clearEntryBtn = document.getElementById("clearEntry");
const prevMonthBtn = document.getElementById("prevMonth");
const nextMonthBtn = document.getElementById("nextMonth");
const monthTotalValue = document.getElementById("monthTotalValue");
const yearTotalValue = document.getElementById("yearTotalValue");
const weekTotalValue = document.getElementById("weekTotalValue");
const yearSummaryMeta = document.getElementById("yearSummaryMeta");
const monthSummaryMeta = document.getElementById("monthSummaryMeta");
const weekSummaryMeta = document.getElementById("weekSummaryMeta");
const monthPicker = document.getElementById("monthPicker");
const goTodayBtn = document.getElementById("goTodayBtn");
const trendChart = document.getElementById("trendChart");
const trendTooltip = document.getElementById("trendTooltip");
const trendHint = document.getElementById("trendHint");
const trendRangeLabel = document.getElementById("trendRangeLabel");
const prevTrendBtn = document.getElementById("prevTrend");
const nextTrendBtn = document.getElementById("nextTrend");
const exportFormatSelect = document.getElementById("exportFormat");
const exportBtn = document.getElementById("exportBtn");
const importFileInput = document.getElementById("importFile");
const importBtn = document.getElementById("importBtn");
const importStatus = document.getElementById("importStatus");
const confirmModal = document.getElementById("confirmModal");
const confirmCancelBtn = document.getElementById("confirmCancelBtn");
const confirmClearBtn = document.getElementById("confirmClearBtn");
const confirmModalTitle = document.getElementById("confirmModalTitle");
const confirmModalCopy = document.getElementById("confirmModalCopy");
const appRoot = document.querySelector(".app");
const notesForm = document.getElementById("notesForm");
const generalNotesInput = document.getElementById("generalNotes");
const notesStatus = document.getElementById("notesStatus");

const totalAmountInput = document.getElementById("totalAmount");
const profitLossInput = document.getElementById("profitLoss");
const tradeCountInput = document.getElementById("tradeCount");
const commentInput = document.getElementById("comment");

const STORAGE_KEY = "tc-template-entries-v1";
const GENERAL_NOTES_KEY = "tc-template-notes-v1";
const TREND_VISIBLE_MONTHS = 6;

let currentMonth = new Date();
currentMonth.setDate(1);

let selectedDateKey = null;
let trendWindowStart = 0;
let entries = loadEntries();
loadGeneralNotes();

function loadGeneralNotes() {
  if (!generalNotesInput) return;
  generalNotesInput.value = localStorage.getItem(GENERAL_NOTES_KEY) || "";
}

function hasUnsavedNotes() {
  if (!generalNotesInput) return false;
  return generalNotesInput.value !== (localStorage.getItem(GENERAL_NOTES_KEY) || "");
}

function saveGeneralNotes() {
  if (!generalNotesInput) return;
  localStorage.setItem(GENERAL_NOTES_KEY, generalNotesInput.value);
  if (notesStatus) {
    notesStatus.textContent = "Saved";
    setTimeout(() => {
      if (notesStatus.textContent === "Saved") {
        notesStatus.textContent = "";
      }
    }, 2000);
  }
}

function loadEntries() {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) return {};
  try {
    return JSON.parse(raw);
  } catch {
    return {};
  }
}

function saveEntries() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
}

function normalizeResult(rawValue) {
  if (rawValue === "" || rawValue === null || rawValue === undefined) {
    return null;
  }
  if (typeof rawValue === "string") {
    const normalized = rawValue.trim().toLowerCase();
    if (normalized === "profit" || normalized === "win") return "profit";
    if (normalized === "loss") return "loss";
  }
  if (typeof rawValue === "number") {
    if (rawValue > 0) return "profit";
    if (rawValue < 0) return "loss";
  }
  return null;
}

function resultLabel(result) {
  if (!result) return "";
  if (result === "profit") return "Profit";
  return "Loss";
}

function resultBadgeClass(result) {
  if (result === "profit") return "win";
  if (result === "loss") return "loss";
  return "";
}

function resultCellClass(result) {
  if (result === "profit") return "profit";
  if (result === "loss") return "loss";
  return "";
}

function parseOptionalNumber(value) {
  if (value === "") return null;
  return Number(value);
}

function parseTradeCount(value) {
  if (value === "") return null;
  if (value === "none") return "none";
  return Number(value);
}

function formatTradeCount(tradeCount) {
  // Check blank first: Number(null) and Number("") are both 0.
  if (tradeCount === null || tradeCount === undefined || tradeCount === "") return "";
  if (tradeCount === "none" || Number(tradeCount) === 0) return "No trades";
  return `Trades: ${tradeCount}`;
}

function updateResultFieldStyling() {
  const value = profitLossInput.value;
  profitLossInput.classList.remove("result-profit", "result-loss", "result-breakeven");
  if (value === "profit") profitLossInput.classList.add("result-profit");
  if (value === "loss") profitLossInput.classList.add("result-loss");
}

function formatDateKey(date) {
  // Use the local calendar date (not UTC) so "today" is correct in every time zone.
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function parseDateKey(dateKey) {
  return new Date(`${dateKey}T00:00:00`);
}

function formatMonthYear(date) {
  return date.toLocaleDateString(undefined, { month: "long", year: "numeric" });
}

function formatSelectedDate(dateKey) {
  const date = parseDateKey(dateKey);
  return date.toLocaleDateString(undefined, {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  });
}

function getDayNetAmount(entry) {
  const amount = Number(entry.totalAmount);
  if (!Number.isFinite(amount) || amount === 0) {
    return 0;
  }

  const magnitude = Math.abs(amount);
  const result = normalizeResult(entry.profitLoss);

  if (result === "profit") return magnitude;
  if (result === "loss") return -magnitude;

  // If no day result is set, respect the sign entered in the amount field.
  return amount;
}

function getMonthlyTrendSeries() {
  const byMonth = {};

  for (const [dateKey, entry] of Object.entries(entries)) {
    const date = parseDateKey(dateKey);
    const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
    if (!byMonth[monthKey]) {
      byMonth[monthKey] = {
        monthKey,
        label: date.toLocaleDateString(undefined, { month: "short", year: "numeric" }),
        total: 0,
      };
    }
    byMonth[monthKey].total += getDayNetAmount(entry);
  }

  return Object.values(byMonth).sort((a, b) => a.monthKey.localeCompare(b.monthKey));
}

function clampTrendWindow(seriesLength) {
  const maxStart = Math.max(0, seriesLength - TREND_VISIBLE_MONTHS);
  trendWindowStart = Math.max(0, Math.min(trendWindowStart, maxStart));
}

function syncTrendWindowToCurrentMonth() {
  const series = getMonthlyTrendSeries();
  if (series.length === 0) return;

  const currentMonthKey = `${currentMonth.getFullYear()}-${String(currentMonth.getMonth() + 1).padStart(2, "0")}`;
  let index = series.findIndex((item) => item.monthKey === currentMonthKey);

  if (index === -1) {
    const nextIndex = series.findIndex((item) => item.monthKey > currentMonthKey);
    if (nextIndex === -1) {
      trendWindowStart = Math.max(0, series.length - TREND_VISIBLE_MONTHS);
      return;
    }
    trendWindowStart = Math.max(0, Math.min(nextIndex - TREND_VISIBLE_MONTHS, series.length - TREND_VISIBLE_MONTHS));
    return;
  }

  trendWindowStart = Math.max(
    0,
    Math.min(index - (TREND_VISIBLE_MONTHS - 1), series.length - TREND_VISIBLE_MONTHS)
  );
}

function formatNumberWithCommas(value, fractionDigits = 0) {
  return Number(value).toLocaleString("en-US", {
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  });
}

function formatDollarAmount(value, fractionDigits = 2) {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) return "$0.00";
  const sign = numeric < 0 ? "-" : "";
  return `${sign}$${formatNumberWithCommas(Math.abs(numeric), fractionDigits)}`;
}

function updateTrendNavControls(series) {
  const maxStart = Math.max(0, series.length - TREND_VISIBLE_MONTHS);
  const visibleSeries = series.slice(trendWindowStart, trendWindowStart + TREND_VISIBLE_MONTHS);

  if (trendRangeLabel) {
    if (visibleSeries.length === 0) {
      trendRangeLabel.textContent = "";
    } else if (visibleSeries.length === 1) {
      trendRangeLabel.textContent = visibleSeries[0].label;
    } else {
      trendRangeLabel.textContent = `${visibleSeries[0].label} – ${visibleSeries[visibleSeries.length - 1].label}`;
    }
  }

  if (prevTrendBtn) {
    prevTrendBtn.disabled = trendWindowStart <= 0;
  }
  if (nextTrendBtn) {
    nextTrendBtn.disabled = trendWindowStart >= maxStart;
  }
}

function renderTrendChart() {
  if (!trendChart) return;
  if (trendTooltip) trendTooltip.hidden = true;

  const series = getMonthlyTrendSeries();
  if (series.length === 0) {
    trendChart.innerHTML = '<p class="trend-empty">Add entries to see your monthly trend.</p>';
    if (prevTrendBtn) prevTrendBtn.disabled = true;
    if (nextTrendBtn) nextTrendBtn.disabled = true;
    if (trendRangeLabel) trendRangeLabel.textContent = "";
    return;
  }

  clampTrendWindow(series.length);
  updateTrendNavControls(series);

  const visibleSeries = series.slice(trendWindowStart, trendWindowStart + TREND_VISIBLE_MONTHS);
  const height = 240;
  const width = Math.max(
    trendChart.clientWidth,
    trendChart.parentElement?.clientWidth || 0,
    280
  );
  const padding = { top: 12, right: 8, bottom: 46, left: 56 };
  const chartWidth = width - padding.left - padding.right;
  const chartHeight = height - padding.top - padding.bottom;

  // Diverging scale: profits go up from zero, losses go down.
  const maxPos = Math.max(0, ...visibleSeries.map((item) => item.total));
  const maxNeg = Math.max(0, ...visibleSeries.map((item) => -item.total));
  const rawStep = Math.max(maxPos, maxNeg, 1) / 3;
  const magnitude = 10 ** Math.floor(Math.log10(rawStep));
  const Y_STEP = [1, 2, 2.5, 5, 10].map((m) => m * magnitude).find((s) => s >= rawStep);
  const scaleTop = Math.max(Y_STEP, Math.ceil(maxPos / Y_STEP) * Y_STEP);
  const scaleBottom = Math.ceil(maxNeg / Y_STEP) * Y_STEP;
  const range = scaleTop + scaleBottom;

  const slotCount = TREND_VISIBLE_MONTHS;
  const barGap = Math.max(10, chartWidth * 0.04);
  const barWidth = Math.min(64, (chartWidth - barGap * (slotCount - 1)) / slotCount);
  const slotWidth = chartWidth / slotCount;
  const valueToY = (value) => padding.top + ((scaleTop - value) / range) * chartHeight;
  const zeroY = valueToY(0);
  const currentMonthKey = `${currentMonth.getFullYear()}-${String(currentMonth.getMonth() + 1).padStart(2, "0")}`;

  const yTicks = [];
  for (let tick = -scaleBottom; tick <= scaleTop; tick += Y_STEP) {
    yTicks.push(tick);
  }

  const compactDollar = (value) => {
    const abs = Math.abs(value);
    const sign = value < 0 ? "-" : "";
    if (abs >= 1000) return `${sign}$${(abs / 1000).toFixed(abs % 1000 === 0 ? 0 : 1)}k`;
    return `${sign}$${abs}`;
  };

  const gridLines = yTicks
    .map((tick) => {
      const y = valueToY(tick);
      return `<line x1="${padding.left}" y1="${y}" x2="${width - padding.right}" y2="${y}" class="${tick === 0 ? "trend-axis" : "trend-grid"}" />`;
    })
    .join("");

  const yLabels = yTicks
    .map((tick) => {
      const y = valueToY(tick);
      return `<text x="${padding.left - 10}" y="${y + 3.5}" text-anchor="end" class="trend-axis-label">${compactDollar(tick)}</text>`;
    })
    .join("");

  const bars = visibleSeries
    .map((item, index) => {
      const x = padding.left + index * slotWidth + (slotWidth - barWidth) / 2;
      const valueY = valueToY(item.total);
      const y = Math.min(valueY, zeroY);
      const barHeight = Math.max(Math.abs(zeroY - valueY), 2);
      const isCurrent = item.monthKey === currentMonthKey;
      return `<rect class="trend-bar ${item.total >= 0 ? "trend-bar-profit" : "trend-bar-loss"}${isCurrent ? " is-current" : ""}" tabindex="0" role="img" aria-label="${item.label}: ${describeNetAmount(item.total)}" data-label="${item.label}" data-total="${item.total}" x="${x}" y="${y}" width="${barWidth}" height="${barHeight}" rx="4" />`;
    })
    .join("");

  const labels = visibleSeries
    .map((item, index) => {
      const x = padding.left + index * slotWidth + slotWidth / 2;
      const isCurrent = item.monthKey === currentMonthKey;
      const label = `<text x="${x}" y="${height - 24}" text-anchor="middle" class="trend-label${isCurrent ? " is-current" : ""}">${item.label}</text>`;
      if (!isCurrent) return label;
      const tip = height - 13;
      const size = 7.7;
      const arrow = `<path d="M${x - size} ${tip + size} L${x} ${tip} L${x + size} ${tip + size} Z" class="trend-current-arrow" />`;
      return label + arrow;
    })
    .join("");

  trendChart.innerHTML = `
    <svg viewBox="0 0 ${width} ${height}" class="trend-svg" preserveAspectRatio="none">
      <g aria-hidden="true">${gridLines}${yLabels}</g>
      ${bars}
      <g aria-hidden="true">${labels}</g>
    </svg>
  `;

  attachTrendBarHover();
}

function formatTradeCountForExport(tradeCount) {
  // Check blank first: Number(null) and Number("") are both 0.
  if (tradeCount === null || tradeCount === undefined || tradeCount === "") return "";
  if (tradeCount === "none" || Number(tradeCount) === 0) return "No trades";
  return String(tradeCount);
}

function getExportRows() {
  return Object.keys(entries)
    .sort()
    .map((dateKey) => {
      const entry = entries[dateKey];
      const result = normalizeResult(entry.profitLoss);
      return {
        date: dateKey,
        totalAmount: entry.totalAmount ?? "",
        dayResult: result ? resultLabel(result) : "",
        tradesCount: formatTradeCountForExport(entry.tradeCount),
        netAmount: getDayNetAmount(entry),
        comment: entry.comment || "",
      };
    });
}

function escapeCsvValue(value) {
  const text = String(value ?? "");
  if (/[",\n]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
}

function downloadFile(filename, content, mimeType) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

function exportAsCsv() {
  const rows = getExportRows();
  const headers = ["Date", "Total Amount", "Day Result", "Trades Count", "Net Amount", "Comment"];
  const lines = [
    headers.join(","),
    ...rows.map((row) =>
      [
        row.date,
        row.totalAmount,
        row.dayResult,
        row.tradesCount,
        row.netAmount,
        row.comment,
      ]
        .map(escapeCsvValue)
        .join(",")
    ),
  ];
  downloadFile("trading-calendar-export.csv", `\uFEFF${lines.join("\n")}`, "text/csv;charset=utf-8");
}

function exportAsTsv() {
  const rows = getExportRows();
  const headers = ["Date", "Total Amount", "Day Result", "Trades Count", "Net Amount", "Comment"];
  const lines = [
    headers.join("\t"),
    ...rows.map((row) =>
      [row.date, row.totalAmount, row.dayResult, row.tradesCount, row.netAmount, row.comment].join("\t")
    ),
  ];
  downloadFile("trading-calendar-export.tsv", lines.join("\n"), "text/tab-separated-values;charset=utf-8");
}

function exportAsJson() {
  const payload = {
    exportedAt: new Date().toISOString(),
    entries: getExportRows(),
  };
  downloadFile(
    "trading-calendar-export.json",
    JSON.stringify(payload, null, 2),
    "application/json;charset=utf-8"
  );
}

function isTradingDay(entry) {
  if (!entry) return false;
  const hasTradeCount =
    entry.tradeCount !== null && entry.tradeCount !== undefined && entry.tradeCount !== "";
  if (hasTradeCount) return entry.tradeCount !== "none" && Number(entry.tradeCount) !== 0;
  // Trades left blank: a logged result or amount still counts as a traded day.
  if (normalizeResult(entry.profitLoss)) return true;
  const amount = Number(entry.totalAmount);
  return Number.isFinite(amount) && amount !== 0;
}

function getPeriodStats(filterFn) {
  let total = 0;
  let tradedDays = 0;
  let winDays = 0;
  let lossDays = 0;

  for (const [dateKey, entry] of Object.entries(entries)) {
    const date = parseDateKey(dateKey);
    if (!filterFn(date)) continue;

    total += getDayNetAmount(entry);

    if (!isTradingDay(entry)) continue;

    tradedDays += 1;
    const result = normalizeResult(entry.profitLoss);
    const net = getDayNetAmount(entry);

    if (result === "profit" || net > 0) winDays += 1;
    else if (result === "loss" || net < 0) lossDays += 1;
  }

  const decisiveDays = winDays + lossDays;
  const winRate = decisiveDays > 0 ? Math.round((winDays / decisiveDays) * 100) : null;

  return { total, tradedDays, winRate };
}

function formatSummaryMeta(stats) {
  const winRateText = stats.winRate === null ? "—" : `${stats.winRate}%`;
  const dayLabel = stats.tradedDays === 1 ? "day" : "days";
  return `Win rate: ${winRateText} · ${stats.tradedDays} ${dayLabel} traded`;
}

function syncMonthPicker() {
  if (!monthPicker) return;
  const year = currentMonth.getFullYear();
  const month = String(currentMonth.getMonth() + 1).padStart(2, "0");
  monthPicker.value = `${year}-${month}`;
}

function showImportStatus(message, isError = false) {
  if (!importStatus) return;
  importStatus.textContent = message;
  importStatus.classList.toggle("is-error", isError);
  // Errors stay visible until the next import attempt.
  if (message && !isError) {
    setTimeout(() => {
      if (importStatus.textContent === message) {
        importStatus.textContent = "";
      }
    }, 3000);
  }
}

function entryFromImportRow(row) {
  let tradeCount = null;
  if (row.tradesCount === "No trades") tradeCount = "none";
  else if (row.tradesCount !== "" && row.tradesCount !== null && row.tradesCount !== undefined) {
    tradeCount = Number(row.tradesCount);
  }

  let profitLoss = null;
  const dayResult = String(row.dayResult || "").trim().toLowerCase();
  if (dayResult === "profit") profitLoss = "profit";
  if (dayResult === "loss") profitLoss = "loss";

  let totalAmount = null;
  if (row.totalAmount !== "" && row.totalAmount !== null && row.totalAmount !== undefined) {
    totalAmount = Number(row.totalAmount);
  }

  return {
    totalAmount: Number.isFinite(totalAmount) ? totalAmount : null,
    profitLoss,
    tradeCount,
    comment: row.comment || "",
  };
}

function normalizeImportedEntries(raw) {
  if (!raw || typeof raw !== "object") return null;

  if (Array.isArray(raw.entries)) {
    const mapped = {};
    raw.entries.forEach((row) => {
      if (!row || !/^\d{4}-\d{2}-\d{2}$/.test(row.date)) return;
      mapped[row.date] = entryFromImportRow(row);
    });
    return Object.keys(mapped).length > 0 ? mapped : null;
  }

  const mapped = {};
  for (const [dateKey, value] of Object.entries(raw)) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateKey) || !value || typeof value !== "object") continue;
    mapped[dateKey] = {
      totalAmount: value.totalAmount ?? null,
      profitLoss: normalizeResult(value.profitLoss),
      tradeCount: value.tradeCount ?? null,
      comment: value.comment || "",
    };
  }
  return Object.keys(mapped).length > 0 ? mapped : null;
}

function entriesMatch(a, b) {
  const comparable = (entry) =>
    JSON.stringify([
      entry.totalAmount === "" || entry.totalAmount == null ? null : Number(entry.totalAmount),
      normalizeResult(entry.profitLoss),
      formatTradeCountForExport(entry.tradeCount),
      entry.comment || "",
    ]);
  return comparable(a) === comparable(b);
}

function importEntriesFromJson(raw) {
  const imported = normalizeImportedEntries(raw);
  if (!imported) {
    showImportStatus("No entries found. Choose a JSON backup exported from this page.", true);
    return;
  }

  // Keep what was typed for the open day, so the import can't silently drop it.
  if (formDirty && saveCurrentEntry()) renderCalendar();

  const replacedCount = Object.keys(imported).filter(
    (dateKey) => entries[dateKey] && !entriesMatch(entries[dateKey], imported[dateKey])
  ).length;
  if (replacedCount === 0) {
    applyImportedEntries(imported);
    return;
  }

  const days = replacedCount === 1 ? "1 day" : `${replacedCount} days`;
  openConfirmModal({
    title: `Replace ${days}?`,
    copy: `This backup has different entries for ${days} already in your calendar. Importing replaces them and can’t be undone.`,
    confirmLabel: `Replace ${days}`,
    onConfirm: () => applyImportedEntries(imported),
    onCancel: () => showImportStatus("Import canceled."),
    returnFocusTo: importBtn,
  });
}

function applyImportedEntries(imported) {
  entries = {
    ...entries,
    ...imported,
  };
  saveEntries();
  showImportStatus(`Imported ${Object.keys(imported).length} entries.`);
  if (selectedDateKey) {
    selectDate(selectedDateKey);
  } else {
    renderCalendar();
  }
}

let confirmRequest = null;

function openConfirmModal(request) {
  if (!confirmModal) return;
  confirmRequest = request;
  confirmModalTitle.textContent = request.title;
  confirmModalCopy.textContent = request.copy;
  confirmClearBtn.textContent = request.confirmLabel;
  confirmModal.hidden = false;
  // Keep keyboard and screen reader users inside the dialog.
  appRoot.inert = true;
  confirmCancelBtn.focus();
}

function closeConfirmModal() {
  if (!confirmModal || confirmModal.hidden) return null;
  const request = confirmRequest;
  confirmRequest = null;
  confirmModal.hidden = true;
  appRoot.inert = false;
  request?.returnFocusTo?.focus();
  return request;
}

function cancelConfirmModal() {
  closeConfirmModal()?.onCancel?.();
}

function acceptConfirmModal() {
  closeConfirmModal()?.onConfirm?.();
}

function clearSelectedEntry() {
  if (!selectedDateKey) return;
  delete entries[selectedDateKey];
  saveEntries();
  formDirty = false;
  selectDate(selectedDateKey);
}

function formatNetAmount(value) {
  return formatDollarAmount(value, 2);
}

// Spells out profit or loss, since screen readers often skip plus and minus signs.
function describeNetAmount(value) {
  const amount = formatNetAmount(Math.abs(value));
  if (value > 0) return `${amount} profit`;
  if (value < 0) return `${amount} loss`;
  return amount;
}

function applySummaryValue(element, total) {
  if (!element) return;
  element.textContent = formatNetAmount(total);
  element.classList.remove("positive", "negative");
  if (total > 0) element.classList.add("positive");
  if (total < 0) element.classList.add("negative");
}

function applySummaryMeta(element, stats) {
  if (!element) return;
  element.textContent = formatSummaryMeta(stats);
}

function updateMonthlySummary() {
  const year = currentMonth.getFullYear();
  const month = currentMonth.getMonth();
  const referenceDateKey = selectedDateKey || formatDateKey(new Date());
  const referenceDate = parseDateKey(referenceDateKey);
  const weekStart = new Date(referenceDate);
  weekStart.setDate(referenceDate.getDate() - referenceDate.getDay());
  const weekEnd = new Date(weekStart);
  weekEnd.setDate(weekStart.getDate() + 6);

  const yearStats = getPeriodStats((date) => date.getFullYear() === year);
  const monthStats = getPeriodStats(
    (date) => date.getMonth() === month && date.getFullYear() === year
  );
  const weekStats = getPeriodStats((date) => date >= weekStart && date <= weekEnd);

  applySummaryValue(yearTotalValue, yearStats.total);
  applySummaryValue(monthTotalValue, monthStats.total);
  applySummaryValue(weekTotalValue, weekStats.total);
  applySummaryMeta(yearSummaryMeta, yearStats);
  applySummaryMeta(monthSummaryMeta, monthStats);
  applySummaryMeta(weekSummaryMeta, weekStats);
}

function attachTrendBarHover() {
  if (!trendChart || !trendTooltip) return;

  const bars = trendChart.querySelectorAll(".trend-bar");
  bars.forEach((bar) => {
    const showTooltip = (clientX, clientY) => {
      const label = bar.dataset.label || "";
      const total = Number(bar.dataset.total);
      trendTooltip.textContent = `${label}: ${formatNetAmount(total)}`;
      trendTooltip.hidden = false;
      positionTrendTooltip(clientX, clientY);
    };

    bar.addEventListener("mouseenter", (event) => {
      showTooltip(event.clientX, event.clientY);
      bar.classList.add("is-hovered");
    });

    // Keyboard and touch users get the same value when a bar is focused.
    bar.addEventListener("focus", () => {
      const box = bar.getBoundingClientRect();
      showTooltip(box.left + box.width / 2, box.top);
    });

    bar.addEventListener("blur", () => {
      trendTooltip.hidden = true;
    });

    bar.addEventListener("mousemove", (event) => {
      positionTrendTooltip(event.clientX, event.clientY);
    });

    bar.addEventListener("mouseleave", () => {
      trendTooltip.hidden = true;
      bar.classList.remove("is-hovered");
    });
  });
}

function positionTrendTooltip(clientX, clientY) {
  if (!trendTooltip) return;

  const wrap = trendTooltip.parentElement;
  if (!wrap) return;

  const bounds = wrap.getBoundingClientRect();
  const x = clientX - bounds.left;
  const y = clientY - bounds.top;

  trendTooltip.style.left = `${Math.min(Math.max(x, 48), bounds.width - 48)}px`;
  trendTooltip.style.top = `${Math.max(y - 36, 8)}px`;
}

function renderCalendar() {
  // Rebuilding the grid removes the focused day, so remember it and refocus it below.
  const focusedDateKey = calendarGrid.contains(document.activeElement)
    ? document.activeElement.dataset.dateKey
    : null;
  calendarGrid.innerHTML = "";
  monthLabel.textContent = formatMonthYear(currentMonth);
  syncMonthPicker();
  updateMonthlySummary();
  syncTrendWindowToCurrentMonth();
  renderTrendChart();

  const year = currentMonth.getFullYear();
  const month = currentMonth.getMonth();
  const firstDay = new Date(year, month, 1);
  const lastDay = new Date(year, month + 1, 0);
  const todayKey = formatDateKey(new Date());

  for (let i = 0; i < firstDay.getDay(); i += 1) {
    const empty = document.createElement("div");
    empty.setAttribute("aria-hidden", "true");
    empty.className = "day-cell empty";
    calendarGrid.appendChild(empty);
  }

  for (let day = 1; day <= lastDay.getDate(); day += 1) {
    const date = new Date(year, month, day);
    const dateKey = formatDateKey(date);
    const entry = entries[dateKey];

    const dayCell = document.createElement("button");
    dayCell.type = "button";
    dayCell.className = "day-cell";
    dayCell.dataset.dateKey = dateKey;
    if (date.getDay() === 0 || date.getDay() === 6) dayCell.classList.add("weekend");
    if (dateKey === selectedDateKey) dayCell.classList.add("selected");
    if (dateKey === todayKey) dayCell.classList.add("today");

    const top = document.createElement("div");
    top.className = "day-top";

    const num = document.createElement("span");
    num.className = "day-number";
    num.textContent = String(day);
    top.appendChild(num);

    const data = document.createElement("div");
    data.className = "day-data";

    const ariaDetails = [];
    if (entry) {
      const net = getDayNetAmount(entry);
      const normalizedResult = normalizeResult(entry.profitLoss);
      const cellClass = resultCellClass(normalizedResult) || (net > 0 ? "profit" : net < 0 ? "loss" : "");
      if (cellClass) {
        dayCell.classList.add(`result-${cellClass}`);
      }

      if (entry.comment) {
        const note = document.createElement("span");
        note.className = "note-dot";
        note.title = "Has comment";
        note.innerHTML =
          '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 3h10v7H7l-3 3v-3H3z" /></svg>';
        top.appendChild(note);
      }

      const lines = [];
      const hasAmount =
        entry.totalAmount !== null && entry.totalAmount !== undefined && entry.totalAmount !== "";
      if (hasAmount) {
        const sign = net > 0 ? "+" : "";
        const amountClass = net > 0 ? "positive" : net < 0 ? "negative" : "";
        lines.push(`<div class="data-amount ${amountClass}">${sign}${formatDollarAmount(net, 2)}</div>`);
        ariaDetails.push(describeNetAmount(net));
      } else if (normalizedResult) {
        ariaDetails.push(resultLabel(normalizedResult).toLowerCase());
      }
      const tradeLabel = formatTradeCount(entry.tradeCount);
      if (tradeLabel) {
        const isNone = tradeLabel === "No trades";
        const count = Number(entry.tradeCount);
        const text = isNone ? "No trades" : `${count} ${count === 1 ? "trade" : "trades"}`;
        lines.push(`<div class="${isNone ? "data-muted" : "data-trades"}">${text}</div>`);
        ariaDetails.push(text.toLowerCase());
      }
      if (entry.comment) ariaDetails.push("has comment");
      data.innerHTML = lines.join("");
    }

    dayCell.setAttribute("aria-label", `${formatSelectedDate(dateKey)}: ${ariaDetails.join(", ") || "no entry"}`);
    dayCell.appendChild(top);
    dayCell.appendChild(data);
    dayCell.addEventListener("click", () => {
      if (dateKey !== selectedDateKey) selectDate(dateKey);
    });
    calendarGrid.appendChild(dayCell);
    if (dateKey === focusedDateKey) dayCell.focus({ preventScroll: true });
  }
}

// True when the entry form has edits that haven't been saved yet.
let formDirty = false;

function readEntryForm() {
  let amount = parseOptionalNumber(totalAmountInput.value);
  let result = profitLossInput.value || null;

  // The amount's sign and the Day result always agree: store the size of the
  // amount, and let a minus sign (or the Loss choice) mark the day as a loss.
  if (amount !== null && Number.isFinite(amount)) {
    if (amount < 0) result = "loss";
    else if (amount > 0 && !result) result = "profit";
    amount = Math.abs(amount);
  }

  return {
    totalAmount: amount,
    profitLoss: result,
    tradeCount: parseTradeCount(tradeCountInput.value),
    comment: commentInput.value.trim(),
  };
}

function isEmptyEntry(entry) {
  return (
    entry.totalAmount === null &&
    !entry.profitLoss &&
    (entry.tradeCount === null || entry.tradeCount === "") &&
    !entry.comment
  );
}

function showEntryStatus(message, isError = false) {
  const entryStatus = document.getElementById("entryStatus");
  if (!entryStatus) return;
  entryStatus.textContent = message;
  entryStatus.classList.toggle("is-error", isError);
  setTimeout(() => {
    if (entryStatus.textContent === message) entryStatus.textContent = "";
  }, isError ? 5000 : 2000);
}

function saveCurrentEntry() {
  if (!selectedDateKey) return false;
  const entry = readEntryForm();
  // Don't create a record for a day the user left completely blank.
  if (isEmptyEntry(entry) && !entries[selectedDateKey]) {
    formDirty = false;
    return false;
  }
  entries[selectedDateKey] = entry;
  saveEntries();
  formDirty = false;
  return true;
}

function selectDate(dateKey) {
  // Switching to another day saves what was typed instead of throwing it away.
  if (formDirty && selectedDateKey && dateKey !== selectedDateKey) {
    const previousLabel = formatSelectedDate(selectedDateKey);
    if (saveCurrentEntry()) {
      setTimeout(() => showEntryStatus(`Saved changes to ${previousLabel}`), 0);
    }
  }
  formDirty = false;
  resultSetBySign = false;
  selectedDateKey = dateKey;
  selectedDateLabel.textContent = formatSelectedDate(dateKey);

  const entry = entries[dateKey];
  totalAmountInput.value = entry ? entry.totalAmount : "";
  profitLossInput.value = entry ? normalizeResult(entry.profitLoss) : "";
  if (!entry || entry.tradeCount === null || entry.tradeCount === undefined || entry.tradeCount === "") {
    tradeCountInput.value = "";
  } else if (entry.tradeCount === "none" || Number(entry.tradeCount) === 0) {
    tradeCountInput.value = "none";
  } else {
    tradeCountInput.value = String(entry.tradeCount);
  }
  commentInput.value = entry ? entry.comment : "";
  updateResultFieldStyling();

  renderCalendar();
}

entryForm.addEventListener("submit", (event) => {
  event.preventDefault();
  if (!selectedDateKey) {
    return;
  }

  if (!saveCurrentEntry()) {
    showEntryStatus("Nothing to save yet. Fill in at least one field.", true);
    return;
  }
  // Show the cleaned-up values (e.g. "-200" becomes 200 with Loss selected).
  selectDate(selectedDateKey);
  showEntryStatus("Saved");
});

[totalAmountInput, profitLossInput, tradeCountInput, commentInput].forEach((field) => {
  field.addEventListener("input", () => {
    formDirty = true;
  });
  field.addEventListener("change", () => {
    formDirty = true;
  });
});

// --- 2. Keep the amount's sign and the Day result in sync while typing ---
// True when Day result was filled in by the amount's sign rather than picked by hand.
let resultSetBySign = false;

totalAmountInput.addEventListener("input", () => {
  const amount = Number(totalAmountInput.value);
  if (totalAmountInput.value.trim().startsWith("-") || amount < 0) {
    profitLossInput.value = "loss";
    resultSetBySign = true;
  } else if (amount > 0 && (!profitLossInput.value || resultSetBySign)) {
    // Removing the minus sign flips an automatic Loss back to Profit.
    // A Loss picked by hand stays, since losses are stored as positive amounts.
    profitLossInput.value = "profit";
    resultSetBySign = true;
  }
  updateResultFieldStyling();
});

profitLossInput.addEventListener("change", () => {
  resultSetBySign = false;
  // Picking Profit removes a leftover minus sign so the two can't disagree.
  const amount = Number(totalAmountInput.value);
  if (profitLossInput.value === "profit" && amount < 0) {
    totalAmountInput.value = String(Math.abs(amount));
  }
});

window.addEventListener("beforeunload", (event) => {
  if (formDirty || hasUnsavedNotes()) {
    event.preventDefault();
    event.returnValue = "";
  }
});

clearEntryBtn.addEventListener("click", () => {
  if (!selectedDateKey) {
    return;
  }
  openConfirmModal({
    title: "Clear this day?",
    copy: "This permanently removes the entry for the selected date.",
    confirmLabel: "Clear day",
    onConfirm: clearSelectedEntry,
    returnFocusTo: clearEntryBtn,
  });
});

prevMonthBtn.addEventListener("click", () => {
  currentMonth = new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1, 1);
  renderCalendar();
});

nextMonthBtn.addEventListener("click", () => {
  currentMonth = new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 1);
  renderCalendar();
});

if (monthPicker) {
  monthPicker.addEventListener("change", () => {
    if (!monthPicker.value) return;
    const [year, month] = monthPicker.value.split("-").map(Number);
    currentMonth = new Date(year, month - 1, 1);
    renderCalendar();
  });
}

if (goTodayBtn) {
  goTodayBtn.addEventListener("click", () => {
    const today = new Date();
    currentMonth = new Date(today.getFullYear(), today.getMonth(), 1);
    selectDate(formatDateKey(today));
  });
}

if (confirmCancelBtn) {
  confirmCancelBtn.addEventListener("click", cancelConfirmModal);
}
if (confirmClearBtn) {
  confirmClearBtn.addEventListener("click", acceptConfirmModal);
}
if (confirmModal) {
  confirmModal.querySelectorAll("[data-close-modal]").forEach((el) => {
    el.addEventListener("click", cancelConfirmModal);
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !confirmModal.hidden) cancelConfirmModal();
  });
}

prevTrendBtn.addEventListener("click", () => {
  trendWindowStart = Math.max(0, trendWindowStart - 1);
  renderTrendChart();
});

nextTrendBtn.addEventListener("click", () => {
  const series = getMonthlyTrendSeries();
  const maxStart = Math.max(0, series.length - TREND_VISIBLE_MONTHS);
  trendWindowStart = Math.min(maxStart, trendWindowStart + 1);
  renderTrendChart();
});

profitLossInput.addEventListener("change", updateResultFieldStyling);
if (notesForm) {
  notesForm.addEventListener("submit", (event) => {
    event.preventDefault();
    saveGeneralNotes();
  });
}
if (exportFormatSelect && exportBtn) {
  exportFormatSelect.addEventListener("change", () => {
    exportBtn.disabled = !exportFormatSelect.value;
  });

  exportBtn.addEventListener("click", () => {
    const format = exportFormatSelect.value;
    if (format === "csv") exportAsCsv();
    if (format === "json") exportAsJson();
    if (format === "tsv") exportAsTsv();
  });
}

if (importBtn && importFileInput) {
  importBtn.addEventListener("click", () => {
    importFileInput.click();
  });

  importFileInput.addEventListener("change", async () => {
    const file = importFileInput.files?.[0];
    if (!file) return;

    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      importEntriesFromJson(parsed);
    } catch {
      showImportStatus("Couldn’t read that file. Choose a JSON backup exported from this page.", true);
    } finally {
      importFileInput.value = "";
    }
  });
}

let trendResizeTimer = null;
window.addEventListener("resize", () => {
  clearTimeout(trendResizeTimer);
  trendResizeTimer = setTimeout(() => {
    renderTrendChart();
  }, 120);
});

const today = new Date();
selectedDateKey = formatDateKey(today);
if (
  today.getMonth() !== currentMonth.getMonth() ||
  today.getFullYear() !== currentMonth.getFullYear()
) {
  currentMonth = new Date(today.getFullYear(), today.getMonth(), 1);
}

selectDate(selectedDateKey);

// ---------- Light / dark theme toggle ----------
const THEME_KEY = "tc-template-theme";
const themeButtons = document.querySelectorAll("[data-theme-choice]");
const darkQuery = window.matchMedia("(prefers-color-scheme: dark)");

function currentTheme() {
  return document.documentElement.dataset.theme || (darkQuery.matches ? "dark" : "light");
}

function syncThemeButtons() {
  const theme = currentTheme();
  themeButtons.forEach((btn) => {
    btn.setAttribute("aria-pressed", String(btn.dataset.themeChoice === theme));
  });
}

themeButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    const theme = btn.dataset.themeChoice;
    const root = document.documentElement;
    root.classList.add("theme-switching");
    root.dataset.theme = theme;
    requestAnimationFrame(() => requestAnimationFrame(() => root.classList.remove("theme-switching")));
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch {}
    syncThemeButtons();
  });
});

darkQuery.addEventListener("change", syncThemeButtons);
syncThemeButtons();
