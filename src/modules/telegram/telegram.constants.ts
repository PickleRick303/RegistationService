export const TELEGRAM_SCENES = {
  BOOKING_EEG: 'BOOKING_EEG_SCENE',
};

export const BOOKING_STEPS = {
  CHOOSE_SERVICE: 'CHOOSE_SERVICE',
  CHOOSE_DURATION: 'CHOOSE_DURATION',
  SHOW_INFO: 'SHOW_INFO',
  CHOOSE_DATE: 'CHOOSE_DATE',
  CHOOSE_TIME: 'CHOOSE_TIME',
  ENTER_NAME: 'ENTER_NAME',
  ENTER_PHONE: 'ENTER_PHONE',
  CONFIRM: 'CONFIRM',
};

export const SERVICE_TYPES = {
  EEG: 'EEG',
  APPOINTMENT: 'APPOINTMENT',
};

export const DURATIONS = {
  MIN_15: 15,
  MIN_30: 30,
  MIN_60: 60,
};

export const SERVICE_INFO = {
  EEG: {
    name: 'ЕЕГ (Електроенцефалографія)',
    description: `📊 ЕЕГ - це метод дослідження функціональної активності головного мозку.

🔬 Що включає:
• Реєстрація електричної активності мозку
• Аналіз отриманих даних
• Консультація спеціаліста

⏱️ Тривалість залежить від обраного пакету`,
    prices: {
      15: '500 грн',
      30: '800 грн',
      60: '1200 грн',
    },
  },
  APPOINTMENT: {
    name: 'Прийом спеціаліста (Кабінет)',
    description: `👨‍⚕️ Консультація та огляд у спеціаліста.

📋 Що включає:
• Первинний огляд
• Консультація
• Рекомендації щодо лікування

⏱️ Тривалість залежить від обраного пакету`,
    prices: {
      15: '300 грн',
      30: '500 грн',
      60: '800 грн',
    },
  },
};

export const MESSAGES = {
  WELCOME: `👋 Вітаю! Я бот для запису на прийом.

Оберіть дію:
• 📊 Записатися на ЕЕГ
• 📋 Мої записи
• ℹ️ Інформація`,

  CHOOSE_SERVICE: '🏥 Оберіть тип послуги:',
  CHOOSE_DURATION: '⏱️ Оберіть тривалість сеансу:',
  CHOOSE_DATE: '📅 Оберіть дату для запису:',
  CHOOSE_TIME: '⏰ Оберіть час для запису:',
  ENTER_NAME: "👤 Введіть ваше ім'я та прізвище:",
  ENTER_PHONE: '📱 Введіть ваш номер телефону:',

  CONFIRM: (date: string, time: string, name: string, phone: string) =>
    `✅ Підтвердіть запис:

📅 Дата: ${date}
⏰ Час: ${time}
👤 Ім'я: ${name}
📱 Телефон: ${phone}

Все вірно?`,

  SUCCESS: (date: string, time: string) =>
    `✅ Ваш запис успішно створено!

📅 Дата: ${date}
⏰ Час: ${time}

Очікуйте підтвердження від спеціаліста.`,

  ERROR: '❌ Виникла помилка. Спробуйте ще раз.',
  NO_AVAILABLE_DATES: '😔 На жаль, немає доступних дат. Спробуйте пізніше.',
  NO_AVAILABLE_TIMES: '😔 На жаль, немає доступних часів на цю дату.',
  CANCELLED: '❌ Операцію скасовано.',

  MY_APPOINTMENTS: '📋 Ваші записи:',
  NO_APPOINTMENTS: '📋 У вас немає активних записів.',

  INFO: `ℹ️ Інформація про бот:

Цей бот допомагає записатися на прийом до спеціаліста.

Функції:
• 📅 Створення запису
• 📋 Перегляд записів
• ❌ Скасування запису

Для початку роботи оберіть "Записатися на прийом"`,
};

export const BUTTONS = {
  BOOK_APPOINTMENT: '📅 Записатися на прийом',
  BOOK_EEG: '📊 Записатися на ЕЕГ',
  MY_APPOINTMENTS: '📋 Мої записи',
  INFO: 'ℹ️ Інформація',
  BACK: '« Назад',
  TO_START: '🏠 На початок',
  CANCEL: '❌ Скасувати',
  CONFIRM: '✅ Підтвердити',
  CANCEL_APPOINTMENT: '❌ Скасувати запис',

  // Типи послуг
  SERVICE_EEG: '📊 ЕЕГ',
  SERVICE_APPOINTMENT: '👨‍⚕️ Прийом (Кабінет)',

  // Тривалість
  DURATION_15: '15 хвилин',
  DURATION_30: '30 хвилин',
  DURATION_60: '1 година',

  CONTINUE: '➡️ Продовжити',
};
