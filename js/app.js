/* =====================================================
   DarsLine - Main Application Engine
   Compatible with:
   data/catalog.json
   data/lessons.json
   ===================================================== */

"use strict";

/* ---------- ابزارهای عمومی ---------- */

const $ = (selector) => document.querySelector(selector);

const state = {
  catalog: null,
  lessons: null,

  subject: null,
  grade: null,
  chapter: null,
  section: null,

  activeLesson: null,

  topic: 0,
  page: 0,
  quiz: 0,

  answers: [],
  selected: null,

  profile: loadProfile()
};

const SUBJECTS = {
  biology: {
    title: "زیست‌شناسی",
    icon: "🧬",
    description: "ساختار بدن، حیات و فرایندهای زیستی"
  },

  physics: {
    title: "فیزیک",
    icon: "⚡",
    description: "قوانین طبیعت، حرکت، انرژی و الکتریسیته"
  },

  chemistry: {
    title: "شیمی",
    icon: "⚗️",
    description: "ساختار مواد، واکنش‌ها و محاسبات شیمیایی"
  },

  math: {
    title: "ریاضی",
    icon: "📐",
    description: "تابع، جبر، هندسه، آمار و احتمال"
  }
};


/* ---------- توابع کمکی ---------- */

function fa(value) {
  return String(value).replace(
    /\d/g,
    digit => "۰۱۲۳۴۵۶۷۸۹"[digit]
  );
}

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[char]);
}

function safeArray(value) {
  return Array.isArray(value) ? value : [];
}

function subjectTitle(subject) {
  return state.catalog?.[subject]?.title ||
         SUBJECTS[subject]?.title ||
         subject;
}

function gradeData(subject, grade) {
  return state.catalog?.[subject]?.grades?.[grade] || null;
}

function chapterData() {
  const data = gradeData(state.subject, state.grade);

  return data?.chapters?.[state.chapter] || null;
}

function sectionData() {
  const chapter = chapterData();

  return chapter?.lessons?.[state.section] || null;
}

function sectionName(section) {
  if (typeof section === "string") {
    return section;
  }

  return section?.title || "مبحث بدون عنوان";
}

function topicNames(section) {
  return safeArray(section?.topics).map(item => {
    if (typeof item === "string") return item;

    return item?.title || item?.name || "مبحث آموزشی";
  });
}

function itemCount(value) {
  return fa(safeArray(value).length);
}


/* ---------- ذخیره پیشرفت ---------- */

function loadProfile() {
  const defaults = {
    points: 0,
    done: {},
    pages: {},
    attempts: 0
  };

  try {
    const saved = JSON.parse(
      localStorage.getItem("darsline-progress")
    );

    if (!saved || typeof saved !== "object") {
      return defaults;
    }

    return {
      ...defaults,
      ...saved,

      done: saved.done || {},
      pages: saved.pages || {}
    };

  } catch (error) {
    return defaults;
  }
}

function save() {
  try {
    localStorage.setItem(
      "darsline-progress",
      JSON.stringify(state.profile)
    );
  } catch (error) {
    console.warn("ذخیره پیشرفت ناموفق بود:", error);
  }

  updatePoints();
}

function updatePoints() {
  const element = $("#totalPoints");

  if (element) {
    element.textContent =
      "⭐ " + fa(state.profile.points) + " امتیاز";
  }
}

function addPoints(amount) {
  state.profile.points += amount;
  save();
}


/* ---------- کلید یکتای مسیر ---------- */

function sectionKey() {
  const section = sectionData();

  if (!section) return "";

  return section.id ||
    `${state.subject}-${state.grade}-${state.chapter}-${state.section}`;
}

function progressKey() {
  return [
    state.subject,
    state.grade,
    state.chapter
  ].join("-");
}

function isCompleted(key) {
  return Boolean(state.profile.done[key]);
}


/* ---------- دریافت اطلاعات ---------- */

async function fetchJSON(path) {
  const response = await fetch(path, {
    cache: "no-cache"
  });

  if (!response.ok) {
    throw new Error(
      "خطا در دریافت فایل: " + path
    );
  }

  return response.json();
}

