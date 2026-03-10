export const commitWithDescriptionAndSubItems =
  '"shortHash: 3333\n' +
  'date: 2025-04-04T14:09:12+03:00\n' +
  'authorEmail: gtosss@mail.ru\n' +
  'authorName: Timofey Goncharov\n' +
  'title: feat(mainPage): умный поиск на главной странице [TASKID-123]\n' +
  'description: <{>\n' +
  'Правки модуля mainPage\n' +
  '• feat(components/SearchInput): Реализация поиска с autocomplete по тегу [TASKID-124]\n' +
  '• feat(components/SearchInput): SearchInput с логикой поиска заявок и списком тегов\n' +
  '• feat(components/SearchInput/hooks/useAutocompleteHighlight): Хук для UI выделения в строке совпадающей строки\n' +
  '• test(components/SearchInput/hooks/useAutocompleteHighlight): Основные сценарии\n' +
  '• test(hooks/useSearchHelpRequest): Дополнена логика поиска для SearchInput с выпадающим меню\n' +
  '\n' +
  'Общие правки и правки других модулей\n' +
  '• feat(common/hooks/useLocalStore): Хук для локального store основанный на useReducer и утилитами @reduxjs/toolkit\n' +
  '• feat(common/types/common): Вспомогательные утилитарные типы и type guards на проверку определено ли значение\n' +
  '• refactor(common/types): Утилитарные типы и type guards помещены в common/types/common\n' +
  '• refactor(networkRequest/store/tableForm): Исправлен импорт\n' +
  '• refactor(pages/check-network-request-file): Исправлен импорт\n' +
  '\n' +
  '<}>\n' +
  '"';

export const conventionalLine = 'feat(mainPage): умный поиск на главной странице [TASKID-123][TASKID-124]';
