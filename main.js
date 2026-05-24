const { app, BrowserWindow, ipcMain, shell } = require('electron');
const path = require('node:path');
const fs = require('node:fs/promises');
const crypto = require('node:crypto');

const DATA_DIR_NAME = 'SurveyFormResponses';
const DATA_FILE_NAME = 'responses.json';

function getResponsesFilePath() {
  return path.join(app.getPath('documents'), DATA_DIR_NAME, DATA_FILE_NAME);
}

async function ensureResponsesFile() {
  const filePath = getResponsesFilePath();
  await fs.mkdir(path.dirname(filePath), { recursive: true });

  try {
    await fs.access(filePath);
  } catch {
    await fs.writeFile(filePath, JSON.stringify([], null, 2), 'utf-8');
  }

  return filePath;
}

async function readResponses() {
  const filePath = await ensureResponsesFile();
  const raw = await fs.readFile(filePath, 'utf-8');

  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function normalizeSurveyPayload(payload) {
  if (!payload || !Array.isArray(payload.answers)) {
    throw new Error('Неправильний формат даних опитування.');
  }

  const answers = payload.answers.map((item, index) => ({
    number: index + 1,
    question: String(item.question ?? '').trim().slice(0, 500),
    answer: String(item.answer ?? '').trim().slice(0, 2000)
  }));

  const hasEmptyAnswer = answers.some((item) => !item.question || !item.answer);
  if (hasEmptyAnswer) {
    throw new Error('Усі питання повинні мати відповідь.');
  }

  return {
    id: crypto.randomUUID(),
    completedAt: new Date().toISOString(),
    answers
  };
}

async function saveSurvey(payload) {
  const filePath = await ensureResponsesFile();
  const responses = await readResponses();
  const survey = normalizeSurveyPayload(payload);

  responses.push(survey);
  await fs.writeFile(filePath, JSON.stringify(responses, null, 2), 'utf-8');

  return {
    success: true,
    filePath,
    savedCount: responses.length,
    surveyId: survey.id
  };
}

function createWindow() {
  const mainWindow = new BrowserWindow({
    width: 980,
    height: 720,
    minWidth: 760,
    minHeight: 580,
    show: false,
    backgroundColor: '#f6f7fb',
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false
    }
  });

  mainWindow.loadFile('index.html');
  mainWindow.once('ready-to-show', () => mainWindow.show());
}

ipcMain.handle('survey:save', async (_event, payload) => saveSurvey(payload));

ipcMain.handle('survey:getStorageInfo', async () => {
  const filePath = await ensureResponsesFile();
  const responses = await readResponses();
  return {
    filePath,
    savedCount: responses.length
  };
});

ipcMain.handle('survey:openResponsesFolder', async () => {
  const filePath = await ensureResponsesFile();
  shell.showItemInFolder(filePath);
  return { success: true, filePath };
});

app.whenReady().then(() => {
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