async function init() {

  const view = $("#view");

  if (!view) {
    console.error("عنصر view در index.html پیدا نشد.");
    return;
  }

  view.innerHTML = `
    <div class="panel">
      <h3>در حال بارگذاری درس‌لاین...</h3>
      <p class="muted">
        اطلاعات کتاب‌ها و درسنامه‌ها دریافت می‌شوند.
      </p>
    </div>
  `;

  try {

    const [catalog, lessons] = await Promise.all([
      fetchJSON("data/catalog.json"),
      fetchJSON("data/lessons.json")
    ]);

    state.catalog = catalog;
    state.lessons = lessons;

    validateCatalog();

    save();

    home();

  } catch (error) {

    console.error(error);

    view.innerHTML = `
      <div class="panel">
        <h2>بارگذاری اطلاعات ناموفق بود!</h2>

        <p>
          فایل‌های JSON پیدا نشدند یا ساختار آن‌ها معتبر نیست.
        </p>

        <p class="muted">
          مسیر فایل‌ها باید به این شکل باشد:
        </p>

        <pre>
data/catalog.json
data/lessons.json
js/app.js
css/style.css
        </pre>

        <p>
          خطا: ${escapeHTML(error.message)}
        </p>

        <button class="btn" onclick="location.reload()">
          تلاش دوباره
        </button>
      </div>
    `;
  }
}

function validateCatalog() {

  if (!state.catalog || typeof state.catalog !== "object") {
    throw new Error("ساختار catalog.json معتبر نیست.");
  }

  const required = [
    "biology",
    "physics",
    "chemistry",
    "math"
  ];

  required.forEach(subject => {

    if (!state.catalog[subject]) {
      console.warn(
        "درس در catalog.json وجود ندارد:",
        subject
      );
    }

  });
}


/* ---------- مسیر راهنما ---------- */

function breadcrumb(items) {

  return `
    <div class="crumb">

      ${items.map((item, index) => `
        ${index > 0 ? "<span>‹</span>" : ""}

        <button
          type="button"
          data-crumb="${index}"
        >
          ${escapeHTML(item)}
        </button>

      `).join("")}

    </div>
  `;
}

function bindCrumbs() {

  document.querySelectorAll("[data-crumb]")
    .forEach(button => {

      button.addEventListener("click", () => {

        const index = Number(button.dataset.crumb);

        if (index === 0) {
          home();
        }

        if (index === 1) {
          subjects(state.subject);
        }

        if (index === 2) {
          grades(state.subject);
        }

        if (index === 3) {
          chapters(
            state.subject,
            state.grade
          );
        }

        if (index === 4) {
          openRoadmap(state.section);
        }

      });

    });
}


/* =====================================================
   صفحه اصلی
   ===================================================== */

function home() {

  state.subject = null;
  state.grade = null;
  state.chapter = null;
  state.section = null;

  state.view = "home";

  const hero = $("#hero");

  if (hero) {
    hero.style.display = "flex";
  }

  const cards = Object.entries(SUBJECTS).map(
    ([key, subject]) => {

      const available = Boolean(state.catalog?.[key]);

      return `
        <div
          class="card ${available ? "" : "locked"}"
          ${available ? `onclick="subjects('${key}')"` : ""}
        >

          <div class="icon">
            ${subject.icon}
          </div>

          <h3>${subject.title}</h3>

          <p>${subject.description}</p>

          <div class="meta">
            ${available ? "ورود به درس ←" : "در انتظار تکمیل"}
          </div>

        </div>
      `;
    }
  ).join("");

  $("#view").innerHTML = `

    <div class="section-head">
      <div>
        <h2>از کجا شروع می‌کنی؟</h2>

        <span class="muted">
          یکی از درس‌های تخصصی را انتخاب کن.
        </span>
      </div>
    </div>

    <div class="grid">
      ${cards}
    </div>

    <div class="section-head">
      <h2>کارنامه یادگیری</h2>
    </div>

    <div class="grid">

      <div class="card" onclick="showProfile()">

        <div class="icon">🏆</div>

        <h3>پیشرفت من</h3>

        <p>
          مشاهده امتیازها و مباحث تکمیل‌شده
        </p>

        <div class="meta">
          مشاهده کارنامه ←
        </div>

      </div>

    </div>

    <div class="panel" style="margin-top:20px">

      <h3>به درس‌لاین خوش آمدی!</h3>

      <p class="muted">
        ابتدا درس و پایه را انتخاب کن؛ سپس فصل‌ها،
        گفتارها و ریزمباحث را به ترتیب مطالعه کن.
      </p>

      <p class="muted">
        پیشرفت آموزشی در همین مرورگر ذخیره می‌شود.
      </p>

    </div>

  `;
}


