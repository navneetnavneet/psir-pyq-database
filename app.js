const CSV_FILENAME = 'PSIR PYQ Database.csv';
const STORAGE_KEY = 'psir_pyq_user_progress_v1';
const PREFS_KEY = 'psir_pyq_ui_prefs_v1';
const PAGE_SIZE = 50;

const state = {
  allRows: [],
  filteredRows: [],
  currentView: 'table', // 'table' | 'board' | 'gallery'
  currentPage: 1,
  activeDrawerIndex: null,
  filters: {
    search: '',
    paper: 'ALL',
    topic: 'ALL',
    subtopic: 'ALL',
    year: 'ALL',
    marks: 'ALL',
    status: 'ALL'
  },
  groupBy: 'Paper',
  sortBy: 'year-desc',
  userProgress: loadUserProgress()
};

const PILL_COLORS = [
  'pill-blue', 'pill-green', 'pill-yellow', 'pill-orange',
  'pill-purple', 'pill-pink', 'pill-red', 'pill-gray'
];

function getPillColor(text) {
  if (!text) return 'pill-gray';
  let hash = 0;
  for (let i = 0; i < text.length; i++) {
    hash = text.charCodeAt(i) + ((hash << 5) - hash);
  }
  return PILL_COLORS[Math.abs(hash) % PILL_COLORS.length];
}

function getStatusPillClass(status) {
  switch (status) {
    case 'Mastered': return 'pill-green';
    case 'Drafted Answer': return 'pill-purple';
    case 'Revised': return 'pill-blue';
    default: return 'pill-gray';
  }
}

// Strict Paper Rank: Paper 1-A (1) -> Paper I-B (2) -> Paper II-A (3) -> Paper II-B (4)
function getPaperRank(paper) {
  const p = (paper || '').toLowerCase();
  if (p.includes('1-a') || p.includes('i-a')) return 1;
  if (p.includes('1-b') || p.includes('i-b')) return 2;
  if (p.includes('2-a') || p.includes('ii-a')) return 3;
  if (p.includes('2-b') || p.includes('ii-b')) return 4;
  return 99;
}

// Natural Question Number Rank: '1' -> 100, '1a' -> 101, '1b' -> 102, ..., '8c' -> 803
function getQuestionRank(qNum) {
  const raw = (qNum || '').trim().toLowerCase();
  const match = raw.match(/^(\d+)([a-z]*)$/);
  if (!match) return 9999;
  const numPart = parseInt(match[1], 10) * 100;
  const letterPart = match[2] ? (match[2].charCodeAt(0) - 96) : 0;
  return numPart + letterPart;
}

function comparePaperAndQuestion(a, b) {
  const paperDiff = getPaperRank(a.paper) - getPaperRank(b.paper);
  if (paperDiff !== 0) return paperDiff;
  return getQuestionRank(a.qNum) - getQuestionRank(b.qNum);
}

function loadUserProgress() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || {};
  } catch {
    return {};
  }
}

function saveUserProgress() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state.userProgress));
  updateProgressSummary();
}

function splitTags(raw) {
  if (!raw) return [];
  return raw.split(',').map(t => t.trim()).filter(Boolean);
}

// RFC 4180 compliant CSV Parser
function parseCSV(text) {
  const rows = [];
  let row = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    const nextChar = text[i + 1];

    if (inQuotes) {
      if (char === '"' && nextChar === '"') {
        field += '"';
        i++;
      } else if (char === '"') {
        inQuotes = false;
      } else {
        field += char;
      }
    } else {
      if (char === '"') {
        inQuotes = true;
      } else if (char === ',') {
        row.push(field.trim());
        field = '';
      } else if (char === '\r' && nextChar === '\n') {
        row.push(field.trim());
        rows.push(row);
        row = [];
        field = '';
        i++;
      } else if (char === '\n' || char === '\r') {
        row.push(field.trim());
        rows.push(row);
        row = [];
        field = '';
      } else {
        field += char;
      }
    }
  }
  if (field.length > 0 || row.length > 0) {
    row.push(field.trim());
    rows.push(row);
  }
  return rows;
}

