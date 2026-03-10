const config = {
  prefixMap: {
    feat: 'Новый функционал',
    fix: 'Фикс бага',
    chore: 'Правки конфигурации, структуры проекта или технический долг',
    style: 'Визуальные правки',
  },
  dateFormat: 'DD.MM.YYYY hh:mm',
  jiraLink: 'https://op.kkube.ru',
  repositoryLink: 'https://gitlab.kkube.ru/shetinin/shetinin-school/shetinin-backend/-/commit',
  // gitDiffCommand: 'git diff --stat',
  gitDiffCommand: 'git diff --shortstat',
};

export { config };
