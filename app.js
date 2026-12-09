const app = document.getElementById("app");
function renderButton(label, { id = "", className = "", attributes = "" } = {}) {
  return '<button class="button' + (className ? " " + className : "") + '"' +
    (id ? ' id="' + escapeHtml(id) + '"' : "") + (attributes ? " " + attributes : "") + '>' +
    escapeHtml(label) + '</button>';
}
window.FinallyNormalTests = window.FinallyNormalTests || {};
window.FinallyNormalTests.resultRenderers = window.FinallyNormalTests.resultRenderers || {};
window.FinallyNormalTests.resultShareAdapters = window.FinallyNormalTests.resultShareAdapters || {};
window.FinallyNormalTests.registerResultRenderer = (testId, renderer, shareAdapter = null) => {
  if (typeof renderer !== "function") throw new TypeError("result renderer must be a function");
  window.FinallyNormalTests.resultRenderers[testId] = renderer;
  if (shareAdapter && typeof shareAdapter === "object") {
    window.FinallyNormalTests.resultShareAdapters[testId] = shareAdapter;
  }
};
let tests = [];
let activeTest = null;
let activeQuestions = [];
let currentQuestion = 0;
let selectedAnswers = [];
let devQuestionVisibility = {};

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[char]);
}
function assetUrl(path, test = activeTest) {
  if (!path) return "";
  if (/^https?:\/\//i.test(path)) return path;
  return new URL((test?._basePath || "") + path, document.baseURI).href;
}

const loadedScriptPromises = new Map();
function loadScriptOnce(path, test) {
  const url = path.startsWith("core/") ? new URL(path, document.baseURI).href : assetUrl(path, test);
  if (loadedScriptPromises.has(url)) return loadedScriptPromises.get(url);
  const promise = new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = url;
    script.async = false;
    script.onload = resolve;
    script.onerror = () => reject(new Error("could not load script: " + path));
    document.head.appendChild(script);
  });
  loadedScriptPromises.set(url, promise);
  return promise;
}
async function loadTestExtensions(test) {
  if (test.scoring?.adapter) {
    await loadScriptOnce("core/scoring/normalization.js", test);
    await loadScriptOnce("core/scoring/scoring_adapter.js", test);
    await loadScriptOnce("core/profile_matching/euclidean.js", test);
    await loadScriptOnce(test.scoring.adapter, test);
  }

  if (test.result_renderer) {
    await loadScriptOnce(test.result_renderer, test);
    if (typeof window.FinallyNormalTests?.resultRenderers?.[test.id] !== "function") {
      throw new Error("result renderer is not registered for test: " + test.id);
    }
  }

  if (test.character_profiles?.index) {
    const indexResponse = await fetch(assetUrl(test.character_profiles.index, test), { cache: "no-store" });
    if (!indexResponse.ok) throw new Error("character profile index could not be loaded");
    const profileIndex = await indexResponse.json();
    test._characterProfileDimensions = (test.scales || [])
      .filter(scale => profileIndex.score_dimension === "aspect" ? scale.kind === "aspect" : true)
      .map(scale => scale.id);
    test._characterProfiles = await Promise.all((profileIndex.profiles || []).map(async entry => {
      const response = await fetch(assetUrl("character_profiles/" + entry.file, test), { cache: "no-store" });
      if (!response.ok) throw new Error("character profile could not be loaded: " + entry.file);
      return response.json();
    }));
  }
}
function applyPageBackground(path, test = activeTest) {
  const background = path || "tests/adventure_time_character/media/images/common/Y5uIIvc2Ur8iRss_peUHrecKCvO1wtj8CzYw-8DUOzviqjOOaB0NMPkCwIB-Xozdovv-syP8qY2WR4u4A91Uz9xC6tQat9bKwWaVNjNyLTdq-XTg4eGy70-xCwD8TZJPrl-r2UV91dB0y8xL7jSeOiTOgrDbWqY-c02Qm6LQF-bm1cvDLAH3GZCZn5e59j_H.jfif";
  document.body.style.backgroundImage =
    'linear-gradient(rgba(243,240,231,.28), rgba(243,240,231,.28)), url("' + assetUrl(background, test) + '")';
}
function isDevEnabled() { return activeTest?.dev_tools?.enabled === true; }
function isQuestionHidden(question) {
  return devQuestionVisibility[question.id] ?? (question.hidden === true);
}
function getVisibleQuestions() {
  return (activeTest?.questions || []).filter(question => !isQuestionHidden(question));
}
function getQuestionsForAttempt() {
  const questions = getVisibleQuestions();
  if (activeTest?.question_order !== "random") return questions;
  const shuffled = [...questions];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}
