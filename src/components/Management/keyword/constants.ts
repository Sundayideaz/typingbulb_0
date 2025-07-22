import { KeywordCategory } from './types';

export const STORAGE_KEY_CATEGORIES = 'typingbulb-keyword-categories';
export const STORAGE_KEY_KEYWORDS = 'typingbulb-keywords';

export const DEFAULT_CATEGORY_COLOR = 'bg-gray-100 text-gray-800 border-gray-200 dark:bg-gray-900/30 dark:text-gray-300 dark:border-gray-800/30';

export const PREDEFINED_COLORS = [
  'bg-blue-100 text-blue-800 border-blue-200 dark:bg-blue-900/30 dark:text-blue-300 dark:border-blue-800/30',
  'bg-green-100 text-green-800 border-green-200 dark:bg-green-900/30 dark:text-green-300 dark:border-green-800/30',
  'bg-purple-100 text-purple-800 border-purple-200 dark:bg-purple-900/30 dark:text-purple-300 dark:border-purple-800/30',
  'bg-red-100 text-red-800 border-red-200 dark:bg-red-900/30 dark:text-red-300 dark:border-red-800/30',
  'bg-yellow-100 text-yellow-800 border-yellow-200 dark:bg-yellow-900/30 dark:text-yellow-300 dark:border-yellow-800/30',
  'bg-indigo-100 text-indigo-800 border-indigo-200 dark:bg-indigo-900/30 dark:text-indigo-300 dark:border-indigo-800/30',
  'bg-pink-100 text-pink-800 border-pink-200 dark:bg-pink-900/30 dark:text-pink-300 dark:border-pink-800/30',
  'bg-teal-100 text-teal-800 border-teal-200 dark:bg-teal-900/30 dark:text-teal-300 dark:border-teal-800/30'
];

export const DEFAULT_CATEGORIES: KeywordCategory[] = [
  {
    id: 'universal-keywords',
    name: 'Universal Keywords',
    color: 'bg-blue-100 text-blue-800 border-blue-200 dark:bg-blue-900/30 dark:text-blue-300 dark:border-blue-800/30',
    description: 'Keywords that apply to all types of content'
  },
  {
    id: 'subject',
    name: 'Subject',
    color: 'bg-green-100 text-green-800 border-green-200 dark:bg-green-900/30 dark:text-green-300 dark:border-green-800/30',
    description: 'Main topics and subjects'
  },
  {
    id: 'attribute',
    name: 'Attribute',
    color: 'bg-purple-100 text-purple-800 border-purple-200 dark:bg-purple-900/30 dark:text-purple-300 dark:border-purple-800/30',
    description: 'Characteristics and properties'
  },
  {
    id: 'modifier',
    name: 'Modifier',
    color: 'bg-red-100 text-red-800 border-red-200 dark:bg-red-900/30 dark:text-red-300 dark:border-red-800/30',
    description: 'Descriptive modifiers and qualifiers'
  },
  {
    id: 'technology',
    name: 'Technology',
    color: 'bg-yellow-100 text-yellow-800 border-yellow-200 dark:bg-yellow-900/30 dark:text-yellow-300 dark:border-yellow-800/30',
    description: 'Technical terms and technologies'
  }
];

export const DEBOUNCE_DELAY = 500;
export const SUCCESS_MESSAGE_DURATION = 2000;
export const ERROR_MESSAGE_DURATION = 5000;
