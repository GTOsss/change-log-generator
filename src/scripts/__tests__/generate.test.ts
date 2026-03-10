import {
  createCommitData,
  getCommits,
  parseCommitLine,
  parseCommitString,
  splitByFirstColon,
  conventionalUtils,
  prepareCommitDataForRender,
} from '../generate.utils';
import { commitWithDescriptionAndSubItems } from './mocks';
import { createChangelog } from '../generate';

const commitsStr = getCommits();
const firstCommitStr = commitsStr.then((arrayStr) => arrayStr[0]);

const PREFIXES = ['feat', 'chore', 'docs', 'test', 'style', 'fix', 'refactor'];

describe('changelog generator', () => {
  describe('utils', () => {
    it('getCommits первый элемент', async () => {
      expect(await firstCommitStr).toMatchSnapshot();
    });

    it('parseCommitStr commit с описанием и подпунктами превратит в объект', async () => {
      expect(parseCommitString(commitWithDescriptionAndSubItems)).toMatchSnapshot();
    });

    it('createCommitData', async () => {
      expect(createCommitData(await firstCommitStr)).toMatchSnapshot();
    });

    it('splitByFirstColon', () => {
      expect(splitByFirstColon('a:b')).toEqual(['a', 'b']);
      expect(splitByFirstColon(' a:b')).toEqual(['a', 'b']);
      expect(splitByFirstColon(' a :b')).toEqual(['a', 'b']);
      expect(splitByFirstColon(' a : b')).toEqual(['a', 'b']);
      expect(splitByFirstColon(' a : b  ')).toEqual(['a', 'b']);
      expect(splitByFirstColon(' abc : xyz')).toEqual(['abc', 'xyz']);
      expect(splitByFirstColon(' abc  :    x: yz ')).toEqual(['abc', 'x: yz']);
    });

    it('conventionalUtils.getType', () => {
      PREFIXES.forEach((prefix) => {
        expect(conventionalUtils.getType(`${prefix}`)).toEqual(prefix);
        expect(conventionalUtils.getType(`•${prefix}`)).toEqual(prefix);
        expect(conventionalUtils.getType(`• ${prefix}`)).toEqual(prefix);
        expect(conventionalUtils.getType(` ${prefix} `)).toEqual(prefix);
        expect(conventionalUtils.getType(`\t${prefix}\t`)).toEqual(prefix);
        expect(conventionalUtils.getType(`${prefix}(someScope)`)).toEqual(prefix);
        expect(conventionalUtils.getType(`${prefix}(someScope/someScope)`)).toEqual(prefix);
        expect(conventionalUtils.getType(`${prefix}(./someScope/someScope)`)).toEqual(prefix);
        expect(conventionalUtils.getType(`${prefix}(../someScope/someScope)`)).toEqual(prefix);
      });
    });

    it('conventionalUtils.getScope', () => {
      PREFIXES.forEach((prefix) => {
        expect(conventionalUtils.getScope(`${prefix}`)).toEqual('');
        expect(conventionalUtils.getScope(`•${prefix}`)).toEqual('');
        expect(conventionalUtils.getScope(`• ${prefix}`)).toEqual('');
        expect(conventionalUtils.getScope(` ${prefix} `)).toEqual('');
        expect(conventionalUtils.getScope(`\t${prefix}\t`)).toEqual('');
        expect(conventionalUtils.getScope(`${prefix}(someScope)`)).toEqual('someScope');
        expect(conventionalUtils.getScope(`${prefix}(someScope/someScope)`)).toEqual('someScope/someScope');
        expect(conventionalUtils.getScope(`${prefix}(./someScope/someScope)`)).toEqual('./someScope/someScope');
        expect(conventionalUtils.getScope(`${prefix}(../someScope/someScope)`)).toEqual('../someScope/someScope');
      });
    });

    it('conventionalUtils.getComment', () => {
      const comment = 'Some comment. Some additional comment.';
      expect(conventionalUtils.getComment(`${comment}`)).toEqual(comment);
      expect(conventionalUtils.getComment(`${comment}[TASKID-123]`)).toEqual(comment);
      expect(conventionalUtils.getComment(`${comment}[TASKID-123][TASKID-123]`)).toEqual(comment);
    });

    it('conventionalUtils.getTasks', () => {
      expect(conventionalUtils.getTasks('[TASKID-123][TASKID-124]')).toStrictEqual([
        'TASKID-123',
        'TASKID-123',
      ]);
    });

    it('parseCommitLine', async () => {
      [
        'feat: Реализация поиска с autocomplete по тегу',
        'feat(): Реализация поиска с autocomplete по тегу',
        'feat(someScope): Реализация поиска с autocomplete по тегу',
        'feat(components/SearchInput): Реализация поиска с autocomplete по тегу',
        'feat(components/SearchInput): Реализация поиска с autocomplete по тегу [TASKID-123]',
        'feat(components/SearchInput): Реализация поиска с autocomplete по тегу [TASKID-123][TASKID-124]',
        'текст с двоеточием: и текстом после двоеточия',
        'просто текст',
      ].forEach((line, i) => {
        const snapshotName = `${i} → "${line}"`;
        expect(parseCommitLine(line)).toMatchSnapshot(snapshotName);
      });
    });
  });

  it('prepareCommitDataForRender', async () => {
    const commentData = createCommitData(await firstCommitStr);
    expect(prepareCommitDataForRender(commentData)).toMatchSnapshot();
  });

  it('start', async () => {
    const commitsArray = await commitsStr;
    await createChangelog(commitsArray);
  });
});