/* =====================================================
   انتخاب درس
   ===================================================== */

function subjects(subject) {

  if (!subject || !state.catalog?.[subject]) {
    home();
    return;
  }

  state.subject = subject;
  state.grade = null;
  state.chapter = null;
  state.section = null;

  state.view = "subjects";

  $("#hero").style.display = "none";

  const data = state.catalog[subject];

  const grades = Object.entries(data.grades || {});

  $("#view").innerHTML = `

    ${breadcrumb([
      "خانه",
      data.title || subject
    ])}

    <div class="section-head">

      <div>
        <h2>${escapeHTML(data.title || subject)}</h2>

        <span class="muted">
          پایه تحصیلی موردنظر را انتخاب کن.
        </span>
      </div>

    </div>

    <div class="grid">

      ${grades.map(([grade, item]) => `

        <div
          class="card"
          onclick="grades('${subject}','${grade}')"
        >

          <div class="icon">
            ${SUBJECTS[subject]?.icon || "📚"}
          </div>

          <h3>
            ${escapeHTML(item.title || `پایه ${grade}`)}
          </h3>

          <p>
            ${fa(item.chapters?.length || 0)} فصل آموزشی
          </p>

          <div class="meta">
            مشاهده فصل‌ها ←
          </div>

        </div>

      `).join("")}

    </div>

  `;

  bindCrumbs();
}


/* =====================================================
   انتخاب پایه و نمایش فصل‌ها
   ===================================================== */

function grades(subject, grade) {

  if (!grade) {
    subjects(subject);
    return;
  }

  const data = gradeData(subject, grade);

  if (!data) {
    home();
    return;
  }

  state.subject = subject;
  state.grade = String(grade);

  state.chapter = null;
  state.section = null;

  state.view = "chapters";

  const chaptersList = safeArray(data.chapters);

  $("#view").innerHTML = `

    ${breadcrumb([
      "خانه",
      subjectTitle(subject),
      data.title
    ])}

    <div class="section-head">

      <div>
        <h2>${escapeHTML(data.title)}</h2>

        <span class="muted">
          ${fa(chaptersList.length)} فصل آموزشی
        </span>
      </div>

    </div>

    <div class="list">

      ${chaptersList.map((chapter, index) => {

        const lessons = safeArray(chapter.lessons);

        const completed = lessons.filter(
          lesson => isCompleted(lesson.id)
        ).length;

        const percent = lessons.length
          ? Math.round(completed / lessons.length * 100)
          : 0;

        return `

          <div
            class="row"
            onclick="chapters('${subject}','${grade}',${index})"
          >

            <div style="flex:1">

              <h3>
                فصل ${fa(chapter.number || index + 1)}:
                ${escapeHTML(chapter.title)}
              </h3>

              <p>
                ${fa(lessons.length)}
                ${subject === "biology" ? "گفتار" : "بخش آموزشی"}
                ·
                ${fa(percent)}٪ پیشرفت
              </p>

              <div class="progress">
                <span style="width:${percent}%"></span>
              </div>

            </div>

            <span class="badge">
              ورود ←
            </span>

          </div>

        `;

      }).join("")}

    </div>

  `;

  bindCrumbs();
}


/* =====================================================
   نمایش درس‌ها یا گفتارهای داخل فصل
   ===================================================== */

