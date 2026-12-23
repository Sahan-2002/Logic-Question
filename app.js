const QUESTIONS_URL = './questions.json';
const $ = (id) => document.getElementById(id);
const config = window.EXAM_CONFIG || {};
let supabaseClient = null, questions = [], answers = {}, current = 0, attemptToken = null, student = null, deadline = null, timerHandle = null, submitting = false;
const configured = config.SUPABASE_URL && !config.SUPABASE_URL.includes('YOUR-PROJECT') && config.SUPABASE_ANON_KEY && !config.SUPABASE_ANON_KEY.includes('YOUR_');
if (configured && window.supabase) supabaseClient = window.supabase.createClient(config.SUPABASE_URL, config.SUPABASE_ANON_KEY);
if (!configured) { $('setupNotice').classList.remove('hidden'); $('setupNotice').textContent = 'සංවර්ධන සැකසුම: Supabase ව්‍යාපෘතියේ URL සහ anon key එක config.js ගොනුවට එක් කළ පසු විභාගය ආරම්භ කළ හැක. GitHub Pages වෙත යැවීමට පෙර README උපදෙස් අනුගමනය කරන්න.'; $('startBtn').disabled = true; }
fetch(QUESTIONS_URL).then(r => r.json()).then(data => { questions = data; }).catch(() => { $('setupNotice').classList.remove('hidden'); $('setupNotice').textContent = 'ප්‍රශ්න පූරණය කළ නොහැක. questions.json ගොනුව තිබේදැයි පරීක්ෂා කරන්න.'; });