async function init() {
  applySavedPrefs();
  bindEvents();

  try {
    const response = await fetch(encodeURI(CSV_FILENAME));
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const csvText = await response.text();
    const matrix = parseCSV(csvText);

    if (matrix.length < 2) throw new Error('CSV appears empty.');

    const headers = matrix[0];
    const records = [];

    for (let i = 1; i < matrix.length; i++) {
      const cols = matrix[i];
      if (!cols || cols.every(c => !c)) continue;

      const obj = {};
      headers.forEach((h, idx) => {
        obj[h] = cols[idx] || '';
      });

      if (!obj['Question'] && !obj['Year']) continue;

      const cleanYear = obj['Year'] ? String(Math.round(Number(obj['Year']))) : '';
      const uid = `${cleanYear}_${obj['Paper']}_${obj['Question Number']}_${i}`;

      records.push({
        id: uid,
        year: cleanYear,
        qNum: obj['Question Number'] || '',
        marks: obj['Marks & Word Limit'] || '',
        paper: obj['Paper'] || 'Uncategorized',
        question: obj['Question'] || '',
        topics: splitTags(obj['Topic']),
        subtopics: splitTags(obj['Subtopic']),
        concepts: splitTags(obj['Important Concepts'])
      });
    }

    state.allRows = records;
    populateFilterDropdowns();
    updateProgressSummary();
    applyFiltersAndRender();
  } catch (err) {
    document.getElementById('databaseViewport').innerHTML = `
      <div class="empty-state">
        <strong>Could not load "${CSV_FILENAME}"</strong><br><br>
        Ensure <code>${CSV_FILENAME}</code> is in the exact same folder as <code>index.html</code> and served over HTTP/GitHub Pages.
      </div>
    `;
  }
}

function populateFilterDropdowns() {
  const papers = new Set();
  const topics = new Set();
  const subtopics = new Set();
  const years = new Set();
  const marks = new Set();

  state.allRows.forEach(r => {
    if (r.paper) papers.add(r.paper);
    r.topics.forEach(t => topics.add(t));
    r.subtopics.forEach(s => subtopics.add(s));
    if (r.year) years.add(r.year);
    if (r.marks) marks.add(r.marks);
  });

  fillSelect('paperFilter', Array.from(papers).sort((a, b) => getPaperRank(a) - getPaperRank(b)));
  fillSelect('topicFilter', Array.from(topics).sort());
  fillSelect('subtopicFilter', Array.from(subtopics).sort());
  fillSelect('yearFilter', Array.from(years).sort((a, b) => Number(b) - Number(a)));
  fillSelect('marksFilter', Array.from(marks).sort());
}

function fillSelect(elementId, items) {
  const select = document.getElementById(elementId);
  items.forEach(item => {
    const opt = document.createElement('option');
    opt.value = item;
    opt.textContent = item;
    select.appendChild(opt);
  });
}

function getRowStatus(rowId) {
  return state.userProgress[rowId]?.status || 'Not Started';
}

