import { exec } from 'child_process';
import { GIT_COMMAND } from '#/changelog/scripts/generate.settings';
import {
  ChangeLogCommitPrepared,
  CommitData,
  isParsedCommitByConventional,
  ParsedCommit,
  ParsedCommitByConventional,
} from '#/changelog/scripts/generate.types';
// import dayjs from 'dayjs';
const dayjs = require('dayjs');
import { config } from '#/changelog/scripts/config';
import { createKey } from 'next/dist/shared/lib/router/router';

/** Выполнить команду в консоли */
const runCmdCommand = (command: string): Promise<string> => {
  return new Promise((resolve, reject) => {
    exec(command, (error, stdout) => {
      if (error) {
        reject(error);
        return;
      }
      resolve(stdout.trim());
    });
  });
};

/** Получить массив коммитов */
export const getCommits = async (): Promise<string[]> => {
  const gitLogData = await runCmdCommand(GIT_COMMAND);
  return gitLogData.split('---\n').filter((commit) => commit !== '');
};

export const parseCommitStringBase = (commitString: string): ParsedCommit => {
  const commitData: ParsedCommit = {
    shortHash: '',
    date: '',
    authorEmail: '',
    authorName: '',
    title: '',
    description: [],
  };

  const lines = commitString.split('\n');

  lines.forEach((line) => {
    if (line.startsWith('shortHash:')) {
      commitData.shortHash = line.replace('shortHash:', '').trim();
    } else if (line.startsWith('date:')) {
      commitData.date = line.replace('date:', '').trim();
    } else if (line.startsWith('authorEmail:')) {
      commitData.authorEmail = line.replace('authorEmail:', '').trim();
    } else if (line.startsWith('authorName:')) {
      commitData.authorName = line.replace('authorName:', '').trim();
    } else if (line.startsWith('title:')) {
      commitData.title = line.replace('title:', '').trim();
    } else if (line.startsWith('description: <{>')) {
      const descIndex = lines.indexOf(line) + 1; // Начало блока описания
      const descEndIndex = lines.indexOf('<}>', descIndex); // Конец блока описания
      commitData.description = lines.slice(descIndex, descEndIndex);
    }
  });

  // commitData.changeStat = runCmdCommand(command);

  /// ↓ todo A не работает, B работает, разобраться в чем причина
  // const commandA = 'git diff --shortstat 7c7c170^ 7c7c170';
  // const promiseA = runCmdCommand(commandA);
  // const commandB = 'git diff --shortstat 7c7c170^';
  // const promiseB = runCmdCommand(commandB);
  //
  // Promise.all([promiseA, promiseB]).then(([a, b]) => {
  //   console.log(['---', `a: ${a}`, `b: ${b}`, '---'].join('\n'));
  // });
  /// ↑

  return commitData;
};

const createParseCommitString = () => {
  let prevCommitString;

  return (commitString) => {
    const prevResult = prevCommitString ? parseCommitStringBase(prevCommitString) : null;
    const currentResult = parseCommitStringBase(commitString);

    const commandForLastCommit = `${config.gitDiffCommand} ${currentResult.shortHash}`;
    const commandForPrevent = `${config.gitDiffCommand} ${currentResult.shortHash} ${prevResult?.shortHash}`;

    if (prevResult?.shortHash) {
      currentResult.changeStat = runCmdCommand(prevResult ? commandForPrevent : commandForLastCommit);
    }

    prevCommitString = commitString;
    return currentResult;
  };
};

export const parseCommitString = createParseCommitString();

export const splitByFirstColon = (str: string): [string, string] | string => {
  str = str.trim();
  const i = str.indexOf(':');
  if (i !== -1) {
    return [str.slice(0, i).trim(), str.slice(i + 1).trim()];
  }

  return '';
};

/* ↓ conventional utils ↓ */

const getType = (str: string) => {
  try {
    const typeRgx = /\b(feat|refactor|chore|docs?|test?|styles?|fix)\b/g;
    return typeRgx.exec(str)[0];
  } catch (e) {
    return '—';
  }
};

const getScope = (str: string) => {
  try {
    const scopeRgx = /(?<=\().+(?=\))/g;
    return scopeRgx.exec(str)[0].trim();
  } catch (e) {
    if (str) console.log(`Не удалось определить scope: "${str}". Заменено на ""`);
    return '';
  }
};

