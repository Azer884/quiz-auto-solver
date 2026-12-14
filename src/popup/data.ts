export const globalData = { actualMode: 'autocomplete' };

export type Provider = 'openai' | 'ollama' | 'groq';

export const globalProvider = { value: 'groq' as Provider };

export const inputsCheckbox = [
  'logs',
  'title',
  'cursor',
  'typing',
  'mouseover',
  'infinite',
  'timeout',
  'history',
  'includeImages'
];
export const mode = document.querySelector('#mode')!;
export const modes = mode.querySelectorAll('button')!;