function applyFiltersAndRender() {
  const q = state.filters.search.toLowerCase();

  let results = state.allRows.filter(row => {
    if (state.filters.paper !== 'ALL' && row.paper !== state.filters.paper) return false;
    if (state.filters.topic !== 'ALL' && !row.topics.includes(state.filters.topic)) return false;
    if (state.filters.subtopic !== 'ALL' && !row.subtopics.includes(state.filters.subtopic)) return false;
    if (state.filters.year !== 'ALL' && row.year !== state.filters.year) return false;
    if (state.filters.marks !== 'ALL' && row.marks !== state.filters.marks) return false;

    const status = getRowStatus(row.id);
    if (state.filters.status !== 'ALL' && status !== state.filters.status) return false;

    if (q) {
      const haystack = [
        row.question,
        row.year,
        row.paper,
        row.topics.join(' '),
        row.subtopics.join(' '),
        row.concepts.join(' '),
        state.userProgress[row.id]?.notes || ''
      ].join(' ').toLowerCase();
      if (!haystack.includes(q)) return false;
    }

    return true;
  });

  // Sort: Default is Year (Newest -> Oldest) -> Paper (1-A, I-B, II-A, II-B) -> Question Number (1a..8c)
  results.sort((a, b) => {
    const yearA = Number(a.year) || 0;
    const yearB = Number(b.year) || 0;

    if (state.sortBy === 'year-desc') {
      if (yearB !== yearA) return yearB - yearA;
      return comparePaperAndQuestion(a, b);
    } else if (state.sortBy === 'year-asc') {
      if (yearA !== yearB) return yearA - yearB;
      return comparePaperAndQuestion(a, b);
    } else if (state.sortBy === 'paper-asc') {
      const paperDiff = getPaperRank(a.paper) - getPaperRank(b.paper);
      if (paperDiff !== 0) return paperDiff;
      if (yearB !== yearA) return yearB - yearA;
      return getQuestionRank(a.qNum) - getQuestionRank(b.qNum);
    }
    return 0;
  });

  state.filteredRows = results;
  state.currentPage = 1;
  renderActiveChips();
  renderCurrentView();
}

function renderActiveChips() {
  const container = document.getElementById('activeChips');
  const resetBtn = document.getElementById('resetFiltersBtn');
  container.innerHTML = '';

  const activeEntries = Object.entries(state.filters).filter(([k, v]) => v && v !== 'ALL');
  resetBtn.classList.toggle('hidden', activeEntries.length === 0);

  activeEntries.forEach(([key, val]) => {
    const chip = document.createElement('span');
    chip.className = 'filter-chip';
    chip.textContent = `${key}: ${val} ✕`;
    chip.onclick = () => {
      state.filters[key] = 'ALL';
      if (key === 'search') {
        state.filters.search = '';
        document.getElementById('searchInput').value = '';
      } else {
        const map = {
          paper: 'paperFilter',
          topic: 'topicFilter',
          subtopic: 'subtopicFilter',
          year: 'yearFilter',
          marks: 'marksFilter',
          status: 'statusFilter'
        };
        if (map[key]) document.getElementById(map[key]).value = 'ALL';
      }
      applyFiltersAndRender();
    };
    container.appendChild(chip);
  });
}

function renderCurrentView() {
  const viewport = document.getElementById('databaseViewport');
  const paginationBar = document.getElementById('paginationBar');
  const countEl = document.getElementById('resultCount');
  const groupByContainer = document.getElementById('groupByContainer');

  countEl.textContent = `Showing ${state.filteredRows.length} of ${state.allRows.length} questions`;
  groupByContainer.classList.toggle('hidden', state.currentView !== 'board');

  if (state.filteredRows.length === 0) {
    viewport.innerHTML = `<div class="empty-state">No questions match your current filters. Try clearing a tag or search keyword.</div>`;
    paginationBar.classList.add('hidden');
    return;
  }

  if (state.currentView === 'board') {
    paginationBar.classList.add('hidden');
    renderGroupedView(viewport);
    return;
  }

  const totalPages = Math.ceil(state.filteredRows.length / PAGE_SIZE);
  const start = (state.currentPage - 1) * PAGE_SIZE;
  const pageItems = state.filteredRows.slice(start, start + PAGE_SIZE);

  paginationBar.classList.toggle('hidden', totalPages <= 1);
  document.getElementById('pageIndicator').textContent = `Page ${state.currentPage} of ${totalPages}`;
  document.getElementById('prevPageBtn').disabled = state.currentPage <= 1;
  document.getElementById('nextPageBtn').disabled = state.currentPage >= totalPages;

  if (state.currentView === 'table') {
    renderTableView(viewport, pageItems, start);
  } else {
    renderGalleryView(viewport, pageItems, start);
  }
}

