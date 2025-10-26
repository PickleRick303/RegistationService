import { Markup } from 'telegraf';
import { BUTTONS, SERVICE_TYPES } from '../telegram.constants';

/**
 * Головне меню
 */
export const mainMenuKeyboard = () => {
  return Markup.keyboard([
    [BUTTONS.BOOK_EEG],
    [BUTTONS.MY_APPOINTMENTS, BUTTONS.INFO],
  ]).resize();
};

/**
 * Клавіатура вибору типу послуги
 */
export const serviceTypeKeyboard = () => {
  return Markup.inlineKeyboard([
    [
      Markup.button.callback(
        BUTTONS.SERVICE_EEG,
        `service_${SERVICE_TYPES.EEG}`,
      ),
    ],
    [
      Markup.button.callback(
        BUTTONS.SERVICE_APPOINTMENT,
        `service_${SERVICE_TYPES.APPOINTMENT}`,
      ),
    ],
    [Markup.button.callback(BUTTONS.CANCEL, 'cancel')],
  ]);
};

/**
 * Клавіатура вибору тривалості
 */
export const durationKeyboard = () => {
  return Markup.inlineKeyboard([
    [
      Markup.button.callback(BUTTONS.DURATION_15, 'duration_15'),
      Markup.button.callback(BUTTONS.DURATION_30, 'duration_30'),
      Markup.button.callback(BUTTONS.DURATION_60, 'duration_60'),
    ],
    [
      Markup.button.callback(BUTTONS.BACK, 'back'),
      Markup.button.callback(BUTTONS.CANCEL, 'cancel'),
    ],
  ]);
};

/**
 * Клавіатура для сторінки опису послуги
 */
export const serviceInfoKeyboard = () => {
  return Markup.inlineKeyboard([
    [Markup.button.callback(BUTTONS.CONTINUE, 'continue')],
    [
      Markup.button.callback(BUTTONS.BACK, 'back'),
      Markup.button.callback(BUTTONS.TO_START, 'to_start'),
    ],
  ]);
};

/**
 * Клавіатура з датами (inline)
 */
export const dateKeyboard = (dates: string[]) => {
  const buttons = dates.map((date) => [
    Markup.button.callback(date, `date_${date}`),
  ]);
  buttons.push([
    Markup.button.callback(BUTTONS.BACK, 'back'),
    Markup.button.callback(BUTTONS.TO_START, 'to_start'),
  ]);

  return Markup.inlineKeyboard(buttons);
};

/**
 * Клавіатура з часовими слотами (inline)
 */
export const timeKeyboard = (
  times: { label: string; googleEventId: string }[],
) => {
  // Розбиваємо по 3 кнопки в ряд
  const buttons: any[] = [];
  for (let i = 0; i < times.length; i += 3) {
    const row = times
      .slice(i, i + 3)
      .map((time) =>
        Markup.button.callback(
          time.label,
          `time_${time.label}%${time.googleEventId}`,
        ),
      );
    buttons.push(row);
  }
  buttons.push([
    Markup.button.callback(BUTTONS.BACK, 'back'),
    Markup.button.callback(BUTTONS.TO_START, 'to_start'),
  ]);

  return Markup.inlineKeyboard(buttons);
};

/**
 * Клавіатура підтвердження
 */
export const confirmKeyboard = () => {
  return Markup.inlineKeyboard([
    [
      Markup.button.callback(BUTTONS.CONFIRM, 'confirm'),
      Markup.button.callback(BUTTONS.CANCEL, 'cancel'),
    ],
  ]);
};

/**
 * Клавіатура для запису (скасувати)
 */
export const appointmentKeyboard = (appointmentId: string) => {
  return Markup.inlineKeyboard([
    [
      Markup.button.callback(
        BUTTONS.CANCEL_APPOINTMENT,
        `cancel_apt_${appointmentId}`,
      ),
    ],
  ]);
};

/**
 * Видалити клавіатуру
 */
export const removeKeyboard = () => {
  return Markup.removeKeyboard();
};
