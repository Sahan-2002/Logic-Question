(() => {
  const $ = (id) => document.getElementById(id);
  const home = $('portalHome');
  const student = $('studentArea');
  const teacher = $('teacherArea');
  const homeBtn = $('homeBtn');
  const brandHome = $('brandHome');

  function show(view) {
    if (view !== 'teacher' && teacher && !teacher.classList.contains('hidden') && window.ExamAdmin) window.ExamAdmin.lock();
    home.classList.toggle('hidden', view !== 'home');
    student.classList.toggle('hidden', view !== 'student');
    teacher.classList.toggle('hidden', view !== 'teacher');
    homeBtn.classList.toggle('hidden', view === 'home');
    if (view === 'home') history.replaceState(null, '', location.pathname + location.search);
    if (view === 'teacher') history.replaceState(null, '', '#teacher');
    if (view === 'student') history.replaceState(null, '', '#student');
    window.scrollTo({ top: 0, behavior: 'instant' });
  }

  $('openStudentBtn').addEventListener('click', () => show('student'));
  $('openTeacherBtn').addEventListener('click', () => {
    show('teacher');
    if (window.ExamAdmin) window.ExamAdmin.onOpen();
  });
  homeBtn.addEventListener('click', () => {
    const active = sessionStorage.getItem('examAttempt');
    if (active) {
      alert('විභාගය අවසන් කර භාරදෙන තුරු මෙම පිටුවෙන් පිටවිය නොහැක.');
      return;
    }
    show('home');
  });
  brandHome.addEventListener('click', (e) => {
    e.preventDefault();
    if (sessionStorage.getItem('examAttempt')) {
      alert('විභාගය අවසන් කර භාරදෙන තුරු මෙම පිටුවෙන් පිටවිය නොහැක.');
      return;
    }
    show('home');
  });
  $('studentHomeAfterResult').addEventListener('click', () => show('home'));

  // Restore an active exam in the student area after a browser refresh.
  const activeAttempt = sessionStorage.getItem('examAttempt');
  const initialView = location.hash === '#teacher' ? 'teacher' : (activeAttempt || location.hash === '#student' ? 'student' : 'home');
  show(initialView);
  if (initialView === 'teacher' && window.ExamAdmin) window.ExamAdmin.onOpen();
})();
