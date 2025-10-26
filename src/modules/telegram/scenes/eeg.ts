import { Injectable, Logger } from '@nestjs/common';
import { Ctx, Scene, SceneEnter, On } from 'nestjs-telegraf';
import { Markup, Scenes } from 'telegraf';
import { TelegramService } from '../telegram.service';
import {
  TELEGRAM_SCENES,
  MESSAGES,
  BOOKING_STEPS,
  SERVICE_INFO,
  SERVICE_TYPES,
} from '../telegram.constants';
import {
  serviceTypeKeyboard,
  durationKeyboard,
  serviceInfoKeyboard,
  dateKeyboard,
  timeKeyboard,
  confirmKeyboard,
  mainMenuKeyboard,
} from '../keyboards/keyboards.helper';
import dayjs from 'dayjs';
import { STATUS_COLOR_MAP } from '@/modules/calendar/calendar.constants';

interface BookingWizardSession {
  serviceType?: string;
  duration?: number;
  date?: string;
  googleEventId?: string;
  time?: string;
  name?: string;
  phone?: string;
  step?: string;
}

interface WizardContext extends Scenes.SceneContext {
  session: Scenes.SceneSession & {
    booking?: BookingWizardSession;
  };
}

@Injectable()
@Scene(TELEGRAM_SCENES.BOOKING_EEG)
export class BookingEEGScene {
  private readonly logger = new Logger(BookingEEGScene.name);

  constructor(private readonly telegramService: TelegramService) {}

  @SceneEnter()
  async onSceneEnter(@Ctx() ctx: WizardContext) {
    this.logger.log('User entered booking scene');

    // Ініціалізуємо дані сесії
    if (!ctx.session.booking) {
      ctx.session.booking = {};
    }
    ctx.session.booking.step = BOOKING_STEPS.CHOOSE_DURATION;
    ctx.session.booking.serviceType = SERVICE_TYPES.EEG;

    await this.showDurationSelection(ctx);
  }

  /**
   * Показати вибір типу послуги // TODO: remove this
   */
  private async showServiceSelection(ctx: WizardContext) {
    ctx.session.booking!.step = BOOKING_STEPS.CHOOSE_SERVICE;
    await ctx.reply(MESSAGES.CHOOSE_SERVICE, serviceTypeKeyboard());
  }

  /**
   * Показати вибір тривалості
   */
  private async showDurationSelection(ctx: WizardContext) {
    ctx.session.booking!.step = BOOKING_STEPS.CHOOSE_DURATION;
    await ctx.reply(MESSAGES.CHOOSE_DURATION, durationKeyboard());
  }

  /**
   * Показати інформацію про послугу та вартість
   */
  private async showServiceInfo(ctx: WizardContext) {
    const serviceType = ctx.session.booking!.serviceType!;
    const duration = ctx.session.booking!.duration!;
    const info = SERVICE_INFO[serviceType as keyof typeof SERVICE_INFO];
    console.log(info);
    console.log(duration);
    console.log(serviceType);
    const message = `${info.name}

${info.description}

💰 Вартість обраного пакету (${duration} хв): ${info.prices[duration as keyof typeof info.prices]}`;

    ctx.session.booking!.step = BOOKING_STEPS.SHOW_INFO;
    await ctx.reply(message, serviceInfoKeyboard());
  }

  /**
   * Показати доступні дати
   */
  private async showAvailableDates(ctx: WizardContext) {
    try {
      const dates = await this.telegramService.getAvailableDates(14);

      if (dates.length === 0) {
        await ctx.reply(MESSAGES.NO_AVAILABLE_DATES, mainMenuKeyboard());
        await ctx.scene.leave();
        return;
      }

      await ctx.reply(MESSAGES.CHOOSE_DATE, dateKeyboard(dates));
    } catch (error) {
      this.logger.error('Error showing available dates:', error);
      await ctx.reply(MESSAGES.ERROR, mainMenuKeyboard());
      await ctx.scene.leave();
    }
  }