$('registerForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  if (!supabaseClient || questions.length !== 50) return;
  const name = $('studentName').value.trim(), code = $('accessCode').value.trim();
  if (!name || !code) return;
  $('startBtn').disabled = true; $('startBtn').textContent = 'සකස් කරමින්...';
  try {
    const { data, error } = await supabaseClient.functions.invoke('exam-api', { body: { action: 'start', name, accessCode: code } });
    if (error) throw new Error(await readFunctionError(error));
    if (!data?.success) throw new Error(data?.error || 'විභාගය ආරම්භ කළ නොහැක.');
    student = { name }; attemptToken = data.token; deadline = new Date(data.expiresAt).getTime();
    sessionStorage.setItem('examAttempt', JSON.stringify({ student, attemptToken, deadline }));
    $('studentLabel').textContent = name;
    $('registerView').classList.add('hidden'); $('examView').classList.remove('hidden');
    renderGrid(); renderQuestion(); startTimer();
  } catch (err) { alert(err.message || 'දෝෂයක් ඇතිවිය. නැවත උත්සාහ කරන්න.'); }
  finally { $('startBtn').disabled = false; $('startBtn').innerHTML = 'විභාගය ආරම්භ කරන්න <span>→</span>'; }
});
async function readFunctionError(err) { try { const ctx = err.context; if (ctx?.json) { const j = await ctx.json(); return j.error || err.message; } } catch {} return err.message; }
function renderGrid() {
  $('questionGrid').innerHTML = '';
  questions.forEach((q, i) => { const b = document.createElement('button'); b.className = 'qnav'; b.textContent = String(i + 1); b.type = 'button'; b.addEventListener('click', () => { current = i; renderQuestion(); }); $('questionGrid').appendChild(b); });
  updateProgress();
}
function renderQuestion() {
  const q = questions[current]; $('questionNumber').textContent = `ප්‍රශ්නය ${String(q.id).padStart(2,'0')} / 50`;
  $('questionText').textContent = q.question || 'ප්‍රශ්නය සඳහා අන්තර්ගතය නොමැත.';
  $('options').innerHTML = '';
  q.options.forEach((value, i) => {
    const label = document.createElement('label'); label.className = 'option' + (answers[q.id] === i + 1 ? ' selected' : '');
    const radio = document.createElement('input'); radio.type = 'radio'; radio.name = `q${q.id}`; radio.value = i + 1; radio.checked = answers[q.id] === i + 1;
    radio.addEventListener('change', () => { answers[q.id] = i + 1; renderQuestion(); updateProgress(); saveLocal(); });
    const num = document.createElement('span'); num.className = 'opt-num'; num.textContent = `(${i+1})`;
    const text = document.createElement('span'); text.className = 'option-text'; text.textContent = value || '—';
    label.append(radio, num, text); $('options').appendChild(label);
  });
  $('prevBtn').disabled = current === 0; $('prevBtn').style.opacity = current === 0 ? '.45' : '1';
  $('nextBtn').textContent = current === 49 ? 'අවසන් ප්‍රශ්නය' : 'ඊළඟ ප්‍රශ්නය →';
  const page = q.paperPage; if (page) { $('paperHint').classList.remove('hidden'); $('paperHint').innerHTML = `මෙම ප්‍රශ්නයේ රූප සටහන සඳහා <a href="assets/page-${String(page).padStart(2,'0')}.jpg" target="_blank" rel="noopener">මුල් ප්‍රශ්න පත්‍රයේ ${page} වන පිටුව විවෘත කරන්න</a>.`; } else $('paperHint').classList.add('hidden');
  [...$('questionGrid').children].forEach((b,i) => { b.classList.toggle('current',i===current); b.classList.toggle('done',!!answers[i+1]); });
  updateProgress();
}
function updateProgress() { const count = Object.keys(answers).length; $('progressText').textContent = `පිළිතුරු දී ඇති ප්‍රශ්න ${count} / 50`; $('progressPct').textContent = `${Math.round(count/50*100)}%`; $('progressBar').style.width = `${count/50*100}%`; $('navCount').textContent = `${count} / 50`; }
function saveLocal() { sessionStorage.setItem('examAnswers', JSON.stringify(answers)); }
$('prevBtn').addEventListener('click', () => { if (current > 0) { current--; renderQuestion(); }});
$('nextBtn').addEventListener('click', () => { if (current < 49) { current++; renderQuestion(); }});
$('clearBtn').addEventListener('click', () => { delete answers[current+1]; saveLocal(); renderQuestion(); });
$('submitBtn').addEventListener('click', () => { const blank = 50 - Object.keys(answers).length; $('confirmText').textContent = `ඔබ පිළිතුරු නොදුන් ප්‍රශ්න ${blank} ක් ඇත. භාරදුන් පසු පිළිතුරු වෙනස් කළ නොහැක.`; $('confirmModal').classList.remove('hidden'); });
$('cancelSubmit').addEventListener('click', () => $('confirmModal').classList.add('hidden'));
$('confirmSubmit').addEventListener('click', () => { $('confirmModal').classList.add('hidden'); submitExam('student'); });
function paintTimer() {
  if (!deadline) return;
  const left = Math.max(0, deadline - Date.now());
  const h = Math.floor(left/3600000), m = Math.floor(left%3600000/60000), s = Math.floor(left%60000/1000);
  $('timer').textContent = [h,m,s].map(x=>String(x).padStart(2,'0')).join(':');
  $('timer').parentElement.classList.toggle('warning',left<300000);
  if (left <= 0) submitExam('timeout');
}
function startTimer() {
  clearInterval(timerHandle);
  paintTimer();
  timerHandle = setInterval(paintTimer, 250);
}
async function submitExam(reason) {
  if (submitting || !attemptToken) return;
  submitting = true; clearInterval(timerHandle); $('submitBtn').disabled = true;
  $('submitBtn').textContent = 'පිළිතුරු භාරදෙමින්...';
  try {
    const { data, error } = await supabaseClient.functions.invoke('exam-api', { body: { action: 'submit', token: attemptToken, answers, reason } });
    if (error) throw new Error(await readFunctionError(error));
    if (!data?.success) throw new Error(data?.error || 'ප්‍රතිඵල භාරදිය නොහැකි විය.');
    sessionStorage.removeItem('examAttempt'); sessionStorage.removeItem('examAnswers');
    $('examView').classList.add('hidden'); $('resultView').classList.remove('hidden');
    $('resultStudent').textContent = student.name; $('scoreValue').textContent = data.score;
    $('correctCount').textContent = data.correct; $('wrongCount').textContent = data.wrong; $('blankCount').textContent = data.unanswered;
  } catch (err) {
    submitting = false;
    $('submitBtn').disabled = false;
    $('submitBtn').textContent = 'නැවත පිළිතුරු භාරදීමට උත්සාහ කරන්න';
    if (reason === 'timeout') {
      $('timer').textContent = 'කාලය අවසන්';
      $('setupNotice').classList.remove('hidden');
      $('setupNotice').textContent = 'කාලය අවසන් වී ඇත. අන්තර්ජාල සම්බන්ධතාව නැවත ලැබුණු විට පිළිතුරු ස්වයංක්‍රීයව භාරදීමට උත්සාහ කරනු ඇත.';
      window.setTimeout(() => submitExam('timeout'), 5000);
    } else {
      alert(`ප්‍රතිඵල යැවීමේදී දෝෂයක්: ${err.message}. අන්තර්ජාල සම්බන්ධතාව පරීක්ෂා කර නැවත උත්සාහ කරන්න.`);
    }
  }
}
// Re-check the absolute server-issued deadline when the tab becomes active again.
document.addEventListener('visibilitychange', () => { if (!document.hidden && !$('examView').classList.contains('hidden')) paintTimer(); });
window.addEventListener('focus', () => { if (!$('examView').classList.contains('hidden')) paintTimer(); });
window.addEventListener('pageshow', () => { if (!$('examView').classList.contains('hidden')) paintTimer(); });
window.addEventListener('beforeunload', (e) => { if (! $('examView').classList.contains('hidden') && !submitting) { e.preventDefault(); e.returnValue = ''; } });
// Restore an in-progress attempt after an accidental refresh in the same browser session.
(async function restoreAttempt(){ const raw=sessionStorage.getItem('examAttempt'); if(!raw || !supabaseClient) return; try { const saved=JSON.parse(raw); student=saved.student; attemptToken=saved.attemptToken; deadline=saved.deadline; answers=JSON.parse(sessionStorage.getItem('examAnswers')||'{}'); const data=await fetch(QUESTIONS_URL).then(r=>r.json()); questions=data; $('studentLabel').textContent=student.name; $('registerView').classList.add('hidden'); $('examView').classList.remove('hidden'); renderGrid(); renderQuestion(); if(deadline<=Date.now()) submitExam('timeout'); else startTimer(); } catch { sessionStorage.removeItem('examAttempt'); }} )();