function chapters(subject, grade, chapterIndex) {

  if (chapterIndex === undefined) {
    grades(subject, grade);
    return;
  }

  const data = gradeData(subject, grade);

  const chapter = data?.chapters?.[chapterIndex];

  if (!chapter) {
    return;
  }

  state.subject = subject;
  state.grade = String(grade);
  state.chapter = Number(chapterIndex);
  state.section = null;

  state.view = "sections";

  const sections = safeArray(chapter.lessons);

  const isBiology = subject === "biology";

  $("#view").innerHTML = `

    ${breadcrumb([
      "خانه",
      subjectTitle(subject),
      data.title,
      chapter.title
    ])}

    <div class="section-head">

      <div>

        <h2>
          فصل ${fa(chapter.number || chapterIndex + 1)}:
          ${escapeHTML(chapter.title)}
        </h2>

        <span class="muted">
          ${isBiology ? "گفتارهای این فصل" : "بخش‌های آموزشی این فصل"}
        </span>

      </div>

      <span class="badge">
        ${fa(sections.length)} بخش
      </span>

    </div>

    <div class="list">

      ${sections.map((section, index) => {

        const name = sectionName(section);

        const key = section.id ||
          `${subject}-${grade}-${chapterIndex}-${index}`;

        const done = isCompleted(key);

        const topics = topicNames(section);

        return `

          <div
            class="row"
            onclick="openRoadmap(${index})"
          >

            <div style="flex:1">

              <h3>
                ${isBiology ? "گفتار" : "بخش"}
                ${fa(index + 1)}:
                ${escapeHTML(name)}
              </h3>

              <p>
                ${fa(topics.length)} ریزمبحث
                ·
                ${done ? "تکمیل‌شده" : "شروع‌نشده"}
              </p>

            </div>

            <span class="badge">
              ${done ? "✓ تکمیل‌شده" : "شروع ←"}
            </span>

          </div>

        `;

      }).join("")}

    </div>

  `;

  bindCrumbs();
}


/* =====================================================
   پیدا کردن درسنامه واقعی
   ===================================================== */

function findLessonContent() {

  const section = sectionData();

  if (!section) return null;

  const id = section.id;

  /*
    کلیدهای فعلی lessons.json:
    biology-11-2-0
    physics-11-0-8

    کلیدهای جدید پیشنهادی:
    bio11-2-1
    phy11-1-10
  */

  const possibleKeys = [];

  if (id) {
    possibleKeys.push(id);
  }

  possibleKeys.push(sectionKey());

  if (
    state.subject === "biology" &&
    state.grade === "11" &&
    state.chapter === 1 &&
    state.section === 0
  ) {
    possibleKeys.push("biology-11-2-0");
  }

  if (
    state.subject === "physics" &&
    state.grade === "11" &&
    state.chapter === 0 &&
    section?.title === "خازن"
  ) {
    possibleKeys.push("physics-11-0-8");
  }

  for (const key of possibleKeys) {

    if (state.lessons?.[key]) {
      return {
        key,
        data: state.lessons[key]
      };
    }

  }

  return null;
}


/* =====================================================
   نقشه راه یک گفتار یا مبحث
   ===================================================== */