function renderPillsHTML(items, filterType) {
  if (!items || items.length === 0) return '<span style="color:var(--text-muted)">—</span>';
  return items.map(tag => {
    const color = getPillColor(tag);
    return `<span class="pill ${color}" data-filter-type="${filterType}" data-filter-val="${escapeHtml(tag)}">${escapeHtml(tag)}</span>`;
  }).join('');
}

function renderTableView(container, rows, offset) {
  const html = `
    <div class="notion-table-wrapper">
      <table class="notion-table">
        <thead>
          <tr>
            <th>Year</th>
            <th>Question</th>
            <th>Paper</th>
            <th>Topic &amp; Subtopic</th>
            <th>Marks</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          ${rows.map((r, idx) => {
            const globalIdx = offset + idx;
            const status = getRowStatus(r.id);
            return `
              <tr data-row-index="${globalIdx}">
                <td>
                  <span class="year-badge">${escapeHtml(r.year)}</span>
                  <span class="qnum-sub">Q. ${escapeHtml(r.qNum)}</span>
                </td>
                <td class="question-cell" onclick="openDrawer(${globalIdx})">
                  <div class="question-text">${escapeHtml(r.question)}</div>
                </td>
                <td><span class="pill ${getPillColor(r.paper)}" data-filter-type="paper" data-filter-val="${escapeHtml(r.paper)}">${escapeHtml(r.paper)}</span></td>
                <td>
                  <div>${renderPillsHTML(r.topics, 'topic')}</div>
                  <div style="margin-top:0.2rem">${renderPillsHTML(r.subtopics, 'subtopic')}</div>
                </td>
                <td style="white-space:nowrap;font-family:var(--font-mono);font-size:0.78rem;color:var(--text-secondary)">${escapeHtml(r.marks)}</td>
                <td><span class="pill ${getStatusPillClass(status)}" onclick="openDrawer(${globalIdx})">${status}</span></td>
              </tr>
            `;
          }).join('')}
        </tbody>
      </table>
    </div>
  `;
  container.innerHTML = html;
  attachPillClickHandlers(container);
}

function renderGalleryView(container, rows, offset) {
  const html = `
    <div class="gallery-grid">
      ${rows.map((r, idx) => {
        const globalIdx = offset + idx;
        const status = getRowStatus(r.id);
        return `
          <article class="reading-card" onclick="openDrawer(${globalIdx})">
            <div>
              <div class="card-top">
                <span><strong>${escapeHtml(r.year)}</strong> &bull; Q.${escapeHtml(r.qNum)} &bull; ${escapeHtml(r.marks)}</span>
                <span class="pill ${getStatusPillClass(status)}">${status}</span>
              </div>
              <div class="question-text" style="margin-top:0.75rem">${escapeHtml(r.question)}</div>
            </div>
            <div class="card-tags">
              <span class="pill ${getPillColor(r.paper)}" data-filter-type="paper" data-filter-val="${escapeHtml(r.paper)}">${escapeHtml(r.paper)}</span>
              ${renderPillsHTML(r.topics, 'topic')}
            </div>
          </article>
        `;
      }).join('')}
    </div>
  `;
  container.innerHTML = html;
  attachPillClickHandlers(container);
}

