const prettyFormat = [
  `shortHash: %h`,
  `date: %cI`,
  `authorEmail: %ae`,
  `authorName: %cn`,
  `title: %s`,
  `description: <{>%n%b%n<}>`,
  `---`,
].join('%n');

const since = '2025-09-29'; // YYYY.MM.DD
const until = '2026-02-27'; // YYYY.MM.DD

const params = ['--shortstat', '--no-merges', `--since="${since}"`, `--until="${until}"`].join(' ');

export const GIT_COMMAND = `git log --pretty=format:"${prettyFormat}" ${params}`;
