/** todo переиспользовать имеющийся type guard */
export const isString = (value): value is string => typeof value === 'string';

export type ParsedCommit = {
  shortHash: string;
  date: string;
  authorName: string;
  authorEmail: string;
  title: string;
  changeStat?: Promise<string>;
  description: string[];
};

export type ParsedCommitByConventional = {
  type: string;
  scope: string;
  comment: string;
  jiraTasks: string[];
};

export const isParsedCommitByConventional = (
  value: string | ParsedCommitByConventional
): value is ParsedCommitByConventional => {
  if (isString(value)) return false;

  const { type, scope, jiraTasks, comment } = value;
  if (isString(type) && isString(scope) && Array.isArray(jiraTasks) && isString(comment)) {
    return true;
  }
};

export type CommitData = Omit<ParsedCommit, 'title' | 'description'> & {
  /** commit comment без body (до пустой линии) */
  title: string | ParsedCommitByConventional;
  /** commit body (после пустой линии) */
  description: (string | ParsedCommitByConventional)[];
};

export type ChangeLogCommitPrepared = {
  syncData: string[];
  asyncData: {
    changeStat: Promise<string>;
  };
};