function renderGroupedView(container) {
  const groups = new Map();
  const field = state.groupBy;

  state.filteredRows.forEach((row, idx) => {
    let keys = [];
    if (field === 'Paper') keys = [row.paper || 'Uncategorized'];
    else if (field === 'Year') keys = [row.year || 'Unknown'];
    else if (field === 'Status') keys = [getRowStatus(row.id)];
    else if (field === 'Topic') keys = row.topics.length ? row.topics : ['Untagged'];

    keys.forEach(k => {
      if (!groups.has(k)) groups.set(k, []);
      groups.get(k).push({ row, idx });
    });
  });

  const sortedKeys = Array.from(groups.keys()).sort((a, b) => {
    if (field === 'Year') return (Number(b) || 0) - (Number(a) || 0);
    if (field === 'Paper') return getPaperRank(a) - getPaperRank(b);
    return a.localeCompare(b);
  });

  container.innerHTML = sortedKeys.map((groupName, gIdx) => {
    const items = groups.get(groupName);
    const collapsedByDefault = gIdx > 2 ? 'collapsed' : '';
    const hiddenByDefault = gIdx > 2 ? 'hidden' : '';

    return `
      <div class="group-section">
        <div class="group-header ${collapsedByDefault}" onclick="toggleGroup(this)">
          <div class="group-title-wrap">
            <span>▾</span>
            <span class="pill ${getPillColor(groupName)}">${escapeHtml(groupName)}</span>
          </div>
          <span class="group-count">${items.length}</span>
        </div>
        <div class="group-list ${hiddenByDefault}">
          ${items.map(({ row, idx }) => {
            const status = getRowStatus(row.id);
            return `
              <div class="group-item" onclick="openDrawer(${idx})">
                <div class="group-item-meta">
                  <strong>${escapeHtml(row.year)}</strong>
                  <span>Q.${escapeHtml(row.qNum)}</span>
                  <span>&bull; ${escapeHtml(row.marks)}</span>
                  <span class="pill ${getStatusPillClass(status)}">${status}</span>
                </div>
                <div class="question-text">${escapeHtml(row.question)}</div>
              </div>
            `;
          }).join('')}
        </div>
      </div>
    `;
  }).join('');
}

window.toggleGroup = function(headerEl) {
  headerEl.classList.toggle('collapsed');
  const list = headerEl.nextElementSibling;
  list.classList.toggle('hidden');
};

function attachPillClickHandlers(container) {
  container.querySelectorAll('[data-filter-type]').forEach(el => {
    el.addEventListener('click', (e) => {
      e.stopPropagation();
      const type = el.getAttribute('data-filter-type');
      const val = el.getAttribute('data-filter-val');
      state.filters[type] = val;
      const selectMap = { paper: 'paperFilter', topic: 'topicFilter', subtopic: 'subtopicFilter' };
      if (selectMap[type]) document.getElementById(selectMap[type]).value = val;
      applyFiltersAndRender();
    });
  });
}

