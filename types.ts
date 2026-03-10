export interface FileData {
  name: string;
  content: string | ArrayBuffer | null;
  type: string; // MIME type
  size: number;
}

export interface Issue {
  file: string;
  severity: 'error' | 'warning' | 'info';
  message: string;
  line?: number;
}

export interface CheckResult {
  summary: string;
  issues: Issue[];
  fixedFiles: {
    filename: string;
    content: string;
  }[];
}

export enum AppState {
  IDLE = 'IDLE',
  ANALYZING_RULES = 'ANALYZING_RULES',
  CHECKING_CODE = 'CHECKING_CODE',
  RESULTS_READY = 'RESULTS_READY',
}