  /**
   * Показати доступні часи
   */
  private async showAvailableTimes(ctx: WizardContext) {
    try {
      const date = ctx.session.booking?.date;
      if (!date) {
        await this.showAvailableDates(ctx);
        return;
      }

      const times = await this.telegramService.getAvailableTimeSlots(date);

      if (times.length === 0) {
        await ctx.reply(MESSAGES.NO_AVAILABLE_TIMES);
        await this.showAvailableDates(ctx);
        return;
      }

      if (ctx.session.booking) {
        ctx.session.booking.step = BOOKING_STEPS.CHOOSE_TIME;
      }
      await ctx.reply(MESSAGES.CHOOSE_TIME, timeKeyboard(times));
    } catch (error) {
      this.logger.error('Error showing available times:', error);
      await ctx.reply(MESSAGES.ERROR, mainMenuKeyboard());
      await ctx.scene.leave();
    }
  }

  /**
   * Обробка callback query
   */
  @On('callback_query')
  async onCallbackQuery(@Ctx() ctx: WizardContext) {
    if (!('data' in ctx.callbackQuery!)) return;

    const callbackData = ctx.callbackQuery.data;
    const step = ctx.session.booking?.step;

    // Скасувати
    if (callbackData === 'cancel') {
      await ctx.answerCbQuery();
      await ctx.reply(MESSAGES.CANCELLED, mainMenuKeyboard());
      ctx.session.booking = {};
      await ctx.scene.leave();
      return;
    }

    // На початок
    if (callbackData === 'to_start') {
      await ctx.answerCbQuery();
      ctx.session.booking = {};
      await this.showServiceSelection(ctx);
      return;
    }

    // Назад
    if (callbackData === 'back') {
      await ctx.answerCbQuery();
      await this.handleBack(ctx, step);
      return;
    }

    // Вибір типу послуги
    if (callbackData.startsWith('service_')) {
      const serviceType = callbackData.replace('service_', '');
      ctx.session.booking!.serviceType = serviceType;
      await ctx.answerCbQuery();
      await this.showDurationSelection(ctx);
      return;
    }

    // Вибір тривалості
    if (callbackData.startsWith('duration_')) {
      const duration = parseInt(callbackData.replace('duration_', ''));
      ctx.session.booking!.duration = duration;
      await ctx.answerCbQuery();
      await this.showServiceInfo(ctx);
      return;
    }

    // Продовжити з інфо-сторінки
    if (callbackData === 'continue') {
      await ctx.answerCbQuery();
      await this.showAvailableDates(ctx);
      return;
    }

    // Вибір дати
    if (callbackData.startsWith('date_')) {
      const date = callbackData.replace('date_', '');
      ctx.session.booking!.date = date;
      await ctx.answerCbQuery();
      await this.showAvailableTimes(ctx);
      return;
    }

    // Вибір часу
    if (callbackData.startsWith('time_')) {
      const [time, googleEventId] = callbackData
        .replace('time_', '')
        .split('%');
      ctx.session.booking!.googleEventId = googleEventId;
      ctx.session.booking!.time = time;
      ctx.session.booking!.step = BOOKING_STEPS.ENTER_NAME;

      await ctx.answerCbQuery();
      await ctx.reply(MESSAGES.ENTER_NAME, Markup.removeKeyboard());
      return;
    }

    // Підтвердження
    if (callbackData === 'confirm') {
      await ctx.answerCbQuery();
      await this.createAppointment(ctx);
      return;
    }
  }

  /**
   * Обробка кнопки "Назад"
   */
  private async handleBack(ctx: WizardContext, step?: string) {
    switch (step) {
      case BOOKING_STEPS.CHOOSE_DURATION:
        await this.showServiceSelection(ctx);
        break;
      case BOOKING_STEPS.SHOW_INFO:
        await this.showDurationSelection(ctx);
        break;
      case BOOKING_STEPS.CHOOSE_DATE:
        await this.showServiceInfo(ctx);
        break;
      case BOOKING_STEPS.CHOOSE_TIME:
        await this.showAvailableDates(ctx);
        break;
      default:
        await this.showServiceSelection(ctx);
    }
  }