/* Side-Peek Drawer */
window.openDrawer = function(filteredIndex) {
  if (filteredIndex < 0 || filteredIndex >= state.filteredRows.length) return;
  state.activeDrawerIndex = filteredIndex;
  const row = state.filteredRows[filteredIndex];
  const saved = state.userProgress[row.id] || { status: 'Not Started', notes: '' };

  document.getElementById('drawerBreadcrumb').textContent = `${row.year} • Q.${row.qNum} (${filteredIndex + 1} of ${state.filteredRows.length})`;
  document.getElementById('prevQuestionBtn').disabled = filteredIndex === 0;
  document.getElementById('nextQuestionBtn').disabled = filteredIndex === state.filteredRows.length - 1;

  const drawerBody = document.getElementById('drawerBody');
  drawerBody.innerHTML = `
    <div class="drawer-question-title">${escapeHtml(row.question)}</div>

    <div class="prop-table">
      <div class="prop-label">Revision Status</div>
      <div>
        <select id="drawerStatusSelect" style="padding:0.35rem 0.6rem;border-radius:5px;border:1px solid var(--border-color);background:var(--bg-subtle);color:var(--text-primary);font-weight:500;">
          <option value="Not Started" ${saved.status === 'Not Started' ? 'selected' : ''}>Not Started</option>
          <option value="Revised" ${saved.status === 'Revised' ? 'selected' : ''}>Revised</option>
          <option value="Drafted Answer" ${saved.status === 'Drafted Answer' ? 'selected' : ''}>Drafted Answer</option>
          <option value="Mastered" ${saved.status === 'Mastered' ? 'selected' : ''}>Mastered</option>
        </select>
      </div>

      <div class="prop-label">Year &amp; Number</div>
      <div><strong>${escapeHtml(row.year)}</strong> &mdash; Question ${escapeHtml(row.qNum)}</div>

      <div class="prop-label">Marks &amp; Limit</div>
      <div>${escapeHtml(row.marks || '—')}</div>

      <div class="prop-label">Paper</div>
      <div><span class="pill ${getPillColor(row.paper)}">${escapeHtml(row.paper)}</span></div>

      <div class="prop-label">Topic</div>
      <div>${renderPillsHTML(row.topics, 'topic')}</div>

      <div class="prop-label">Subtopic</div>
      <div>${renderPillsHTML(row.subtopics, 'subtopic')}</div>

      <div class="prop-label">Key Concepts</div>
      <div>${row.concepts.length ? renderPillsHTML(row.concepts, 'concept') : '<span style="color:var(--text-muted)">None tagged</span>'}</div>
    </div>

    <div class="drawer-notes-section">
      <label for="drawerNotesInput">Personal Structure, Scholars &amp; Notes (Auto-saved)</label>
      <textarea id="drawerNotesInput" class="drawer-notes-textarea" placeholder="Jot down thinkers, scholars, Supreme Court cases, or intro-body-conclusion points...">${escapeHtml(saved.notes || '')}</textarea>
    </div>
  `;

  document.getElementById('drawerStatusSelect').addEventListener('change', (e) => {
    state.userProgress[row.id] = {
      status: e.target.value,
      notes: document.getElementById('drawerNotesInput').value
    };
    saveUserProgress();
    renderCurrentView();
  });

  document.getElementById('drawerNotesInput').addEventListener('input', (e) => {
    state.userProgress[row.id] = {
      status: document.getElementById('drawerStatusSelect').value,
      notes: e.target.value
    };
    saveUserProgress();
  });

  document.getElementById('drawerBackdrop').classList.remove('hidden');
  document.getElementById('sidePeekDrawer').classList.add('open');
  document.getElementById('sidePeekDrawer').setAttribute('aria-hidden', 'false');
};

function closeDrawer() {
  state.activeDrawerIndex = null;
  document.getElementById('drawerBackdrop').classList.add('hidden');
  document.getElementById('sidePeekDrawer').classList.remove('open');
  document.getElementById('sidePeekDrawer').setAttribute('aria-hidden', 'true');
}

function updateProgressSummary() {
  const total = state.allRows.length;
  const completed = Object.values(state.userProgress).filter(p => p.status && p.status !== 'Not Started').length;
  document.getElementById('progressSummary').textContent = `${completed} / ${total} REVISED`;
}

