import { AppointmentStatus } from './appointment.schema';
/**
 * Маппінг статусів на кольори Google Calendar
 * Google Calendar colors: 1-11
 */
export const STATUS_COLOR_MAP = {
  AVAILABLE: '2', // Зелений (доступно)
  PENDING: '5', // Жовтий (на розгляді)
  CONFIRMED: '1', // Синій (записано)
  REJECTED: '11', // Червоний (відхилено)
  COMPLETED: '8', // Сірий (відбувся)
  NO_SHOW: '10', // Чорний (не прийшов)
};
export const AVAILABLE_COLORS: string[] = Object.values(STATUS_COLOR_MAP);
export const STATUS_BY_COLOR = Object.entries(STATUS_COLOR_MAP).reduce(
  (acc, [key, value]) => {
    acc[value] = key as AppointmentStatus;
    return acc;
  },
  {} as Record<string, AppointmentStatus>,
);

/**
 * Позначки для события в Google Calendar
 */
export const EVENT_DESCRIPTION_TAGS = {
  AVAILABLE: '[AVAILABLE]',
  PENDING: '[PENDING]',
  CONFIRMED: '[CONFIRMED]',
  REJECTED: '[REJECTED]',
  COMPLETED: '[COMPLETED]',
  NO_SHOW: '[NO_SHOW]',
};

/**
 * Інформація для відображення
 */
export const STATUS_DISPLAY = {
  AVAILABLE: {
    ua: 'Доступно до запису',
    emoji: '✅',
    color: STATUS_COLOR_MAP.AVAILABLE,
  },
  PENDING: {
    ua: 'На розгляді',
    emoji: '⏳',
    color: STATUS_COLOR_MAP.PENDING,
  },
  CONFIRMED: {
    ua: 'Записано',
    emoji: '📅',
    color: STATUS_COLOR_MAP.CONFIRMED,
  },
  REJECTED: {
    ua: 'Відхилено',
    emoji: '❌',
    color: STATUS_COLOR_MAP.REJECTED,
  },
  COMPLETED: {
    ua: 'Відбувся',
    emoji: '✔️',
    color: STATUS_COLOR_MAP.COMPLETED,
  },
  NO_SHOW: {
    ua: 'Не прийшов',
    emoji: '🚫',
    color: STATUS_COLOR_MAP.NO_SHOW,
  },
};

/**
 * Дозволені переходи між статусами
 */
export const ALLOWED_STATUS_TRANSITIONS = {
  AVAILABLE: ['PENDING', 'AVAILABLE'], // Фахівець може лишити доступним або розглядати
  PENDING: ['CONFIRMED', 'REJECTED', 'PENDING'], // Бот записав, фахівець підтверджує або відхиляє
  CONFIRMED: ['COMPLETED', 'NO_SHOW', 'REJECTED'], // Фахівець може помітити як завершено чи не прийшов
  REJECTED: ['AVAILABLE'], // Можна повернути до доступного
  COMPLETED: [], // Кінцевий статус
  NO_SHOW: ['COMPLETED'], // Можна помітити як обробленого
};

/**
 * Сеанс тривалістю по замовчуванню (в хвилинах)
 */
export const DEFAULT_SESSION_DURATION = 60; // 1 година
