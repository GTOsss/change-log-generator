import { prepareCommitDataForRender } from '#/changelog/scripts/generate.utils';
import { marked } from 'marked';
import fs from 'fs';
import { ParsedCommit } from '#/changelog/scripts/generate.types';

const prettyFormat = [
  `shortHash: %h`,
  `date: %cI`,
  `authorEmail: %ae`,
  `authorName: %cn`,
  `title: %s`,
  `description: <{>%n%b%n<}>`,
  `---`,
].join('%n');

export const GIT_COMMAND = `git log --pretty=format:"${prettyFormat}" --no-merges`;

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

export const parseCommitString = (commitString: string): ParsedCommit => {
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

  return commitData;
};

export const splitByFirstColon = (str: string): [string, string] | string => {
  str = str.trim();
  const i = str.indexOf(':');
  if (i !== -1) {
    return [str.slice(0, i).trim(), str.slice(i + 1).trim()];
  }

  return '';
};

const getType = (str: string) => {
  try {
    const typeRgx = /\b(feat|refactor|chore|docs?|test?|styles?|fix)\b/g;
    return typeRgx.exec(str)[0];
  } catch (e) {
    console.log(`Неизвестный префикс: "${str}". заменено на —`);
    return '—';
  }
};

const getScope = (str: string) => {
  try {
    const scopeRgx = /(?<=\().+(?=\))/g;
    return scopeRgx.exec(str)[0].trim();
  } catch (e) {
    console.log(`Не удалось определить scope: "${str}". Заменено на ""`);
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

export const createChangelog = async (commitsArray) => {
  try {
    const commitsForRender: string[] = [];
    commitsArray.forEach((commitStr) => {
      const commitData = createCommitData(commitStr);
      commitsForRender.push(prepareCommitDataForRender(commitData));
    });

    const commitHR = '\n\n---\n\n';
    const commitsContent = commitsForRender.filter((commitStr) => !commitStr.includes('Merge in')).join(commitHR);

    const changelogContentMD = `# CHANGELOG\n\n${commitsContent}`;
    const changeLogContentHTML = htmlTemplate(marked.parse(changelogContentMD));

    fs.writeFileSync('./changelog/CHANGELOG.md', changelogContentMD);
    fs.writeFileSync('./changelog/CHANGELOG.html', changeLogContentHTML);
  } catch (error) {
    console.log('error', error);
  }
};

/** Пример входных данных:
 * "feat(components/SearchInput): Реализация поиска с autocomplete по тегу"
 * "• feat(components/SearchInput): Реализация поиска с autocomplete по тегу [TASKID-123]"
 * "feat: Реализация поиска с autocomplete по тегу"
 * */
export const parseCommitLine = (commitLine: string): ParsedCommitByConventional | string => {
  let [beforeColon, afterColon] = splitByFirstColon(commitLine);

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