function bindEvents() {
  document.querySelectorAll('.view-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.view-tab').forEach(t => {
        t.classList.remove('active');
        t.setAttribute('aria-selected', 'false');
      });
      tab.classList.add('active');
      tab.setAttribute('aria-selected', 'true');
      state.currentView = tab.dataset.view;
      renderCurrentView();
    });
  });

  const searchInput = document.getElementById('searchInput');
  searchInput.addEventListener('input', (e) => {
    state.filters.search = e.target.value.trim();
    applyFiltersAndRender();
  });

  const filterMap = {
    paperFilter: 'paper',
    topicFilter: 'topic',
    subtopicFilter: 'subtopic',
    yearFilter: 'year',
    marksFilter: 'marks',
    statusFilter: 'status'
  };

  Object.entries(filterMap).forEach(([elId, filterKey]) => {
    document.getElementById(elId).addEventListener('change', (e) => {
      state.filters[filterKey] = e.target.value;
      applyFiltersAndRender();
    });
  });

  document.getElementById('groupBySelect').addEventListener('change', (e) => {
    state.groupBy = e.target.value;
    renderCurrentView();
  });

  document.getElementById('sortSelect').addEventListener('change', (e) => {
    state.sortBy = e.target.value;
    applyFiltersAndRender();
  });

  document.getElementById('resetFiltersBtn').addEventListener('click', () => {
    state.filters = { search: '', paper: 'ALL', topic: 'ALL', subtopic: 'ALL', year: 'ALL', marks: 'ALL', status: 'ALL' };
    searchInput.value = '';
    Object.keys(filterMap).forEach(id => { document.getElementById(id).value = 'ALL'; });
    applyFiltersAndRender();
  });

  document.getElementById('prevPageBtn').addEventListener('click', () => {
    if (state.currentPage > 1) {
      state.currentPage--;
      renderCurrentView();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  });

  document.getElementById('nextPageBtn').addEventListener('click', () => {
    const totalPages = Math.ceil(state.filteredRows.length / PAGE_SIZE);
    if (state.currentPage < totalPages) {
      state.currentPage++;
      renderCurrentView();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  });

  document.getElementById('closeDrawerBtn').addEventListener('click', closeDrawer);
  document.getElementById('drawerBackdrop').addEventListener('click', closeDrawer);
  document.getElementById('prevQuestionBtn').addEventListener('click', () => openDrawer(state.activeDrawerIndex - 1));
  document.getElementById('nextQuestionBtn').addEventListener('click', () => openDrawer(state.activeDrawerIndex + 1));

  document.getElementById('copyQuestionBtn').addEventListener('click', () => {
    if (state.activeDrawerIndex === null) return;
    const r = state.filteredRows[state.activeDrawerIndex];
    const formatted = `[${r.year} | ${r.paper} | ${r.marks}]\n${r.question}`;
    navigator.clipboard.writeText(formatted);
    const btn = document.getElementById('copyQuestionBtn');
    btn.textContent = 'Copied!';
    setTimeout(() => { btn.textContent = 'Copy'; }, 1500);
  });

  document.getElementById('themeToggleBtn').addEventListener('click', () => {
    const html = document.documentElement;
    const next = html.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    html.setAttribute('data-theme', next);
    updateThemeButton(next);
    savePrefs();
  });

  document.getElementById('fontDownBtn').addEventListener('click', () => setFontSize('small'));
  document.getElementById('fontResetBtn').addEventListener('click', () => setFontSize('medium'));
  document.getElementById('fontUpBtn').addEventListener('click', () => setFontSize('large'));

  document.getElementById('exportProgressBtn').addEventListener('click', () => {
    const blob = new Blob([JSON.stringify(state.userProgress, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `psir-pyq-notes-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === '/' && document.activeElement.tagName !== 'INPUT' && document.activeElement.tagName !== 'TEXTAREA') {
      e.preventDefault();
      searchInput.focus();
    } else if (e.key === 'Escape' && state.activeDrawerIndex !== null) {
      closeDrawer();
    } else if (state.activeDrawerIndex !== null && document.activeElement.tagName !== 'TEXTAREA') {
      if (e.key === 'ArrowDown') { e.preventDefault(); openDrawer(state.activeDrawerIndex + 1); }
      if (e.key === 'ArrowUp') { e.preventDefault(); openDrawer(state.activeDrawerIndex - 1); }
    }
  });
}

function setFontSize(size) {
  document.documentElement.setAttribute('data-font-size', size);
  savePrefs();
}

function updateThemeButton(theme) {
  document.getElementById('themeIcon').textContent = theme === 'dark' ? '☀️' : '🌙';
  document.querySelector('#themeToggleBtn .btn-label').textContent = theme === 'dark' ? 'Light' : 'Dark';
}

function savePrefs() {
  const prefs = {
    theme: document.documentElement.getAttribute('data-theme'),
    fontSize: document.documentElement.getAttribute('data-font-size')
  };
  localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
}

function applySavedPrefs() {
  try {
    const prefs = JSON.parse(localStorage.getItem(PREFS_KEY));
    if (prefs?.theme) {
      document.documentElement.setAttribute('data-theme', prefs.theme);
      updateThemeButton(prefs.theme);
    }
    if (prefs?.fontSize) {
      document.documentElement.setAttribute('data-font-size', prefs.fontSize);
    }
  } catch {}
}

function escapeHtml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

init();