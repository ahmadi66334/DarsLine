/* =========================================================
   DARSLINE - MAIN APPLICATION
   Version: 2.0
   Separate chapter lessons and quiz files
========================================================= */

"use strict";

/* =========================
   1. CONFIGURATION
========================= */

const CONFIG = {
  catalogURL: "data/catalog.json",

  lessonPath: (subject, grade, chapter) =>
    `data/lessons/${subject}/grade${grade}/chapter${chapter}.json`,

  quizPath: (subject, grade, chapter) =>
    `data/quizzes/${subject}/grade${grade}/chapter${chapter}.json`
};


/* =========================
   2. APPLICATION STATE
========================= */

const state = {
  catalog: {},
  subject: null,
  grade: null,
  chapter: null,
  section: null,
  topic: 0,
  page: 0,

  view: "home",

  chapterContent: null,
  quizData: null,

  quizIndex: 0,
  quizAnswers: [],
  quizFinished: false,

  loading: false
};


/* =========================
   3. LOCAL STORAGE
========================= */

const STORAGE_KEY = "darsline_progress_v2";

function loadProgress() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || {
      points: 0,
      completed: [],
      visited: [],
      quizResults: []
    };
  } catch (error) {
    return {
      points: 0,
      completed: [],
      visited: [],
      quizResults: []
    };
  }
}

let progress = loadProgress();

function saveProgress() {
  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify(progress)
  );

  updatePoints();
}

function updatePoints() {
  const element = document.getElementById("totalPoints");

  if (element) {
    element.textContent = progress.points || 0;
  }
}

function isCompleted(id) {
  return progress.completed.includes(id);
}

function markCompleted(id) {
  if (!progress.completed.includes(id)) {
    progress.completed.push(id);
    progress.points += 5;
    saveProgress();
  }
}

function markVisited(id) {
  if (!progress.visited.includes(id)) {
    progress.visited.push(id);
    saveProgress();
  }
}


/* =========================
   4. BASIC HELPERS
========================= */

function $(selector) {
  return document.querySelector(selector);
}