function renderCatalog() {
  activeTest = null;
  activeQuestions = [];
  applyPageBackground("");
  const published = tests.filter(test => test.published === true);
  app.innerHTML = '<section class="test-list" aria-label="доступные тесты">' +
    (published.length ? published.map(test =>
      '<article class="test-card" ' + (test.assets?.card_background ? 'style="background-image:url(\'' + escapeHtml(assetUrl(test.assets.card_background, test)) + '\')"' : "") + '>' +
      '<div class="test-card-content"><h2>' + escapeHtml(test.title) + '</h2><p>' + escapeHtml(test.description) + '</p>' +
      '<div class="meta">' + test.questions.filter(q => q.hidden !== true).length + ' вопросов · ' + escapeHtml(test.duration || "время не указано") + '</div></div>' +
      renderButton("начать", { attributes: 'data-start="' + escapeHtml(test.id) + '"' }) + '</article>'
    ).join("") : '<div class="empty-state">пока нет опубликованных тестов</div>') + '</section>';
  app.querySelectorAll("[data-start]").forEach(button => button.addEventListener("click", () => openTest(button.dataset.start)));
}
function openTest(id) {
  activeTest = tests.find(test => test.id === id);
  if (!activeTest) return renderCatalog();
  devQuestionVisibility = {};
  activeQuestions = getVisibleQuestions();
  applyPageBackground(activeTest.assets?.background);
  renderTestStart();
}
function renderDevQuestionManager() {
  if (!isDevEnabled()) return "";
  const all = activeTest.questions || [];
  const visibleCount = all.filter(q => !isQuestionHidden(q)).length;
  return '<section class="dev-report dev-question-manager"><div class="dev-report-title"><h2>developer tools</h2><span>управление вопросами</span></div>' +
    '<p class="dev-note">пользователь увидит только включённые вопросы. Изменения здесь временные - чтобы сохранить их, обнови hidden в test.json</p>' +
    '<div class="dev-count">активно ' + visibleCount + ' из ' + all.length + '</div>' +
    all.map((q,i) => {
      const hidden = isQuestionHidden(q);
      return '<div class="dev-question-toggle"><div class="dev-question-toggle-copy"><strong>' + (i+1) + '. ' + escapeHtml(q.text) + '</strong><span>' + (hidden ? 'скрыт от пользователя' : 'показывается пользователю') + '</span></div>' +
        '<button class="button secondary dev-toggle" data-toggle-question="' + escapeHtml(q.id) + '">' + (hidden ? 'показать' : 'скрыть') + '</button></div>';
    }).join("") +
    '<button class="button secondary" id="copy-test-json">скопировать json с изменениями</button><span class="dev-copy-status" id="dev-copy-status"></span></section>';
}
function renderTestStart() {
  const count = getVisibleQuestions().length;
  app.innerHTML = '<button class="back-link" id="catalog">← все тесты</button><section class="result-panel">' +
    '<h1>' + escapeHtml(activeTest.title) + '</h1><p class="result-description">' + escapeHtml(activeTest.description || "") + '</p>' +
    '<p class="result-score">' + count + ' вопросов</p>' +
    (count ? '<div class="start-actions">' + renderButton("начать", { id: "begin" }) + (isDevEnabled() ? renderButton("случайные ответы", { id: "random-complete", className: "secondary" }) : '') + '</div>' : '<p class="dev-note">нет активных вопросов - включи хотя бы один вопрос</p>') +
    (selectedAnswers.length ? '<button class="button secondary" id="resume-test">продолжить прохождение</button>' : '') +
    renderDevQuestionManager() + '</section>';
  document.getElementById("catalog").addEventListener("click", renderCatalog);
  document.getElementById("begin")?.addEventListener("click", startTest);
  document.getElementById("random-complete")?.addEventListener("click", completeWithRandomAnswers);
  document.getElementById("resume-test")?.addEventListener("click", resumeTest);
  bindDevQuestionManager();
}
function bindDevQuestionManager() {
  app.querySelectorAll("[data-toggle-question]").forEach(button => button.addEventListener("click", () => {
    const id = button.dataset.toggleQuestion;
    devQuestionVisibility[id] = !isQuestionHidden(activeTest.questions.find(q => q.id === id));
    renderTestStart();
  }));
  document.getElementById("copy-test-json")?.addEventListener("click", async () => {
    const copy = JSON.parse(JSON.stringify(activeTest));
    copy.questions = copy.questions.map(q => ({...q, hidden:isQuestionHidden(q)}));
    delete copy._basePath;
    try {
      await navigator.clipboard.writeText(JSON.stringify(copy,null,2));
      document.getElementById("dev-copy-status").textContent = "json скопирован";
    } catch {
      document.getElementById("dev-copy-status").textContent = "не удалось скопировать";
    }
  });
}
function resumeTest() {
  const oldQuestions = activeQuestions, oldAnswers = selectedAnswers;
  const anchorId = oldQuestions[currentQuestion]?.id, oldIndex = currentQuestion;
  activeQuestions = getVisibleQuestions();
  selectedAnswers = activeQuestions.map(q => { const i = oldQuestions.findIndex(old => old.id === q.id); return i >= 0 ? oldAnswers[i] : (q.type === "multiple_choice" ? [] : null); });
  const nextIndex = activeQuestions.findIndex(q => q.id === anchorId);
  currentQuestion = nextIndex >= 0 ? nextIndex : Math.min(oldIndex, Math.max(0, activeQuestions.length - 1));
  if (!activeQuestions.length) return renderTestStart();
  renderQuestion();
}
function startTest() {
  activeQuestions = getQuestionsForAttempt();
  if (!activeQuestions.length) return renderTestStart();
  currentQuestion = 0;
  selectedAnswers = activeQuestions.map(q => q.type === "multiple_choice" ? [] : null);
  renderQuestion();
}
function renderQuestion() {
  const question = activeQuestions[currentQuestion];
  const total = activeQuestions.length;
  const selected = selectedAnswers[currentQuestion];
  const multiple = question.type === "multiple_choice";
  const valid = multiple ? selected.length >= (question.min_select ?? 1) : selected !== null;
  const progress = Math.round((currentQuestion + 1) / total * 100);
  const coverStyle = activeTest.assets?.cover
    ? 'style="background-image:linear-gradient(rgba(242,239,229,.92),rgba(242,239,229,.92)),url(\'' + escapeHtml(assetUrl(activeTest.assets.cover)) + '\')"'
    : "";
  app.innerHTML = '<button class="back-link" id="exit-test">← все тесты</button>' +
    (isDevEnabled() ? '<button class="dev-open" id="open-dev">dev tools</button>' : '') +
    '<section class="quiz-panel" ' + coverStyle + '><div class="quiz-panel-content">' +
    '<div class="progress-row"><span>вопрос ' + (currentQuestion+1) + ' из ' + total + '</span><span>' + progress + '%</span></div>' +
    '<div class="progress-track"><div class="progress-fill" style="width:' + progress + '%"></div></div>' +
    '<p class="eyebrow">' + escapeHtml(activeTest.title) + '</p><h1 class="question">' + escapeHtml(question.text) + '</h1>' +
    (multiple ? '<p class="question-hint">можно выбрать несколько вариантов</p>' : '') +
    '<div class="answers">' + question.answers.map((answer,index) =>
      '<button class="answer ' + (multiple ? 'multi ' : '') + ((multiple ? selected.includes(index) : selected === index) ? 'selected' : '') + '" data-answer="' + index + '" aria-pressed="' + (multiple ? selected.includes(index) : selected === index) + '">' +
      '<span class="answer-dot"></span><span>' + escapeHtml(answer.text) + '</span></button>'
    ).join("") + '</div><div class="quiz-actions">' +
    '<button class="button secondary" id="previous" ' + (currentQuestion===0?'disabled':'') + '>назад</button>' +
    '<button class="button" id="next" ' + (!valid?'disabled':'') + '>' + (currentQuestion===total-1?'узнать результат':'далее') + '</button></div></div></section>';
  document.getElementById("exit-test").addEventListener("click", renderCatalog);
  document.getElementById("open-dev")?.addEventListener("click", renderTestStart);
  app.querySelectorAll("[data-answer]").forEach(button => button.addEventListener("click", () => {
    const index = Number(button.dataset.answer);
    if (multiple) {
      const next = [...selected], at = next.indexOf(index);
      if (at >= 0) next.splice(at,1);
      else if (next.length < (question.max_select ?? question.answers.length)) next.push(index);
      selectedAnswers[currentQuestion] = next;
    } else selectedAnswers[currentQuestion] = index;
    renderQuestion();
  }));
  document.getElementById("previous").addEventListener("click", () => { if(currentQuestion>0){currentQuestion--;renderQuestion();} });
  document.getElementById("next").addEventListener("click", () => {
    if (!valid) return;
    if(currentQuestion<total-1){currentQuestion++;renderQuestion();} else renderResult();
  });
}
function aggregate(values, method) {
  if (!values.length) return 0;
  if (method==="sum") return values.reduce((a,b)=>a+b,0);
  if (method==="max") return Math.max(...values);
  if (method==="min") return Math.min(...values);
  return values.reduce((a,b)=>a+b,0)/values.length;
}
function getSelectedAnswerIndices(selection) {
  if (Array.isArray(selection)) return selection.filter(Number.isInteger);
  return Number.isInteger(selection) ? [selection] : [];
}
function getSelectedAnswers(question, selection) {
  return getSelectedAnswerIndices(selection).map(index => question.answers[index]).filter(Boolean);
}
function getAnswerScoreEntries(answer) {
  if (!answer || typeof answer !== "object") return [];
  if (answer.scores && !Array.isArray(answer.scores) && typeof answer.scores === "object") {
    return Object.entries(answer.scores).map(([key, value]) => {
      const scale = (activeTest.scales || []).find(item => item.id === key);
      return { key, label: scale?.title || key, kind: scale?.kind || "scale", value: Number(value) || 0 };
    });
  }
  if (Array.isArray(answer.scores)) {
    return answer.scores.filter(item => item && typeof item === "object").map((item, index) => {
      const key = item.category ?? item.scale ?? item.characteristic ?? item.id ?? ("score_" + (index + 1));
      return {
        key: String(key),
        label: String(item.title || item.label || item.category || item.scale || item.characteristic || key),
        kind: item.category !== undefined ? "category" : (item.scale !== undefined ? "scale" : "characteristic"),
        value: Number(item.points ?? item.score ?? item.value ?? 0) || 0
      };
    });
  }
  if (Object.prototype.hasOwnProperty.call(answer, "score")) {
    return [{ key: "total", label: "общий балл", kind: "total", value: Number(answer.score) || 0 }];
  }
  if (Object.prototype.hasOwnProperty.call(answer, "points")) {
    return [{ key: "total", label: "общий балл", kind: "total", value: Number(answer.points) || 0 }];
  }
  return [];
}
function buildQuestionReport(question, selection, index, method, mode) {
  const selectedIndices = getSelectedAnswerIndices(selection);
  const selected = selectedIndices.map(answerIndex => {
    const answer = question.answers[answerIndex];
    return {
      index: answerIndex,
      id: answer?.id ?? null,
      text: answer?.text ?? ("ответ " + (answerIndex + 1)),
      rawScores: getAnswerScoreEntries(answer)
    };
  });
  const metadata = new Map();
  selected.forEach(answer => answer.rawScores.forEach(entry => {
    if (!metadata.has(entry.key)) metadata.set(entry.key, { key: entry.key, label: entry.label, kind: entry.kind });
  }));
  const scores = {};
  metadata.forEach((meta, key) => {
    const values = selected.map(answer => answer.rawScores.find(entry => entry.key === key)?.value ?? 0);
    const value = mode === "categories" ? values.reduce((sum, item) => sum + item, 0)
      : aggregate(values, method || "sum");
    scores[key] = { ...meta, value };
  });
  return {
    question,
    questionIndex: index,
    questionId: question.id ?? ("question_" + (index + 1)),
    questionType: question.type || "single_choice",
    selection,
    selected,
    method: method || "sum",
    scores
  };
}
function buildScoreSummary(reportDetails) {
  const summary = {};
  reportDetails.forEach(detail => Object.values(detail.scores || {}).forEach(entry => {
    if (!summary[entry.key]) summary[entry.key] = {
      key: entry.key, label: entry.label, kind: entry.kind, value: 0, questionCount: 0
    };
    summary[entry.key].value += entry.value;
    summary[entry.key].questionCount += 1;
  }));
  return applyScoreNormalization(summary);
}
function normalizeScore(value, dimension, targetRange = { min: 0, max: 1 }) {
  const sourceMin = Number(dimension?.source_min);
  const sourceMax = Number(dimension?.source_max);
  const targetMin = Number(targetRange?.min ?? 0);
  const targetMax = Number(targetRange?.max ?? 1);
  if (!Number.isFinite(sourceMin) || !Number.isFinite(sourceMax) || sourceMax <= sourceMin) return null;
  let fraction = (Number(value) - sourceMin) / (sourceMax - sourceMin);
  if (!Number.isFinite(fraction)) return null;
  fraction = Math.max(0, Math.min(1, fraction));
  if (dimension.reverse === true) fraction = 1 - fraction;
  return Number((targetMin + fraction * (targetMax - targetMin)).toFixed(4));
}
function applyScoreNormalization(entries) {
  const config = activeTest.score_normalization;
  if (!config?.dimensions) return entries;
  Object.entries(entries || {}).forEach(([key, entry]) => {
    const dimension = config.dimensions[key];
    if (!dimension) return;
    const value = Number(entry.value ?? entry.raw);
    if (!Number.isFinite(value)) return;
    const normalized = normalizeScore(value, dimension, config.target_range);
    if (normalized !== null) entry.normalized = normalized;
  });
  return entries;
}
function getExcludedQuestions() {
  return (activeTest.questions || []).filter(question =>
    !activeQuestions.some(active => active.id === question.id)
  );
}
function calculateMultiScaleResult() {
  const scales = activeTest.scales || [];
  const details = activeQuestions.map((question, i) => {
    const answers = getSelectedAnswers(question, selectedAnswers[i]);
    const method = question.aggregation || activeTest.scoring?.multi_select_aggregation || "average";
    const scores = {};
    scales.forEach(scale => scores[scale.id] = aggregate(
      answers.map(answer => Number(answer.scores?.[scale.id] ?? 0)), method
    ));
    return { question, answers, method, scores };
  });
  const profile = {};
  scales.forEach(scale => {
    let earned = 0, possible = 0;
    details.forEach(detail => {
      earned += detail.scores[scale.id] || 0;
      const values = detail.question.answers.map(answer => Number(answer.scores?.[scale.id] ?? 0));
      possible += detail.question.type === "multiple_choice" && detail.method === "sum"
        ? values.reduce((sum, value) => sum + Math.max(0, value), 0)
        : Math.max(0, ...values);
    });
    const normalizedConfig = activeTest.score_normalization?.dimensions?.[scale.id];
    profile[scale.id] = {
      raw: earned,
      possible,
      percent: possible ? Math.round(earned / possible * 100) : 0,
      ...(normalizedConfig ? {
        normalized: normalizeScore(earned, normalizedConfig, activeTest.score_normalization.target_range)
      } : {})
    };
  });
  let characterMatches = null;
  let characterMatchError = null;
  if (activeTest.scoring?.adapter && activeTest.profile_matching) {
    try {
      const Adapter = window.FinallyNormalTests?.AdventureTime?.AdventureTimeScoringAdapter;
      if (typeof Adapter !== "function") throw new Error("test scoring adapter is not available");
      const dimensions = activeTest._characterProfileDimensions || scales
        .filter(scale => scale.kind === "aspect").map(scale => scale.id);
      const adapter = new Adapter();
      const userProfile = adapter.getProfile(selectedAnswers, activeTest.score_normalization, {
        questions: activeQuestions,
        dimensions
      });
      characterMatches = window.FinallyNormalTests.ProfileMatching.matchProfiles(
        userProfile,
        activeTest._characterProfiles || [],
        dimensions
      );
      dimensions.forEach(id => {
        if (profile[id]) profile[id].normalized = userProfile.scores[id];
      });
    } catch (error) {
      characterMatchError = error.message;
      console.warn("Adventure Time character matching unavailable:", error);
    }
  }

  scales.filter(scale => scale.kind === "factor").forEach(factor => {
    const aspects = scales.filter(scale => scale.kind === "aspect" && scale.parent_id === factor.id);
    const normalizedValues = aspects.map(aspect => profile[aspect.id]?.normalized)
      .filter(value => Number.isFinite(value));
    if (aspects.length && normalizedValues.length === aspects.length) {
      profile[factor.id].normalized = Number((
        normalizedValues.reduce((sum, value) => sum + value, 0) / normalizedValues.length
      ).toFixed(4));
    }
  });
  const topScale = [...scales].sort((a, b) => profile[b.id].percent - profile[a.id].percent)[0];
  const reportDetails = activeQuestions.map((question, i) => {
    const method = question.aggregation || activeTest.scoring?.multi_select_aggregation || "average";
    const report = buildQuestionReport(question, selectedAnswers[i], i, method, "multi_scale");
    report.scores = {};
    scales.forEach(scale => {
      report.scores[scale.id] = {
        key: scale.id,
        label: scale.title || scale.id,
        kind: scale.kind || "scale",
        value: details[i].scores[scale.id] || 0
      };
    });
    return report;
  });
  return {
    scales, details, profile, topScale, reportDetails, characterMatches, characterMatchError,
    summary: buildScoreSummary(reportDetails),
    excludedQuestions: getExcludedQuestions()
  };
}
function calculateLegacyResult() {
  const scoring = activeTest.scoring || { type: "sum", results: [] };
  const mode = scoring.type === "categories" ? "categories" : "sum";
  const reportDetails = activeQuestions.map((question, i) => {
    const method = question.aggregation || scoring.multi_select_aggregation ||
      (question.type === "multiple_choice" ? "sum" : "sum");
    return buildQuestionReport(question, selectedAnswers[i], i, method, mode);
  });
  if (mode === "categories") {
    const totals = {};
    reportDetails.forEach(detail => Object.values(detail.scores).forEach(entry => {
      if (entry.kind === "category") totals[entry.key] = (totals[entry.key] || 0) + entry.value;
    }));
    const winner = Object.entries(totals).sort((a, b) => b[1] - a[1])[0];
    return {
      result: scoring.results.find(item => item.category === winner?.[0]),
      score: winner ? winner[1] : 0,
      label: winner?.[0] || "",
      totals,
      reportDetails,
      summary: buildScoreSummary(reportDetails),
      excludedQuestions: getExcludedQuestions()
    };
  }
  const score = activeQuestions.reduce((sum, question, i) => {
    const answers = getSelectedAnswers(question, selectedAnswers[i]);
    const values = answers.map(answer => Number(answer.score ?? answer.points ?? 0) || 0);
    const method = question.aggregation || scoring.multi_select_aggregation ||
      (question.type === "multiple_choice" ? "sum" : "sum");
    return sum + aggregate(values, method);
  }, 0);
  return {
    result: scoring.results.find(item => score >= item.min && score <= item.max),
    score,
    reportDetails,
    summary: buildScoreSummary(reportDetails),
    excludedQuestions: getExcludedQuestions()
  };
}
function renderScoreEntries(entries) {
  const values = Object.values(entries || {});
  if (!values.length) return '<div class="dev-score-empty">баллы не заданы</div>';
  return '<div class="dev-score-list">' + values.map(entry =>
    '<div class="dev-score-row"><span>' + escapeHtml(entry.label) + ' <small>(' + escapeHtml(entry.kind) + ')</small>' +
    (entry.normalized !== undefined ? '<small>нормализовано: ' + Number(entry.normalized).toFixed(4) + '</small>' : '') +
    '</span><strong>' + Number(entry.value).toFixed(2).replace(/\.00$/, "") + '</strong></div>'
  ).join("") + '</div>';
}
function renderDeveloperReport(outcome) {
  if (!isDevEnabled()) return "";
  const details = outcome.reportDetails || [];
  const excluded = outcome.excludedQuestions || [];
  const questionRows = details.map((detail, i) => {
    const answerRows = detail.selected.map(answer =>
      '<div class="dev-answer"><span>ответ ' + (answer.index + 1) + ': ' + escapeHtml(answer.text) + '</span><strong>' +
      (answer.rawScores.length
        ? answer.rawScores.map(item => escapeHtml(item.label) + ': ' + Number(item.value).toFixed(2).replace(/\.00$/, "")).join(' · ')
        : 'баллы не заданы') + '</strong></div>'
    ).join("");
    return '<div class="dev-question"><strong>' + (i + 1) + '. ' + escapeHtml(detail.questionId) + ' · ' + escapeHtml(detail.questionType) + '</strong>' +
      '<p class="dev-question-text">' + escapeHtml(detail.question.text) + '</p>' +
      (answerRows || '<div class="dev-answer">ответ не выбран</div>') +
      '<span class="dev-method">агрегация: ' + escapeHtml(detail.method) + '</span>' +
      '<div class="dev-question-total"><span>начислено за вопрос</span>' + renderScoreEntries(detail.scores) + '</div></div>';
  }).join("");
  const excludedHtml = excluded.length
    ? excluded.map(question => '<div class="dev-excluded"><strong>' + escapeHtml(question.id || "без id") + '</strong> · ' +
      escapeHtml(question.type || "single_choice") + ' · ' + escapeHtml(question.text || "") + ' <span>исключён / скрыт</span></div>').join("")
    : '<p class="dev-note">исключённых вопросов нет</p>';
  let finalHtml = "";
  if (outcome.profile && outcome.scales) {
    finalHtml = '<h3>итоговые шкалы</h3>' + outcome.scales.map(scale =>
      '<div class="dev-scale-row"><span>' + escapeHtml(scale.title || scale.id) + '</span><strong>' +
      Number(outcome.profile[scale.id].raw).toFixed(2) + ' / ' + Number(outcome.profile[scale.id].possible).toFixed(2) +
      ' · ' + outcome.profile[scale.id].percent + '%' +
      (outcome.profile[scale.id].normalized !== undefined ? ' · norm ' + Number(outcome.profile[scale.id].normalized).toFixed(4) : '') +
      '</strong></div>'
    ).join("");
  } else if (outcome.totals) {
    finalHtml = '<h3>итоговые категории</h3>' + Object.entries(outcome.totals).map(([key, value]) =>
      '<div class="dev-scale-row"><span>' + escapeHtml(key) + '</span><strong>' +
      Number(value).toFixed(2).replace(/\.00$/, "") + '</strong></div>'
    ).join("");
  } else {
    finalHtml = '<h3>итоговая сумма</h3><div class="dev-scale-row"><span>общий балл</span><strong>' +
      Number(outcome.score || 0) + '</strong></div>';
  }
  return '<section class="dev-report"><h2>developer tools - отчёт</h2>' +
    '<p class="dev-note">универсальный протокол расчёта; показаны фактические баллы, использованные движком</p>' +
    '<h3>вопросы и ответы (' + details.length + ')</h3>' + questionRows +
    '<h3>промежуточные суммы по направлениям</h3>' + renderScoreEntries(outcome.summary) +
    finalHtml + '<h3>исключённые или скрытые вопросы (' + excluded.length + ')</h3>' + excludedHtml +
    '</section>';
}
function getRandomAnswerSelection(question) {
  const answers = question.answers || [];
  if (!answers.length) throw new Error('у вопроса "' + (question.id || question.text || "без id") + '" нет вариантов ответа');
  if (question.type !== "multiple_choice") return Math.floor(Math.random() * answers.length);
  const min = Math.max(0, Math.min(answers.length, Number(question.min_select ?? 1)));
  const max = Math.max(min, Math.min(answers.length, Number(question.max_select ?? answers.length)));
  const count = min + Math.floor(Math.random() * (max - min + 1));
  const indices = Array.from({ length: answers.length }, (_, index) => index);
  for (let i = indices.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [indices[i], indices[j]] = [indices[j], indices[i]];
  }
  return indices.slice(0, count);
}
function completeWithRandomAnswers() {
  if (!isDevEnabled()) return;
  activeQuestions = getQuestionsForAttempt();
  if (!activeQuestions.length) return renderTestStart();
  try {
    currentQuestion = 0;
    selectedAnswers = activeQuestions.map(question => getRandomAnswerSelection(question));
    renderResult();
  } catch (error) {
    console.error(error);
    window.alert(error.message || "не удалось сгенерировать ответы");
  }
}
function renderDefaultResult(outcome) {
  if (activeTest.scales?.length) {
    return '<p class="eyebrow">тест завершён</p><h1>' +
      escapeHtml(activeTest.scoring?.display_raw_scores ? "твой профиль" : (outcome.topScale?.title || "твой профиль")) +
      '</h1><p class="result-description">' +
      escapeHtml(activeTest.scoring?.display_raw_scores ? "баллы по каждой шкале" : "наиболее выраженное направление по ответам") +
      '</p><div class="scale-results">' +
      outcome.scales.map(scale =>
        '<div class="scale-result"><div class="scale-result-heading"><strong>' + escapeHtml(scale.title) + '</strong><span>' +
        (activeTest.scoring?.display_raw_scores
          ? outcome.profile[scale.id].raw + ' / ' + outcome.profile[scale.id].possible
          : outcome.profile[scale.id].percent + '%') +
        '</span></div><div class="progress-track"><div class="progress-fill" style="width:' +
        outcome.profile[scale.id].percent + '%"></div></div><p>' +
        escapeHtml(scale.description || scale.desc || '') + '</p></div>'
      ).join('') + '</div>';
  }

  const result = outcome.result;
  return '<p class="eyebrow">тест завершён</p><h1>' + escapeHtml(result?.title || "результат не определён") +
    '</h1><p class="result-score">' + Number(outcome.score || 0) + ' баллов</p>' +
    '<p class="result-description">' + escapeHtml(result?.description || "для этого результата пока не добавлено описание") + '</p>';
}
function getResultRendererContext(test) {
  return {
    test,
    escapeHtml,
    assetUrl: path => assetUrl(path, test)
  };
}
function buildShareUrl(test, outcome) {
  const adapter = window.FinallyNormalTests?.resultShareAdapters?.[test.id];
  if (!adapter || typeof adapter.createShareData !== "function") {
    throw new Error("result sharing is not configured for this test");
  }
  const data = adapter.createShareData(outcome, getResultRendererContext(test));
  return window.FinallyNormalTests.ResultSharing.createUrl(test.id, data);
}
async function shareUrl(url, title, text) {
  if (navigator.share) {
    await navigator.share({ title, text, url });
    return "shared";
  }
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(url);
    return "copied";
  }
  throw new Error("sharing is not available in this browser");
}
function renderSharedResultPage(test, data) {
  const adapter = window.FinallyNormalTests?.resultShareAdapters?.[test.id];
  if (!adapter || typeof adapter.renderSharedResult !== "function") {
    app.innerHTML = '<section class="result-panel"><h1>ссылка на результат не поддерживается</h1><p class="result-description">для этого теста пока не настроено отображение результатов по ссылке</p><button class="button" id="shared-home">все тесты</button></section>';
    document.getElementById("shared-home").addEventListener("click", () => {
      const url = new URL(window.location.href);
      url.searchParams.delete("share");
      history.replaceState(null, "", url);
      renderCatalog();
    });
    return;
  }
  activeTest = test;
  applyPageBackground(test.assets?.background, test);
  const content = adapter.renderSharedResult(data, getResultRendererContext(test));
  if (typeof content !== "string") throw new Error("shared result renderer must return an HTML string");
  app.innerHTML = '<section class="result-panel"><div class="result-content">' + content +
    '</div><div class="result-actions"><button class="button" id="share-current-result">поделиться</button>' +
    '<button class="button secondary" id="take-test-from-share">пройти тест</button></div>' +
    '<span class="share-status" id="share-status" role="status" aria-live="polite"></span></section>';
  document.getElementById("take-test-from-share").addEventListener("click", () => {
    const url = new URL(window.location.href);
    url.searchParams.delete("share");
    history.replaceState(null, "", url);
    openTest(test.id);
  });
  document.getElementById("share-current-result").addEventListener("click", async () => {
    const status = document.getElementById("share-status");
    try {
      const result = await shareUrl(window.location.href, document.title, "мой результат: " + test.title);
      status.textContent = result === "copied" ? "ссылка скопирована" : "";
    } catch (error) {
      if (error.name !== "AbortError") status.textContent = "не удалось поделиться ссылкой";
    }
  });
}
function renderResult() {
  const outcome = activeTest.scales?.length ? calculateMultiScaleResult() : calculateLegacyResult();
  const customRenderer = window.FinallyNormalTests?.resultRenderers?.[activeTest.id];
  let content = customRenderer
    ? customRenderer(outcome, {
        ...getResultRendererContext(activeTest),
        scores: outcome.profile || outcome.summary || {}
      })
    : renderDefaultResult(outcome);

  if (typeof content !== "string") throw new Error("result renderer must return an HTML string");
  app.innerHTML = '<button class="back-link" id="home">← все тесты</button>' +
    '<section class="result-panel"><div class="result-content">' + content +
    renderDeveloperReport(outcome) + renderDevQuestionManager() +
    '</div><div class="result-actions">' +
    renderButton("поделиться", { id: "share" }) +
    renderButton("повторить", { id: "retry" }) +
    '</div><span class="share-status" id="share-status" role="status" aria-live="polite"></span></section>';

  document.getElementById("home").addEventListener("click", renderCatalog);
  document.getElementById("retry").addEventListener("click", startTest);
  document.getElementById("share").addEventListener("click", async () => {
    const status = document.getElementById("share-status");
    try {
      const url = buildShareUrl(activeTest, outcome);
      const result = await shareUrl(
        url,
        document.title,
        "мой результат: " + (outcome.characterMatches?.[0]?.name || outcome.result?.title || outcome.topScale?.title || activeTest.title)
      );
      status.textContent = result === "copied" ? "ссылка скопирована" : "";
    } catch (error) {
      if (error.name !== "AbortError") status.textContent = "не удалось создать ссылку на результат";
    }
  });
  bindDevQuestionManager();
}
async function loadTests() {
  try {
    const response=await fetch("tests/index.json?v=20261210-2",{cache:"no-store"});
    if(!response.ok) throw new Error("test index could not be loaded");
    const index=await response.json();
    tests=await Promise.all((index.tests||[]).map(async path=>{
      const file=await fetch("tests/"+path+"?v=20261210-2",{cache:"no-store"});
      if(!file.ok) throw new Error("test file could not be loaded: "+path);
      const test=await file.json();
      test._basePath="tests/"+path.slice(0,path.lastIndexOf("/")+1);
      await loadTestExtensions(test);
      return test;
    }));
    const shared = window.FinallyNormalTests.ResultSharing.readFromUrl();
    if (shared) {
      const sharedTest = tests.find(test => test.id === shared.test_id);
      if (!sharedTest) {
        app.innerHTML = '<div class="empty-state">тест из этой ссылки не найден</div>';
        return;
      }
      renderSharedResultPage(sharedTest, shared.data);
    } else {
      renderCatalog();
    }
  } catch(error) {
    console.error(error);
    app.innerHTML='<div class="empty-state">не удалось загрузить тесты - попробуйте обновить страницу</div>';
  }
}
loadTests();
