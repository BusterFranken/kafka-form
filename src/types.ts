export type FieldRect = {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
};

export type WordCommit = {
  text: string;
  x: number;
  y: number;
  w: number;
  h: number;
};

export type InputMode = 'word' | 'letter';

export type FieldConfig = {
  id: string;
  width: number;
};

export type FormConfig = {
  title: string;
  subtitle?: string;
  body: string;
  fields: FieldConfig[];
};

export type Level = {
  id: string;
  form: FormConfig;
  completionMessage: string;
  next: string | null;
  mode: InputMode;
  scrollingInput?: boolean;
};