function escapeHTML(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function subjectData() {
  return state.catalog[state.subject];
}

function gradeData() {
  return subjectData()?.grades?.[state.grade];
}

function chapterData() {
  return gradeData()?.chapters?.[state.chapter];
}

function sectionData() {
  return chapterData()?.lessons?.[state.section];
}

function chapterNumber() {
  const chapter = chapterData();

  const number = chapter?.number ?? (state.chapter + 1);

  return String(number).padStart(2, "0");
}

function chapterTitle() {
  return chapterData()?.title || "فصل";
}

function sectionTitle() {
  return sectionData()?.title || "مبحث";
}

function sectionKey() {
  const section = sectionData();

  return section?.id ||
    `${state.subject}-${state.grade}-${state.chapter}-${state.section}`;
}

function subjectTitle() {
  return subjectData()?.title || state.subject;
}

function gradeTitle() {
  return gradeData()?.title || `پایه ${state.grade}`;
}


/* =========================
   5. FETCH JSON FILES
========================= */

async function fetchJSON(url) {
  const response = await fetch(url, {
    cache: "no-cache"
  });

  if (!response.ok) {
    throw new Error(
      `خطا در دریافت فایل: ${url} (${response.status})`
    );
  }

  return await response.json();
}


/* =========================
   6. LOAD CATALOG
========================= */

async function loadCatalog() {
  try {
    state.catalog = await fetchJSON(CONFIG.catalogURL);

    if (!state.catalog || typeof state.catalog !== "object") {
      throw new Error("ساختار کاتالوگ معتبر نیست.");
    }

    home();

  } catch (error) {
    showError(
      "بارگذاری اطلاعات درس‌ها ناموفق بود.",
      error.message
    );
  }
}


/* =========================
   7. PAGE CONTAINER
========================= */

function setView(html) {
  const view = $("#view");

  if (view) {
    view.innerHTML = html;
  }
}

function setHero(title, description = "") {
  const hero = $("#hero");

  if (!hero) return;

  hero.innerHTML = `
    <div class="hero-content">
      <h1>${escapeHTML(title)}</h1>
      <p>${escapeHTML(description)}</p>
    </div>
  `;
}

function showError(title, detail = "") {
  setHero("درس‌لاین", "سامانه آموزش و یادگیری");

  setView(`
    <div class="error-box">
      <h2>${escapeHTML(title)}</h2>
      <p>${escapeHTML(detail)}</p>
      <button onclick="home()">بازگشت به خانه</button>
    </div>
  `);
}


/* =========================
   8. HOME PAGE
========================= */

function home() {
  state.subject = null;
  state.grade = null;
  state.chapter = null;
  state.section = null;

  state.chapterContent = null;
  state.quizData = null;

  state.view = "home";

  setHero(
    "به درس‌لاین خوش آمدید",
    "مسیر یادگیری خود را انتخاب کنید."
  );

  const subjects = Object.entries(state.catalog);

  let html = `
    <section class="subject-grid">
  `;

  subjects.forEach(([id, subject]) => {
    html += `
      <button
        class="subject-card"
        onclick="subjects('${escapeHTML(id)}')"
      >
        <span class="subject-title">
          ${escapeHTML(subject.title || id)}
        </span>

        <span class="subject-description">
          مشاهده پایه‌ها و فصل‌ها
        </span>
      </button>
    `;
  });

  html += `
    </section>

    <section class="profile-section">
      <h2>وضعیت یادگیری</h2>

      <div class="profile-card">
        <p>امتیاز شما:
          <strong>${progress.points || 0}</strong>
        </p>

        <p>مباحث تکمیل‌شده:
          <strong>${progress.completed.length}</strong>
        </p>

        <button onclick="showProfile()">
          مشاهده کارنامه
        </button>
      </div>
    </section>
  `;

  setView(html);

  updatePoints();
}


/* =========================
   9. SUBJECT PAGE
========================= */

function subjects(subjectId) {
  if (!state.catalog[subjectId]) {
    return home();
  }

  state.subject = subjectId;
  state.grade = null;
  state.chapter = null;
  state.section = null;

  state.chapterContent = null;

  state.view = "subjects";

  const subject = subjectData();

  setHero(
    subject.title,
    "پایه تحصیلی خود را انتخاب کنید."
  );

  let html = `
    <button class="back-button" onclick="home()">
      ← بازگشت
    </button>

    <div class="grade-grid">
  `;

  Object.entries(subject.grades || {}).forEach(([gradeId, grade]) => {
    html += `
      <button
        class="grade-card"
        onclick="grades('${gradeId}')"
      >
        <h2>${escapeHTML(grade.title || `پایه ${gradeId}`)}</h2>
        <span>مشاهده فصل‌ها</span>
      </button>
    `;
  });

  html += `</div>`;

  setView(html);
}


/* =========================
   10. GRADE PAGE
========================= */

function grades(gradeId) {
  if (!subjectData()?.grades?.[gradeId]) {
    return home();
  }

  state.grade = String(gradeId);
  state.chapter = null;
  state.section = null;

  state.chapterContent = null;

  state.view = "grades";

  setHero(
    gradeTitle(),
    "فصل موردنظر را انتخاب کنید."
  );

  const chapters = gradeData().chapters || [];

  let html = `
    <button
      class="back-button"
      onclick="subjects('${state.subject}')"
    >
      ← بازگشت به درس‌ها
    </button>

    <div class="chapter-grid">
  `;

  chapters.forEach((chapter, index) => {
    const count = chapter.lessons?.length || 0;

    html += `
      <button
        class="chapter-card"
        onclick="chapters(${index})"
      >
        <span class="chapter-number">
          فصل ${escapeHTML(chapter.number ?? index + 1)}
        </span>

        <h2>${escapeHTML(chapter.title)}</h2>

        <span>${count} مبحث آموزشی</span>
      </button>
    `;
  });

  html += `</div>`;

  setView(html);
}


/* =========================
   11. CHAPTER PAGE
========================= */

function chapters(chapterIndex) {
  if (!gradeData()?.chapters?.[chapterIndex]) {
    return;
  }

  state.chapter = chapterIndex;
  state.section = null;

  state.chapterContent = null;
  state.quizData = null;

  state.view = "chapters";

  const chapter = chapterData();
  const sections = chapter.lessons || [];

  setHero(
    chapter.title,
    "مبحث موردنظر را برای مطالعه انتخاب کنید."
  );

  let html = `
    <button
      class="back-button"
      onclick="grades('${state.grade}')"
    >
      ← بازگشت به فصل‌ها
    </button>

    <div class="section-list">
  `;

  sections.forEach((section, index) => {
    const key = section.id ||
      `${state.subject}-${state.grade}-${state.chapter}-${index}`;

    const done = isCompleted(key);

    html += `
      <button
        class="section-card"
        onclick="openRoadmap(${index})"
      >
        <span class="section-status">
          ${done ? "✓ تکمیل‌شده" : "مطالعه نشده"}
        </span>

        <h3>${escapeHTML(section.title)}</h3>

        <span>
          ${(section.topics || []).length} ریزمبحث
        </span>
      </button>
    `;
  });

  html += `</div>`;

  setView(html);
}


/* =========================
   12. LOAD CHAPTER LESSONS
========================= */

async function loadChapterContent() {
  const path = CONFIG.lessonPath(
    state.subject,
    state.grade,
    chapterNumber()
  );

  try {
    const data = await fetchJSON(path);

    if (!data || typeof data !== "object") {
      throw new Error("ساختار فایل درس‌نامه معتبر نیست.");
    }

    state.chapterContent = data;

    return data;

  } catch (error) {
    state.chapterContent = null;

    return null;
  }
}


/* =========================
   13. LOAD CHAPTER QUIZ
========================= */

async function loadChapterQuiz() {
  const path = CONFIG.quizPath(
    state.subject,
    state.grade,
    chapterNumber()
  );

  try {
    state.quizData = await fetchJSON(path);

    return state.quizData;

  } catch (error) {
    state.quizData = null;

    return null;
  }
}


/* =========================
   14. FIND SECTION CONTENT
========================= */

function findSectionContent() {
  const data = state.chapterContent;

  if (!data) return null;

  const section = sectionData();

  if (!section) return null;

  const sectionId = section.id;
  const sectionName = section.title;

  /*
    Supported chapter JSON structures:

    1. sections: []
    2. lessons: []
    3. lessons: { sectionId: {...} }
    4. direct section object
  */

  const collections = [
    data.sections,
    data.lessons,
    data.items
  ];

  for (const collection of collections) {
    if (Array.isArray(collection)) {
      const found = collection.find(item =>
        item.id === sectionId ||
        item.title === sectionName
      );

      if (found) return found;
    }

    if (
      collection &&
      typeof collection === "object" &&
      !Array.isArray(collection)
    ) {
      if (collection[sectionId]) {
        return collection[sectionId];
      }

      const values = Object.values(collection);

      const found = values.find(item =>
        item?.title === sectionName
      );

      if (found) return found;
    }
  }

  return null;
}


/* =========================
   15. OPEN ROADMAP
========================= */

async function openRoadmap(sectionIndex) {
  const sections = chapterData()?.lessons || [];

  if (!sections[sectionIndex]) return;

  state.section = sectionIndex;
  state.topic = 0;
  state.page = 0;

  state.view = "roadmap";

  const section = sectionData();

  markVisited(sectionKey());

  setHero(
    section.title,
    `${chapterTitle()} | ${gradeTitle()}`
  );

  setView(`
    <div class="loading-box">
      در حال دریافت محتوای آموزشی...
    </div>
  `);

  if (!state.chapterContent) {
    await loadChapterContent();
  }

  renderRoadmap();
}


/* =========================
   16. RENDER ROADMAP
========================= */

function renderRoadmap() {
  const section = sectionData();

  const content = findSectionContent();

  const catalogTopics = section?.topics || [];

  const fileTopics = content?.topics || [];

  const topics = fileTopics.length
    ? fileTopics
    : catalogTopics.map(title => ({
        title: title
      }));

  let html = `
    <button
      class="back-button"
      onclick="chapters(${state.chapter})"
    >
      ← بازگشت به فهرست فصل
    </button>

    <div class="roadmap-header">
      <h2>${escapeHTML(section.title)}</h2>

      <p>
        ${topics.length} ریزمبحث
      </p>
    </div>
  `;

  if (!content) {
    html += `
      <div class="notice-box">
        <h3>محتوای این فصل هنوز آماده نشده است.</h3>

        <p>
          فهرست مباحث در سایت موجود است؛
          اما درس‌نامه تفصیلی این مبحث هنوز بارگذاری نشده.
        </p>
      </div>
    `;
  }

  html += `<div class="topic-list">`;

  topics.forEach((topic, index) => {
    const title = typeof topic === "string"
      ? topic
      : topic.title || `مبحث ${index + 1}`;

    html += `
      <button
        class="topic-card"
        onclick="openTopic(${index})"
      >
        <span>مبحث ${index + 1}</span>
        <strong>${escapeHTML(title)}</strong>
        <span>مشاهده درس‌نامه ←</span>
      </button>
    `;
  });

  html += `</div>`;

  if (content) {
    html += `
      <button
        class="quiz-start-button"
        onclick="startQuiz()"
      >
        شروع آزمون این مبحث
      </button>
    `;
  }

  setView(html);
}


/* =========================
   17. OPEN TOPIC
========================= */

function openTopic(topicIndex) {
  const content = findSectionContent();

  if (!content) {
    return;
  }

  const topics = content.topics || [];

  if (!topics[topicIndex]) {
    return;
  }

  state.topic = topicIndex;
  state.page = 0;

  state.view = "topic";

  renderTopic();
}


/* =========================
   18. RENDER TOPIC
========================= */

function renderTopic() {
  const content = findSectionContent();

  const topic = content?.topics?.[state.topic];

  if (!topic) {
    return renderRoadmap();
  }

  const pages = topic.pages || [];

  if (!pages.length) {
    setView(`
      <button class="back-button" onclick="openRoadmap(${state.section})">
        ← بازگشت
      </button>

      <div class="notice-box">
        <h2>${escapeHTML(topic.title)}</h2>
        <p>درس‌نامه این مبحث هنوز تکمیل نشده است.</p>
      </div>
    `);

    return;
  }

  if (state.page >= pages.length) {
    state.page = pages.length - 1;
  }

  const page = pages[state.page];

  setHero(
    topic.title,
    `${sectionTitle()} | ${chapterTitle()}`
  );

  let html = `
    <button
      class="back-button"
      onclick="openRoadmap(${state.section})"
    >
      ← بازگشت به فهرست مباحث
    </button>

    <article class="lesson-page">

      <div class="lesson-progress">
        صفحه ${state.page + 1} از ${pages.length}
      </div>

      <h2>${escapeHTML(page.heading || topic.title)}</h2>

      <div class="lesson-body">
        ${escapeHTML(page.body || "").replace(/\n/g, "<br>")}
      </div>
  `;

  if (page.visual) {
    html += `
      <div class="lesson-visual">
        ${escapeHTML(page.visual)}
      </div>
    `;
  }

  if (page.note) {
    html += `
      <div class="lesson-note">
        <strong>نکته مهم</strong>
        <p>${escapeHTML(page.note)}</p>
      </div>
    `;
  }

  html += `
    </article>

    <div class="lesson-navigation">
  `;

  if (state.page > 0) {
    html += `
      <button onclick="changePage(-1)">
        صفحه قبل
      </button>
    `;
  }

  if (state.page < pages.length - 1) {
    html += `
      <button onclick="changePage(1)">
        صفحه بعد
      </button>
    `;
  } else {
    html += `
      <button onclick="finishTopic()">
        پایان مطالعه این مبحث
      </button>
    `;
  }

  html += `</div>`;

  setView(html);
}


/* =========================
   19. PAGE NAVIGATION
========================= */

function changePage(direction) {
  const content = findSectionContent();

  const topic = content?.topics?.[state.topic];

  if (!topic) return;

  const pages = topic.pages || [];

  const next = state.page + direction;

  if (next < 0 || next >= pages.length) {
    return;
  }

  state.page = next;

  renderTopic();
}


/* =========================
   20. FINISH TOPIC
========================= */

function finishTopic() {
  markCompleted(sectionKey());

  setView(`
    <div class="success-box">
      <h2>آفرین! مطالعه به پایان رسید.</h2>

      <p>
        این مبحث در سوابق یادگیری شما ثبت شد.
      </p>

      <p>۵ امتیاز دریافت کردید.</p>

      <button onclick="openRoadmap(${state.section})">
        بازگشت به فهرست مباحث
      </button>
    </div>
  `);
}


/* =========================
   21. START QUIZ
========================= */

async function startQuiz() {
  setView(`
    <div class="loading-box">
      در حال دریافت پرسش‌ها...
    </div>
  `);

  const quiz = await loadChapterQuiz();

  if (!quiz || !Array.isArray(quiz.questions)) {
    setView(`
      <div class="notice-box">
        <h2>آزمون هنوز آماده نشده است.</h2>

        <p>
          بانک سؤال این فصل هنوز در سایت قرار نگرفته است.
        </p>

        <button onclick="openRoadmap(${state.section})">
          بازگشت
        </button>
      </div>
    `);

    return;
  }

  const section = sectionData();

  const sectionId = section.id;

  const questions = quiz.questions.filter(question => {
    return !question.sectionId ||
      question.sectionId === sectionId;
  });

  if (!questions.length) {
    setView(`
      <div class="notice-box">
        <h2>برای این مبحث سؤالی ثبت نشده است.</h2>
        <button onclick="openRoadmap(${state.section})">
          بازگشت
        </button>
      </div>
    `);

    return;
  }

  state.quizData = {
    questions: questions
  };

  state.quizIndex = 0;
  state.quizAnswers = [];
  state.quizFinished = false;

  state.view = "quiz";

  renderQuestion();
}


/* =========================
   22. RENDER QUESTION
========================= */

function renderQuestion() {
  const questions = state.quizData?.questions || [];

  const question = questions[state.quizIndex];

  if (!question) {
    return finishQuiz();
  }

  setHero(
    "آزمون",
    `${sectionTitle()} | پرسش ${state.quizIndex + 1} از ${questions.length}`
  );

  let html = `
    <div class="quiz-box">

      <div class="quiz-progress">
        سؤال ${state.quizIndex + 1}
        از ${questions.length}
      </div>

      <h2>${escapeHTML(question.q || question.question)}</h2>
  `;

  if (question.type === "mc") {
    const options = question.opts || question.options || [];

    options.forEach((option, index) => {
      html += `
        <button
          class="quiz-option"
          onclick="answerQuestion(${index})"
        >
          ${escapeHTML(option)}
        </button>
      `;
    });
  }

  else if (question.type === "tf") {
    html += `
      <button
        class="quiz-option"
        onclick="answerQuestion(true)"
      >
        درست
      </button>

      <button
        class="quiz-option"
        onclick="answerQuestion(false)"
      >
        نادرست
      </button>
    `;
  }

  else if (question.type === "short") {
    html += `
      <textarea
        id="shortAnswer"
        placeholder="پاسخ خود را بنویسید..."
      ></textarea>

      <button onclick="answerShortQuestion()">
        ثبت پاسخ
      </button>
    `;
  }

  html += `</div>`;

  setView(html);
}


/* =========================
   23. ANSWER QUESTION
========================= */

function answerQuestion(answer) {
  const questions = state.quizData.questions;

  const question = questions[state.quizIndex];

  const correct = question.a;

  const isCorrect = answer === correct;

  state.quizAnswers.push({
    answer: answer,
    correct: isCorrect
  });

  showQuestionResult(isCorrect, question.why);
}

function answerShortQuestion() {
  const input = $("#shortAnswer");

  if (!input || !input.value.trim()) {
    alert("لطفاً پاسخ خود را وارد کنید.");
    return;
  }

  const question = state.quizData.questions[state.quizIndex];

  state.quizAnswers.push({
    answer: input.value.trim(),
    correct: null
  });

  showQuestionResult(
    null,
    question.answer || "پاسخ شما ثبت شد. پاسخ تشریحی را بررسی کنید."
  );
}


/* =========================
   24. QUESTION RESULT
========================= */

function showQuestionResult(correct, explanation) {
  let title = "";

  if (correct === true) {
    title = "پاسخ درست است.";
  } else if (correct === false) {
    title = "پاسخ نادرست است.";
  } else {
    title = "پاسخ ثبت شد.";
  }

  setView(`
    <div class="question-result">
      <h2>${title}</h2>

      <p>${escapeHTML(explanation || "توضیحی ثبت نشده است.")}</p>

      <button onclick="nextQuestion()">
        سؤال بعدی
      </button>
    </div>
  `);
}


/* =========================
   25. NEXT QUESTION
========================= */

function nextQuestion() {
  state.quizIndex++;

  if (state.quizIndex >= state.quizData.questions.length) {
    finishQuiz();
  } else {
    renderQuestion();
  }
}


/* =========================
   26. FINISH QUIZ
========================= */

function finishQuiz() {
  const answers = state.quizAnswers;

  const correctCount = answers.filter(
    item => item.correct === true
  ).length;

  const total = answers.length;

  const percentage = total
    ? Math.round((correctCount / total) * 100)
    : 0;

  progress.quizResults.push({
    subject: state.subject,
    grade: state.grade,
    chapter: state.chapter,
    section: state.section,
    correct: correctCount,
    total: total,
    percentage: percentage,
    date: new Date().toISOString()
  });

  const points = correctCount * 2;

  progress.points += points;

  saveProgress();

  state.quizFinished = true;

  setHero("نتیجه آزمون", sectionTitle());

  setView(`
    <div class="quiz-result">

      <h2>آزمون به پایان رسید.</h2>

      <div class="quiz-score">
        ${percentage}٪
      </div>

      <p>
        پاسخ صحیح:
        ${correctCount}
        از
        ${total}
      </p>

      <p>
        امتیاز کسب‌شده:
        ${points}
      </p>

      <button onclick="openRoadmap(${state.section})">
        بازگشت به مبحث
      </button>

    </div>
  `);
}


/* =========================
   27. PROFILE PAGE
========================= */

function showProfile() {
  state.view = "profile";

  setHero(
    "کارنامه یادگیری",
    "گزارش فعالیت شما در درس‌لاین"
  );

  let html = `
    <button class="back-button" onclick="home()">
      ← بازگشت به خانه
    </button>

    <div class="profile-card">

      <h2>آمار یادگیری</h2>

      <p>
        مجموع امتیاز:
        <strong>${progress.points}</strong>
      </p>

      <p>
        مباحث تکمیل‌شده:
        <strong>${progress.completed.length}</strong>
      </p>

      <p>
        مباحث مشاهده‌شده:
        <strong>${progress.visited.length}</strong>
      </p>

      <p>
        تعداد آزمون‌ها:
        <strong>${progress.quizResults.length}</strong>
      </p>

    </div>

    <h2>نتایج آزمون‌ها</h2>
  `;

  if (!progress.quizResults.length) {
    html += `
      <p>هنوز آزمونی ثبت نشده است.</p>
    `;
  } else {
    progress.quizResults.slice().reverse().forEach(result => {
      html += `
        <div class="result-card">
          <strong>
            ${escapeHTML(result.subject)}
          </strong>

          <p>
            پاسخ صحیح: ${result.correct} از ${result.total}
          </p>

          <p>
            درصد: ${result.percentage}٪
          </p>
        </div>
      `;
    });
  }

  html += `
    <div class="profile-actions">

      <button onclick="exportProgress()">
        دریافت نسخه پشتیبان
      </button>

      <button onclick="document.getElementById('importProgress').click()">
        بازیابی نسخه پشتیبان
      </button>

      <input
        id="importProgress"
        type="file"
        accept=".json,application/json"
        hidden
        onchange="importProgress(event)"
      >

    </div>
  `;

  setView(html);
}


/* =========================
   28. EXPORT PROGRESS
========================= */

function exportProgress() {
  const blob = new Blob(
    [JSON.stringify(progress, null, 2)],
    { type: "application/json" }
  );

  const url = URL.createObjectURL(blob);

  const link = document.createElement("a");

  link.href = url;
  link.download = "darsline-progress.json";

  link.click();

  URL.revokeObjectURL(url);
}


/* =========================
   29. IMPORT PROGRESS
========================= */

function importProgress(event) {
  const file = event.target.files?.[0];

  if (!file) return;

  const reader = new FileReader();

  reader.onload = () => {
    try {
      const imported = JSON.parse(reader.result);

      if (
        typeof imported !== "object" ||
        !Array.isArray(imported.completed) ||
        !Array.isArray(imported.visited) ||
        !Array.isArray(imported.quizResults)
      ) {
        throw new Error("ساختار فایل معتبر نیست.");
      }

      progress = {
        points: Number(imported.points) || 0,
        completed: imported.completed,
        visited: imported.visited,
        quizResults: imported.quizResults
      };

      saveProgress();

      alert("اطلاعات با موفقیت بازیابی شد.");

      showProfile();

    } catch (error) {
      alert("فایل انتخاب‌شده معتبر نیست.");
    }
  };

  reader.readAsText(file);
}


/* =========================
   30. RESET PROGRESS
========================= */

function resetProgress() {
  const confirmed = confirm(
    "آیا از پاک کردن تمام سوابق یادگیری مطمئن هستید؟"
  );

  if (!confirmed) return;

  progress = {
    points: 0,
    completed: [],
    visited: [],
    quizResults: []
  };

  saveProgress();

  home();
}


/* =========================
   31. HEADER BUTTONS
========================= */

function bindHeaderButtons() {
  const homeButton = $("#homeBtn");

  if (homeButton) {
    homeButton.addEventListener("click", home);
  }

  const resetButton = $("#resetBtn");

  if (resetButton) {
    resetButton.addEventListener("click", resetProgress);
  }
}


/* =========================
   32. INITIALIZATION
========================= */

async function init() {
  bindHeaderButtons();

  updatePoints();

  await loadCatalog();
}


/* =========================
   33. START APPLICATION
========================= */

document.addEventListener("DOMContentLoaded", init);


/* =========================
   34. GLOBAL FUNCTIONS
========================= */

window.home = home;
window.subjects = subjects;
window.grades = grades;
window.chapters = chapters;

window.openRoadmap = openRoadmap;
window.openTopic = openTopic;

window.changePage = changePage;
window.finishTopic = finishTopic;

window.startQuiz = startQuiz;
window.answerQuestion = answerQuestion;
window.answerShortQuestion = answerShortQuestion;
window.nextQuestion = nextQuestion;

window.showProfile = showProfile;
window.exportProgress = exportProgress;
window.importProgress = importProgress;
window.resetProgress = resetProgress;