// todo некорректно обрабатывает <текст с двоеточием и текстом после двоеточия> или <просто текст>
// нужна проверка на то, что строка соотвествует commit convention, в ином случае должна возвращаться исходная строка
const getComment = (str: string) => {
  try {
    const commentRgx = /.+?(?=\[TASKID)/;
    if (commentRgx.test(str)) {
      const match = commentRgx.exec(str);
      return match[0].trim();
    }
    return str;
  } catch (e) {
    console.log(`Не удалось получить comment в строке: "${str}". Заменено на ""`);
    return '';
  }
};

const getTasks = (str: string) => {
  const taskIdPrefix = 'TASKID-';
  const taskRgx = new RegExp(`\\[${taskIdPrefix}(\\d+)`, 'g');
  let match;
  const results = new Set<string>();
  while ((match = taskRgx.exec(str)) !== null) {
    results.add(`${taskIdPrefix}${match[1]}`);
  }
  return Array.from(results);
};

export const conventionalUtils = {
  getType,
  getScope,
  getComment,
  getTasks,
};

/* ↑ conventional utils ↑ */

/** Пример входных данных:
 * "feat(components/SearchInput): Реализация поиска с autocomplete по тегу"
 * "• feat(components/SearchInput): Реализация поиска с autocomplete по тегу [PRTITHELPS-2632]"
 * "feat: Реализация поиска с autocomplete по тегу"
 * */
export const parseCommitLine = (commitLine: string): ParsedCommitByConventional | string => {
  const [beforeColon, afterColon] = splitByFirstColon(commitLine);

  const type = getType(beforeColon);
  const scope = getScope(beforeColon);
  const isConventionalCommit = type !== '—';

  if (isConventionalCommit) {
    return {
      type,
      scope,
      comment: getComment(afterColon),
      jiraTasks: getTasks(afterColon),
    };
  } else {
    return commitLine;
  }
};

export const createCommitData = (commitStr: string): CommitData => {
  const { title, description, ...rest } = parseCommitString(commitStr);

  return {
    ...rest,
    title: parseCommitLine(title),
    description: description.map((descLine) => parseCommitLine(descLine)),
  };
};

// Последняя стадия ↓

const createLinkForMD = (str, link) => `[${str}](${link})`;

const createLinksByTaskIdsForMD = (tasks: string[]) =>
  tasks.map((task) => createLinkForMD(task, `${config.jiraLink}/${task}`)).join(' ');
const createLinksByHashForMD = (name: string, hash: string) =>
  createLinkForMD(name, `${config.repositoryLink}/${hash}`);

export const prepareCommitDataForRender = ({
  title: comment,
  authorName,
  authorEmail,
  date,
  shortHash,
  description,
  changeStat,
}: CommitData) => {
  let commitTasks: string[] = [];
  let commentStr: string = '';

  const isCommentWithData = isParsedCommitByConventional(comment);

  if (isCommentWithData) {
    commitTasks = commitTasks.concat(comment.jiraTasks);
    commentStr = comment.comment;
  } else {
    commentStr = comment;
  }

  const author = `${authorName} ${authorEmail}`;
  date = dayjs(date).format(config.dateFormat);

  const titleCommit = '**Коммит в Bitbucket:**';
  const commitLink = `${titleCommit} ${createLinksByHashForMD(commentStr, shortHash)}`;

  const descriptionForRender = description
    .map((descriptionItem) => {
      if (isParsedCommitByConventional(descriptionItem)) {
        const { comment, scope, jiraTasks, type } = descriptionItem;
        commitTasks = commitTasks.concat(jiraTasks);
        return `- ${type} ${scope}: ${comment}`;
      }

      return `\n${descriptionItem}`;
    })
    .map((str) => str.trim())
    .filter(Boolean);

  const tasksSet = new Set(commitTasks);
  const tasksForRenderArray = Array.from(tasksSet);
  const tasksForRenderStr = createLinksByTaskIdsForMD(tasksForRenderArray);

  const changeLogItemsPreparedData: ChangeLogCommitPrepared = {
    syncData: [
      `__${date} ${author}__<br>`,
      tasksForRenderStr ? `**Задачи в Jira:** ${tasksForRenderStr}<br>` : '',
      commitLink ? `${commitLink}<br>` : '',
      descriptionForRender.length ? `**Подробности:**<br>\n${descriptionForRender.join('<br>\n')}` : '',
    ].filter(Boolean),
    asyncData: {
      changeStat,
    },
  };

  return changeLogItemsPreparedData;
};
