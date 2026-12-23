(() => {
  const $ = (id) => document.getElementById(id);
  const cfg = window.EXAM_CONFIG || {};
  const configured = cfg.SUPABASE_URL && cfg.SUPABASE_ANON_KEY && window.supabase;
  const client = configured ? window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY) : null;
  let allRows = [];
  let adminCode = '';
  let loggedIn = false;

  const escapeText = (value) => String(value ?? '');
  const formatDate = (value) => {
    if (!value) return '—';
    const d = new Date(value);
    return Number.isNaN(d.getTime()) ? '—' : d.toLocaleString('si-LK', { dateStyle: 'medium', timeStyle: 'short' });
  };
  const showError = (message) => {
    $('adminError').textContent = message;
    $('adminError').classList.remove('hidden');
  };
  const invoke = async (code) => {
    if (!client) throw new Error('Supabase සැකසුම් පරීක්ෂා කරන්න.');
    const { data, error } = await client.functions.invoke('exam-api', { body: { action: 'dashboard', adminCode: code } });
    if (error) {
      try { const detail = await error.context?.json?.(); throw new Error(detail?.error || error.message); }
      catch (e) { if (e instanceof Error && e.message !== error.message) throw e; throw new Error(error.message || 'ප්‍රතිඵල ලබාගත නොහැක.'); }
    }
    if (!data?.success) throw new Error(data?.error || 'ප්‍රතිඵල ලබාගත නොහැක.');
    return Array.isArray(data.results) ? data.results : [];
  };

  $('adminForm').addEventListener('submit', async (event) => {
    event.preventDefault();
    adminCode = $('adminCode').value;
    $('adminLoginBtn').disabled = true;
    $('adminLoginBtn').textContent = 'පරීක්ෂා කරමින්...';
    $('adminError').classList.add('hidden');
    try {
      allRows = await invoke(adminCode);
      loggedIn = true;
      $('adminLogin').classList.add('hidden');
      $('adminDashboard').classList.remove('hidden');
      render();
    } catch (error) {
      showError(error.message);
    } finally {
      $('adminLoginBtn').disabled = false;
      $('adminLoginBtn').textContent = 'පාලක පුවරුව විවෘත කරන්න';
    }
  });

  function getVisibleRows() {
    const query = $('studentSearch').value.trim().toLocaleLowerCase();
    const ranked = [...allRows].sort((a,b) => Number(b.score) - Number(a.score) || new Date(a.submitted_at) - new Date(b.submitted_at));
    const rankByAttempt = new Map(ranked.map((row, index) => [row.attempt_id || `${row.student_name}|${row.submitted_at}|${index}`, index + 1]));
    const rows = allRows.map((row, index) => ({ ...row, _sourceIndex: index, _rank: rankByAttempt.get(row.attempt_id || `${row.student_name}|${row.submitted_at}|${ranked.indexOf(row)}`) || index + 1 }))
      .filter(row => escapeText(row.student_name).toLocaleLowerCase().includes(query));
    const mode = $('sortResults').value;
    if (mode === 'low') rows.sort((a,b) => Number(a.score) - Number(b.score));
    else if (mode === 'recent') rows.sort((a,b) => new Date(b.submitted_at) - new Date(a.submitted_at));
    else if (mode === 'name') rows.sort((a,b) => escapeText(a.student_name).localeCompare(escapeText(b.student_name), 'si'));
    else rows.sort((a,b) => Number(b.score) - Number(a.score) || new Date(a.submitted_at) - new Date(b.submitted_at));
    return rows;
  }

  function renderStats() {
    const scores = allRows.map(r => Number(r.score) || 0);
    const total = scores.length;
    $('statStudents').textContent = total;
    $('statAverage').textContent = total ? (scores.reduce((a,b) => a+b, 0) / total).toFixed(1) : '0';
    $('statHighest').textContent = total ? Math.max(...scores) : '0';
    $('statLowest').textContent = total ? Math.min(...scores) : '0';
    $('dashboardUpdated').textContent = `අවසන් යාවත්කාලීන කිරීම: ${new Date().toLocaleString('si-LK')}`;
  }

  function appendCell(row, value, className='') {
    const td = document.createElement('td');
    td.textContent = escapeText(value);
    if (className) td.className = className;
    row.appendChild(td);
  }

  function render() {
    renderStats();
    const rows = getVisibleRows();
    $('visibleCount').textContent = `පෙන්වන ප්‍රතිඵල ${rows.length} / ${allRows.length}`;
    $('resultsEmpty').classList.toggle('hidden', rows.length !== 0);
    $('desktopTableWrap')?.classList.toggle('hidden', rows.length === 0);
    const body = $('resultsTableBody');
    body.replaceChildren();
    const mobile = $('mobileResults');
    mobile.replaceChildren();

    rows.forEach((r, index) => {
      const rank = r._rank;
      const tr = document.createElement('tr');
      appendCell(tr, rank, 'rank-cell');
      appendCell(tr, r.student_name);
      appendCell(tr, `${r.score}/100`, 'score-cell');
      appendCell(tr, r.correct_count);
      appendCell(tr, r.wrong_count);
      appendCell(tr, r.unanswered_count);
      appendCell(tr, formatDate(r.submitted_at));
      const status = document.createElement('td');
      const badge = document.createElement('span'); badge.className = 'status-badge'; badge.textContent = 'භාරදී ඇත'; status.appendChild(badge); tr.appendChild(status);
      body.appendChild(tr);

      const card = document.createElement('article'); card.className = 'mobile-result-card';
      const top = document.createElement('div'); top.className = 'mobile-result-top';
      const rankEl = document.createElement('span'); rankEl.className = 'mobile-rank'; rankEl.textContent = `#${rank}`;
      const nameEl = document.createElement('strong'); nameEl.textContent = escapeText(r.student_name);
      const scoreEl = document.createElement('b'); scoreEl.className = 'mobile-score'; scoreEl.textContent = `${r.score}/100`;
      top.append(rankEl, nameEl, scoreEl);
      const details = document.createElement('div'); details.className = 'mobile-result-stats';
      [['නිවැරදි',r.correct_count],['වැරදි',r.wrong_count],['හිස්',r.unanswered_count]].forEach(([label,value]) => {
        const item = document.createElement('span'); item.textContent = `${label}: ${value}`; details.appendChild(item);
      });
      const date = document.createElement('small'); date.className = 'mobile-date'; date.textContent = `භාරදුන් වේලාව: ${formatDate(r.submitted_at)}`;
      card.append(top, details, date); mobile.appendChild(card);
    });
  }

  async function refresh() {
    if (!loggedIn) return;
    $('refreshResultsBtn').disabled = true;
    $('refreshResultsBtn').textContent = 'යාවත්කාලීන කරමින්...';
    try { allRows = await invoke(adminCode); render(); }
    catch (error) { alert(error.message); }
    finally { $('refreshResultsBtn').disabled = false; $('refreshResultsBtn').textContent = '↻ යාවත්කාලීන කරන්න'; }
  }

  function exportCsv() {
    const rows = getVisibleRows();
    const header = ['Rank','Student name','Score','Correct answers','Wrong answers','Unanswered','Submitted at','Submission reason'];
    const data = rows.map(r => [r._rank,r.student_name,r.score,r.correct_count,r.wrong_count,r.unanswered_count,r.submitted_at,r.submission_reason]);
    const quote = value => `"${String(value ?? '').replaceAll('"','""')}"`;
    const csv = '\ufeff' + [header,...data].map(row => row.map(quote).join(',')).join('\r\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url; link.download = `logic-exam-results-${new Date().toISOString().slice(0,10)}.csv`;
    document.body.appendChild(link); link.click(); link.remove(); URL.revokeObjectURL(url);
  }

  $('studentSearch').addEventListener('input', render);
  $('sortResults').addEventListener('change', render);
  $('refreshResultsBtn').addEventListener('click', refresh);
  $('exportCsvBtn').addEventListener('click', exportCsv);
  $('adminLogoutBtn').addEventListener('click', () => window.ExamAdmin.lock());

  window.ExamAdmin = {
    onOpen() {
      if (loggedIn) $('adminDashboard').classList.remove('hidden');
    },
    lock() {
      loggedIn = false; adminCode = ''; allRows = [];
      $('adminCode').value = '';
      $('adminDashboard').classList.add('hidden');
      $('adminLogin').classList.remove('hidden');
      $('adminError').classList.add('hidden');
    }
  };
})();
