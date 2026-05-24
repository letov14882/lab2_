const questions = [
  'Як вас звати?',
  'Яка тема навчання або роботи для вас зараз найактуальніша?',
  'Якими програмами або цифровими сервісами ви користуєтесь найчастіше?',
  'Що, на вашу думку, робить інтерфейс застосунку зручним?',
  'Які побажання або коментарі ви хотіли б залишити?'
];

const state = {
  currentIndex: 0,
  answers: Array.from({ length: questions.length }, () => '')
};

const elements = {
  form: document.querySelector('#surveyForm'),
  questionTitle: document.querySelector('#questionTitle'),
  answerInput: document.querySelector('#answerInput'),
  questionCounter: document.querySelector('#questionCounter'),
  savedCounter: document.querySelector('#savedCounter'),
  progressBar: document.querySelector('#progressBar'),
  backButton: document.querySelector('#backButton'),
  nextButton: document.querySelector('#nextButton'),
  validationMessage: document.querySelector('#validationMessage'),
  charCounter: document.querySelector('#charCounter'),
  resultBox: document.querySelector('#resultBox'),
  resultText: document.querySelector('#resultText'),
  restartButton: document.querySelector('#restartButton'),
  openFolderButton: document.querySelector('#openFolderButton'),
  filePath: document.querySelector('#filePath')
};

function renderQuestion() {
  const questionNumber = state.currentIndex + 1;
  const isLastQuestion = state.currentIndex === questions.length - 1;

  elements.questionTitle.textContent = questions[state.currentIndex];
  elements.questionCounter.textContent = `Питання ${questionNumber} із ${questions.length}`;
  elements.progressBar.max = questions.length;
  elements.progressBar.value = questionNumber;
  elements.answerInput.value = state.answers[state.currentIndex];
  elements.backButton.disabled = state.currentIndex === 0;
  elements.nextButton.textContent = isLastQuestion ? 'Зберегти відповіді' : 'Далі';

  clearValidation();
  updateCharCounter();
  elements.answerInput.focus();
}

function updateCharCounter() {
  elements.charCounter.textContent = `${elements.answerInput.value.length} / ${elements.answerInput.maxLength}`;
}

function clearValidation() {
  elements.validationMessage.textContent = '';
  elements.answerInput.classList.remove('error');
}

function showValidation(message) {
  elements.validationMessage.textContent = message;
  elements.answerInput.classList.add('error');
  elements.answerInput.focus();
}

function rememberCurrentAnswer() {
  state.answers[state.currentIndex] = elements.answerInput.value.trim();
}

function isCurrentAnswerValid() {
  return elements.answerInput.value.trim().length > 0;
}

function buildPayload() {
  return {
    answers: questions.map((question, index) => ({
      question,
      answer: state.answers[index]
    }))
  };
}

function setFormBusy(isBusy) {
  elements.answerInput.disabled = isBusy;
  elements.backButton.disabled = isBusy || state.currentIndex === 0;
  elements.nextButton.disabled = isBusy;
  elements.nextButton.textContent = isBusy ? 'Збереження...' : (state.currentIndex === questions.length - 1 ? 'Зберегти відповіді' : 'Далі');
}

async function loadStorageInfo() {
  try {
    const info = await window.surveyAPI.getStorageInfo();
    elements.filePath.textContent = info.filePath;
    elements.savedCounter.textContent = `Збережених опитувань: ${info.savedCount}`;
  } catch (error) {
    elements.filePath.textContent = 'не вдалося визначити шлях до файлу';
  }
}

async function saveSurvey() {
  setFormBusy(true);
  try {
    const result = await window.surveyAPI.saveSurvey(buildPayload());
    elements.resultText.textContent = `Дані додано до файлу: ${result.filePath}`;
    elements.resultBox.classList.remove('hidden');
    elements.savedCounter.textContent = `Збережених опитувань: ${result.savedCount}`;
    elements.filePath.textContent = result.filePath;
  } catch (error) {
    showValidation(error.message || 'Не вдалося зберегти відповіді.');
  } finally {
    setFormBusy(false);
  }
}

function restartSurvey() {
  state.currentIndex = 0;
  state.answers = Array.from({ length: questions.length }, () => '');
  elements.resultBox.classList.add('hidden');
  renderQuestion();
}

elements.answerInput.addEventListener('input', () => {
  clearValidation();
  updateCharCounter();
});

elements.backButton.addEventListener('click', () => {
  rememberCurrentAnswer();
  if (state.currentIndex > 0) {
    state.currentIndex -= 1;
    renderQuestion();
  }
});

elements.form.addEventListener('submit', async (event) => {
  event.preventDefault();

  if (!isCurrentAnswerValid()) {
    showValidation('Відповідь не може бути порожньою.');
    return;
  }

  rememberCurrentAnswer();

  if (state.currentIndex < questions.length - 1) {
    state.currentIndex += 1;
    renderQuestion();
    return;
  }

  await saveSurvey();
});

elements.restartButton.addEventListener('click', restartSurvey);
elements.openFolderButton.addEventListener('click', () => window.surveyAPI.openResponsesFolder());

renderQuestion();
loadStorageInfo();
