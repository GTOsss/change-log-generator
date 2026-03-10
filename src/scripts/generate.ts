import { ChangeLogCommitPrepared } from '#/changelog/scripts/generate.types';

const fs = require('fs');
import { marked } from 'marked';
import { createCommitData, prepareCommitDataForRender } from '#/changelog/scripts/generate.utils';

const htmlTemplate = (content) => `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <title>Changelog ITH-helps</title>
    <link rel="stylesheet" href="./sakura.css">
</head>
<body>
    ${content}
</body>
</html>`;

export const createChangelog = async (commitsArray) => {
  try {
    const commitsForRender: ChangeLogCommitPrepared[] = [];
    commitsArray.forEach((commitStr) => {
      const commitData = createCommitData(commitStr);
      commitsForRender.push(prepareCommitDataForRender(commitData));
    });

    // Дожидается асинхронные значения и добавляет их в основной массив строк.
    const commitPromises = commitsForRender.map(async ({ syncData, asyncData }) => {
      let stat = await asyncData.changeStat;

      stat = (stat && stat.split('\n').join('<br>\n')) || '';
      syncData.push(`\n> ${stat}`);
      return syncData;
    });

    /** Массив массивов, где каждый элемент это строки одной changelog записи
     * Пример:
     * [
     *   [
     *     "01.01.2024 02:09 Timofey Goncharov gtosss@mail.ru<br>",
     *     "**Задачи в Jira:** [PRTITHELPS-2632](/PRTITHELPS-2632)<br>",
     *     ...
     *   ],
     *   [...]
     * ] */
    const commitLines = await Promise.all(commitPromises);
    const commitItemStr = commitLines
      .map((lines) => lines.join('\n'))
      .filter((commitStr) => !commitStr.includes('Merge in'));

    const commitHR = '\n\n---\n\n';
    const commitsContent = commitItemStr.join(commitHR);

    const changelogContentMD = `# CHANGELOG\n\n${commitsContent}`;
    const changeLogContentHTML = htmlTemplate(marked.parse(changelogContentMD));

    fs.writeFileSync('./changelog/CHANGELOG.md', changelogContentMD);
    fs.writeFileSync('./changelog/CHANGELOG.html', changeLogContentHTML);
  } catch (error) {
    console.log('error', error);
  }
};

// createChangelog();