function openRoadmap(index) {

  const chapter = chapterData();

  if (!chapter) return;

  const section = chapter.lessons?.[index];

  if (!section) return;

  state.section = Number(index);

  state.view = "roadmap";

  const name = sectionName(section);

  const names = topicNames(section);

  const content = findLessonContent();

  const actualTopics = content
    ? safeArray(content.data.topics)
    : [];

  const hasContent = actualTopics.length > 0;

  state.activeLesson = {
    key: content?.key || sectionKey(),
    title: content?.data?.title || name,
    topics: actualTopics,
    questions: safeArray(content?.data?.questions),
    catalogTopics: names
  };

  const topicCards = names.map((topic, index) => {

    const actual = actualTopics.some(
      item => item.title === topic
    );

    return `

      <div
        class="step ${actual ? "current" : ""}"
        onclick="openCatalogTopic(${index})"
      >

        <div class="num">
          ${fa(index + 1)}
        </div>

        <h3>
          ${escapeHTML(topic)}
        </h3>

        <p>
          ${actual ? "درسنامه موجود است" : "عنوان مبحث آموزشی"}
        </p>

      </div>

    `;

  }).join("");

  $("#view").innerHTML = `

    ${breadcrumb([
      "خانه",
      subjectTitle(state.subject),
      gradeData(state.subject, state.grade).title,
      chapter.title,
      name
    ])}

    <div class="section-head">

      <div>

        <h2>نقشه راه یادگیری</h2>

        <span class="muted">
          ${escapeHTML(name)}
        </span>

      </div>

      <span class="badge">
        ${fa(names.length)} ریزمبحث
      </span>

    </div>

    <div class="panel">

      <h3>مسیر یادگیری این بخش</h3>

      <p class="muted">
        ابتدا ریزمباحث را به ترتیب مطالعه کن.
        سپس درسنامه و آزمون‌های موجود را انجام بده.
      </p>

    </div>

    <div class="path">

      ${topicCards}

    </div>

    <div class="panel" style="margin-top:20px">

      <h3>آزمون این بخش</h3>

      <p class="muted">
        ${state.activeLesson.questions.length
          ? fa(state.activeLesson.questions.length) + " سؤال در دسترس است."
          : "هنوز سؤال ثبت‌شده‌ای برای این بخش وجود ندارد."}
      </p>

      <button
        class="btn"
        onclick="startQuiz()"
        ${state.activeLesson.questions.length ? "" : "disabled"}
      >
        شروع آزمون
      </button>

    </div>

    ${!hasContent ? `

      <div class="note" style="margin-top:15px">

        ⚠️ درسنامه تفصیلی این بخش هنوز در فایل
        lessons.json ثبت نشده است.

        فهرست ریزمباحث از catalog.json خوانده شده است.

      </div>

    ` : ""}

  `;

  bindCrumbs();
}


/* =====================================================
   باز کردن ریزمبحث از فهرست کاتالوگ
   ===================================================== */

function openCatalogTopic(index) {

  const name = state.activeLesson?.catalogTopics?.[index];

  if (!name) return;

  const actualIndex = state.activeLesson.topics.findIndex(
    topic => topic.title === name
  );

  if (actualIndex >= 0) {
    startLesson(actualIndex);
    return;
  }

  $("#view").innerHTML = `

    ${breadcrumb([
      "خانه",
      subjectTitle(state.subject),
      chapterData().title,
      sectionName(sectionData())
    ])}

    <div class="panel">

      <h2>${escapeHTML(name)}</h2>

      <p>
        این عنوان در نقشه راه آموزشی ثبت شده است.
      </p>

      <div class="note">
        درسنامه تفصیلی این ریزمبحث هنوز نوشته نشده است.
        برای تکمیل آن باید محتوای علمی در lessons.json اضافه شود.
      </div>

      <button
        class="btn"
        onclick="openRoadmap(${state.section})"
      >
        بازگشت به نقشه راه
      </button>

    </div>

  `;

  bindCrumbs();
}


/* =====================================================
   شروع درسنامه
   ===================================================== */

function startLesson(index) {

  if (!state.activeLesson?.topics?.[index]) {
    return;
  }

  state.topic = Number(index);
  state.page = 0;

  renderLesson();
}


/* =====================================================
   نمایش صفحه درسنامه
   ===================================================== */