  /**
   * Обробка текстових повідомлень
   */
  @On('text')
  async onMessage(@Ctx() ctx: WizardContext) {
    if (!('text' in ctx.message!)) return;

    const text = ctx.message.text;
    const step = ctx.session.booking?.step;

    // Введення імені
    if (step === BOOKING_STEPS.ENTER_NAME) {
      ctx.session.booking!.name = text;
      ctx.session.booking!.step = BOOKING_STEPS.ENTER_PHONE;
      await ctx.reply(MESSAGES.ENTER_PHONE);
      return;
    }

    // Введення телефону
    if (step === BOOKING_STEPS.ENTER_PHONE) {
      ctx.session.booking!.phone = text;
      ctx.session.booking!.step = BOOKING_STEPS.CONFIRM;
      await this.showConfirmation(ctx);
      return;
    }
  }

  /**
   * Показати підтвердження
   */
  private async showConfirmation(ctx: WizardContext) {
    const { serviceType, duration, date, time, name, phone } =
      ctx.session.booking!;
    const formattedDate = dayjs(date).format('DD.MM.YYYY (dddd)');
    const info = SERVICE_INFO[serviceType! as keyof typeof SERVICE_INFO];

    const message = `✅ Підтвердіть запис:

🏥 Послуга: ${info.name}
⏱️ Тривалість: ${duration} хв
💰 Вартість: ${info.prices[duration! as keyof typeof info.prices]}

📅 Дата: ${formattedDate}
⏰ Час: ${time}
👤 Ім'я: ${name}
📱 Телефон: ${phone}

Все вірно?`;

    await ctx.reply(message, confirmKeyboard());
  }

  /**
   * Створити запис
   */
  private async createAppointment(ctx: WizardContext) {
    try {
      const { serviceType, duration, date, time, googleEventId, name, phone } =
        ctx.session.booking!;
      const telegramId = ctx.from!.id.toString();

      // Формуємо дату та час
      const startTime = dayjs(`${date} ${time}`, 'YYYY-MM-DD HH:mm').toDate();
      console.log('startTime', startTime);
      console.log('time', time);
      const info = SERVICE_INFO[serviceType! as keyof typeof SERVICE_INFO];
      const notes = `Тип послуги: ${info.name}, Тривалість: ${duration} хв, Вартість: ${info.prices[duration! as keyof typeof info.prices]}`;

      const result = await this.telegramService.createAppointment({
        telegramId,
        clientName: name!,
        clientPhone: phone!,
        startTime,
        googleEventId: googleEventId as string,
        colorId: STATUS_COLOR_MAP.PENDING,
        notes,
      });

      if (result.success) {
        const formattedDate = dayjs(date).format('DD.MM.YYYY (dddd)');
        const successMessage = `✅ Ваш запис успішно створено!

🏥 Послуга: ${info.name}
📅 Дата: ${formattedDate}
⏰ Час: ${time}
💰 Вартість: ${info.prices[duration! as keyof typeof info.prices]}

Ваш запис очікує підтвердження від спеціаліста. Ми повідомимо вас про статус запису.`;

        await ctx.reply(successMessage, mainMenuKeyboard());
      } else {
        await ctx.reply(
          `${MESSAGES.ERROR}\n\nПричина: ${result.error}`,
          mainMenuKeyboard(),
        );
      }

      // Очищаємо дані сесії
      ctx.session.booking = {};
      await ctx.scene.leave();
    } catch (error) {
      this.logger.error('Error creating appointment:', error);
      await ctx.reply(MESSAGES.ERROR, mainMenuKeyboard());
      await ctx.scene.leave();
    }
  }
}