function renderLesson() {

  const topic = state.activeLesson.topics[state.topic];

  if (!topic) return;

  const pages = safeArray(topic.pages);

  if (!pages.length) {

    $("#view").innerHTML = `
      <div class="panel">
        <h2>${escapeHTML(topic.title)}</h2>
        <p>برای این بخش هنوز صفحه آموزشی ثبت نشده است.</p>
        <button class="btn" onclick="openRoadmap(${state.section})">
          بازگشت
        </button>
      </div>
    `;

    return;
  }

  state.page = Math.max(
    0,
    Math.min(state.page, pages.length - 1)
  );

  const page = pages[state.page];

  const pageKey =
    state.activeLesson.key + "-" +
    state.topic;

  const savedPage = state.profile.pages[pageKey] || 0;

  const percent = Math.round(
    ((state.page + 1) / pages.length) * 100
  );

  state.view = "lesson";

  $("#view").innerHTML = `

    <div class="section-head">

      <div>

        <h2>
          ${escapeHTML(state.activeLesson.title)}
        </h2>

        <span class="muted">
          ${escapeHTML(topic.title)}
        </span>

      </div>

      <span class="badge">
        صفحه ${fa(state.page + 1)}
        از ${fa(pages.length)}
      </span>

    </div>

    <div class="progress">
      <span style="width:${percent}%"></span>
    </div>

    <div class="lesson-layout">

      <aside class="panel side-list">

        <h3>سرفصل‌های درسنامه</h3>

        ${state.activeLesson.topics.map((item, index) => `

          <button
            class="${index === state.topic ? "active" : ""}"
            onclick="startLesson(${index})"
          >
            ${fa(index + 1)}.
            ${escapeHTML(item.title)}
          </button>

        `).join("")}

      </aside>

      <article class="panel pagebox">

        <div class="muted">
          درسنامه ${fa(state.topic + 1)}
          ·
          صفحه ${fa(state.page + 1)}
        </div>

        <h2>
          ${escapeHTML(page.heading || topic.title)}
        </h2>

        ${page.visual ? `

          <div class="visual">
            ${escapeHTML(page.visual)}
          </div>

        ` : ""}

        <div class="lesson-text">
          ${escapeHTML(page.body || "")}
        </div>

        ${page.note ? `

          <div class="note">
            💡 نکته:
            ${escapeHTML(page.note)}
          </div>

        ` : ""}

        <div class="actions">

          <button
            class="btn secondary"
            onclick="openRoadmap(${state.section})"
          >
            بازگشت به نقشه
          </button>

          <div>

            <button
              class="btn secondary"
              ${state.page === 0 ? "disabled" : ""}
              onclick="changePage(-1)"
            >
              قبلی
            </button>

            <button
              class="btn"
              onclick="changePage(1)"
            >
              ${state.page === pages.length - 1
                ? "پایان درسنامه"
                : "صفحه بعد"}
            </button>

          </div>

        </div>

      </article>

    </div>

  `;
}


/* =====================================================
   جابه‌جایی صفحات درسنامه
   ===================================================== */

function changePage(direction) {

  const topic = state.activeLesson.topics[state.topic];

  const pages = safeArray(topic?.pages);

  if (!pages.length) return;

  if (direction > 0) {

    const pageKey =
      state.activeLesson.key + "-" +
      state.topic;

    const previous = state.profile.pages[pageKey] || 0;

    if (state.page + 1 > previous) {
      addPoints(2);
    }

    state.profile.pages[pageKey] = Math.max(
      previous,
      state.page + 1
    );

    if (state.page === pages.length - 1) {

      const key = sectionKey();

      if (!state.profile.done[key]) {
        state.profile.done[key] = true;
        addPoints(5);
      }

      openRoadmap(state.section);
      return;
    }

  }

  state.page = Math.max(
    0,
    Math.min(pages.length - 1, state.page + direction)
  );

  save();

  renderLesson();
}


/* =====================================================
   شروع آزمون
   ===================================================== */

function startQuiz() {

  if (!state.activeLesson) return;

  const questions = state.activeLesson.questions;

  if (!questions.length) {

    alert(
      "برای این بخش هنوز سؤال ثبت نشده است."
    );

    return;
  }

  state.quiz = 0;
  state.answers = [];
  state.selected = null;

  renderQuestion();
}


/* =====================================================
   نمایش سؤال
   ===================================================== */

function renderQuestion() {

  const questions = state.activeLesson.questions;

  if (state.quiz >= questions.length) {
    finishQuiz();
    return;
  }

  const question = questions[state.quiz];

  state.view = "quiz";

  let answerUI = "";

  if (question.type === "tf") {

    answerUI = `

      <div class="answers">

        <button
          class="answer"
          onclick="selectAnswer(true,this)"
        >
          صحیح
        </button>

        <button
          class="answer"
          onclick="selectAnswer(false,this)"
        >
          غلط
        </button>

      </div>

    `;

  }

  else if (question.type === "mc") {

    answerUI = `

      <div class="answers">

        ${safeArray(question.opts).map((option, index) => `

          <button
            class="answer"
            onclick="selectAnswer(${index},this)"
          >
            ${fa(index + 1)}.
            ${escapeHTML(option)}
          </button>

        `).join("")}

      </div>

    `;

  }

  else {

    answerUI = `

      <textarea
        id="shortAnswer"
        placeholder="پاسخ خود را اینجا بنویس..."
      ></textarea>

      <button
        class="btn secondary"
        style="margin-top:10px"
        onclick="showShortAnswer()"
      >
        نمایش پاسخ پیشنهادی
      </button>

      <div id="shortReveal"></div>

    `;

  }

  $("#view").innerHTML = `

    <div class="section-head">

      <div>

        <h2>آزمون یادگیری</h2>

        <span class="muted">
          سؤال ${fa(state.quiz + 1)}
          از
          ${fa(questions.length)}
        </span>

      </div>

      <span class="badge">
        هر پاسخ درست ۵ امتیاز
      </span>

    </div>

    <div class="panel">

      <div class="progress">
        <span style="width:${((state.quiz + 1) / questions.length) * 100}%"></span>
      </div>

      <div class="question">
        ${escapeHTML(question.q)}
      </div>

      ${answerUI}

      <div id="feedback"></div>

      <div class="actions">

        <button
          class="btn secondary"
          onclick="openRoadmap(${state.section})"
        >
          خروج از آزمون
        </button>

        <button
          class="btn"
          id="nextQ"
          disabled
          onclick="nextQuestion()"
        >
          سؤال بعدی ←
        </button>

      </div>

    </div>

  `;
}


/* =====================================================
   بررسی پاسخ
   ===================================================== */

function selectAnswer(value, button) {

  if (state.answers[state.quiz] !== undefined) {
    return;
  }

  state.selected = value;

  document.querySelectorAll(".answer").forEach(item => {
    item.classList.remove("selected");
  });

  if (button) {
    button.classList.add("selected");
  }

  const question = state.activeLesson.questions[state.quiz];

  const correct = value === question.a;

  state.answers[state.quiz] = correct;

  $("#feedback").innerHTML = `

    <div class="feedback ${correct ? "good" : "bad"}">

      ${correct
        ? "آفرین! پاسخ درست است."
        : "این پاسخ درست نیست."}

      ${question.why
        ? "<br>" + escapeHTML(question.why)
        : ""}

    </div>

  `;

  $("#nextQ").disabled = false;
}


/* =====================================================
   پاسخ تشریحی
   ===================================================== */

function showShortAnswer() {

  const question = state.activeLesson.questions[state.quiz];

  const answer = question.answer || "پاسخ ثبت نشده است.";

  $("#shortReveal").innerHTML = `

    <div class="feedback good">

      <b>پاسخ پیشنهادی:</b>

      <p>
        ${escapeHTML(answer)}
      </p>

      <p>
        آیا پاسخ تو درست بود؟
      </p>

      <button
        class="btn"
        onclick="markShort(true)"
      >
        بله
      </button>

      <button
        class="btn secondary"
        onclick="markShort(false)"
      >
        خیر
      </button>

    </div>

  `;
}

function markShort(value) {

  if (state.answers[state.quiz] !== undefined) {
    return;
  }

  state.answers[state.quiz] = Boolean(value);

  $("#nextQ").disabled = false;
}


/* =====================================================
   سؤال بعدی
   ===================================================== */

function nextQuestion() {

  if (state.answers[state.quiz] === undefined) {
    return;
  }

  state.quiz++;

  state.selected = null;

  renderQuestion();
}


/* =====================================================
   پایان آزمون
   ===================================================== */

function finishQuiz() {

  const total = state.activeLesson.questions.length;

  const correct = state.answers.filter(Boolean).length;

  const wrong = total - correct;

  const gained = correct * 5 + 10;

  state.profile.points += gained;

  state.profile.attempts++;

  const key = sectionKey();

  state.profile.done[key] = true;

  save();

  $("#view").innerHTML = `

    <div class="panel" style="text-align:center;padding:35px">

      <div style="font-size:55px">
        🏆
      </div>

      <h2>
        آزمون به پایان رسید!
      </h2>

      <div class="stats">

        <div class="stat">
          <b>${fa(correct)}</b>
          <span>پاسخ درست</span>
        </div>

        <div class="stat">
          <b>${fa(wrong)}</b>
          <span>پاسخ نادرست</span>
        </div>

        <div class="stat">
          <b>${fa(total)}</b>
          <span>کل سؤال‌ها</span>
        </div>

      </div>

      <h2 style="color:var(--purple)">
        +${fa(gained)} امتیاز
      </h2>

      <button
        class="btn"
        onclick="openRoadmap(${state.section})"
      >
        بازگشت به نقشه راه
      </button>

      <button
        class="btn secondary"
        onclick="home()"
      >
        صفحه اصلی
      </button>

    </div>

  `;
}


/* =====================================================
   کارنامه یادگیری
   ===================================================== */

function showProfile() {

  state.view = "profile";

  $("#hero").style.display = "none";

  const profile = state.profile;

  const completed = Object.keys(profile.done).length;

  $("#view").innerHTML = `

    ${breadcrumb([
      "خانه",
      "کارنامه یادگیری"
    ])}

    <div class="section-head">
      <h2>کارنامه یادگیری</h2>
    </div>

    <div class="stats">

      <div class="stat">
        <b>${fa(profile.points)}</b>
        <span>امتیاز کسب‌شده</span>
      </div>

      <div class="stat">
        <b>${fa(profile.attempts)}</b>
        <span>آزمون تکمیل‌شده</span>
      </div>

      <div class="stat">
        <b>${fa(completed)}</b>
        <span>بخش تکمیل‌شده</span>
      </div>

    </div>

    <div class="panel" style="margin-top:20px">

      <h3>ذخیره‌سازی اطلاعات</h3>

      <p class="muted">
        پیشرفت آموزشی در حافظه مرورگر همین دستگاه ذخیره می‌شود.
      </p>

      <p class="muted">
        با پاک‌کردن اطلاعات مرورگر ممکن است پیشرفت از بین برود.
      </p>

      <button
        class="btn secondary"
        onclick="exportProgress()"
      >
        دریافت نسخه پشتیبان
      </button>

      <label
        class="btn secondary"
        for="importFile"
      >
        بازیابی نسخه پشتیبان
      </label>

      <input
        hidden
        id="importFile"
        type="file"
        accept="application/json"
        onchange="importProgress(event)"
      >

    </div>

  `;

  bindCrumbs();
}


/* =====================================================
   پشتیبان‌گیری
   ===================================================== */

function exportProgress() {

  const data = JSON.stringify(
    state.profile,
    null,
    2
  );

  const blob = new Blob(
    [data],
    { type: "application/json" }
  );

  const url = URL.createObjectURL(blob);

  const link = document.createElement("a");

  link.href = url;
  link.download = "darsline-progress.json";

  link.click();

  URL.revokeObjectURL(url);
}


/* =====================================================
   بازیابی پیشرفت
   ===================================================== */

function importProgress(event) {

  const file = event.target.files?.[0];

  if (!file) return;

  const reader = new FileReader();

  reader.onload = () => {

    try {

      const imported = JSON.parse(reader.result);

      if (
        typeof imported !== "object" ||
        imported === null
      ) {
        throw new Error("ساختار فایل نامعتبر است.");
      }

      state.profile = {
        points: Number(imported.points) || 0,
        done: imported.done || {},
        pages: imported.pages || {},
        attempts: Number(imported.attempts) || 0
      };

      save();

      showProfile();

      alert("نسخه پشتیبان با موفقیت بازیابی شد.");

    } catch (error) {

      alert("فایل پشتیبان معتبر نیست.");

    }

  };

  reader.readAsText(file);
}


/* =====================================================
   دکمه‌های سربرگ
   ===================================================== */

function bindHeader() {

  const homeButton = $("#homeBtn");

  if (homeButton) {

    homeButton.addEventListener("click", event => {

      event.preventDefault();

      home();

    });

  }

  const resetButton = $("#resetBtn");

  if (resetButton) {

    resetButton.addEventListener("click", () => {

      const confirmed = confirm(
        "تمام امتیازها و پیشرفت ذخیره‌شده پاک شود؟"
      );

      if (!confirmed) return;

      state.profile = {
        points: 0,
        done: {},
        pages: {},
        attempts: 0
      };

      save();

      home();

    });

  }

}


/* ---------- راه‌اندازی ---------- */

bindHeader();

init();
