import { Injectable, Logger } from '@nestjs/common';
import { Ctx, Start, Help, Command, On, Update } from 'nestjs-telegraf';
import { Context } from 'telegraf';
import { TelegramService } from './telegram.service';
import { MESSAGES, BUTTONS, TELEGRAM_SCENES } from './telegram.constants';
import {
  mainMenuKeyboard,
  appointmentKeyboard,
} from './keyboards/keyboards.helper';
import dayjs from 'dayjs';
import 'dayjs/locale/uk';

dayjs.locale('uk');

interface SessionContext extends Context {
  session: any;
  scene: any;
}

@Injectable()
@Update()
export class TelegramUpdate {
  private readonly logger = new Logger(TelegramUpdate.name);

  constructor(private readonly telegramService: TelegramService) {}

  /**
   * Команда /start
   */
  @Start()
  async onStart(@Ctx() ctx: SessionContext) {
    const firstName = ctx.from?.first_name || 'Користувач';
    await ctx.reply(
      `👋 Привіт, ${firstName}!\n\n${MESSAGES.WELCOME}`,
      mainMenuKeyboard(),
    );
  }

  /**
   * Команда /help
   */
  @Help()
  async onHelp(@Ctx() ctx: SessionContext) {
    await ctx.reply(MESSAGES.INFO, mainMenuKeyboard());
  }

  /**
   * Команда для запису
   */
  @Command('book')
  async onBookCommand(@Ctx() ctx: SessionContext) {
    await ctx.scene.enter(TELEGRAM_SCENES.BOOKING_EEG);
  }

  /**
   * Команда для перегляду записів
   */
  @Command('appointments')
  async onAppointmentsCommand(@Ctx() ctx: SessionContext) {
    await this.showMyAppointments(ctx);
  }

  /**
   * Обробка текстових повідомлень
   */
  @On('text')
  async onText(@Ctx() ctx: SessionContext) {
    if (!ctx.message || !('text' in ctx.message)) return;

    const text = ctx.message.text;

    // Записатися на ЕЕГ
    if (text === BUTTONS.BOOK_EEG) {
      await ctx.scene.enter(TELEGRAM_SCENES.BOOKING_EEG);
      return;
    }

    // Мої записи
    if (text === BUTTONS.MY_APPOINTMENTS) {
      await this.showMyAppointments(ctx);
      return;
    }

    // Інформація
    if (text === BUTTONS.INFO) {
      await ctx.reply(MESSAGES.INFO, mainMenuKeyboard());
      return;
    }

    // За замовчуванням показуємо головне меню
    await ctx.reply('Оберіть дію з меню нижче:', mainMenuKeyboard());
  }

  /**
   * Обробка callback query
   */
  @On('callback_query')
  async onCallbackQuery(@Ctx() ctx: SessionContext) {
    if (!('data' in ctx.callbackQuery!)) return;

    const callbackData = ctx.callbackQuery.data;

    // Скасування запису
    if (callbackData.startsWith('cancel_apt_')) {
      const appointmentId = callbackData.replace('cancel_apt_', '');
      await this.cancelAppointment(ctx, appointmentId);
      return;
    }

    await ctx.answerCbQuery();
  }

  /**
   * Показати записи користувача
   */
  private async showMyAppointments(ctx: SessionContext) {
    try {
      const telegramId = ctx.from!.id.toString();
      const appointments =
        await this.telegramService.getUserAppointments(telegramId);

      if (appointments.length === 0) {
        await ctx.reply(MESSAGES.NO_APPOINTMENTS, mainMenuKeyboard());
        return;
      }

      let message = `${MESSAGES.MY_APPOINTMENTS}\n\n`;

      for (const apt of appointments) {
        const date = dayjs(apt.startTime).format('DD.MM.YYYY (dddd)');
        const time = dayjs(apt.startTime).format('HH:mm');
        const status = this.getStatusEmoji(apt.status);

        message += `${status} ${date} о ${time}\n`;
        message += `Статус: ${this.getStatusText(apt.status)}\n\n`;
      }

      await ctx.reply(message, mainMenuKeyboard());

      // Показуємо кнопки для скасування
      for (const apt of appointments) {
        const date = dayjs(apt.startTime).format('DD.MM.YYYY');
        const time = dayjs(apt.startTime).format('HH:mm');

        await ctx.reply(
          `📅 ${date} о ${time}`,
          appointmentKeyboard(apt._id?.toString() || ''),
        );
      }
    } catch (error) {
      this.logger.error('Error showing appointments:', error);
      await ctx.reply(MESSAGES.ERROR, mainMenuKeyboard());
    }
  }

  /**
   * Скасувати запис
   */
  private async cancelAppointment(ctx: SessionContext, appointmentId: string) {
    try {
      const success =
        await this.telegramService.cancelAppointment(appointmentId);

      if (success) {
        await ctx.answerCbQuery('✅ Запис скасовано');
        await ctx.reply('✅ Ваш запис успішно скасовано.', mainMenuKeyboard());
      } else {
        await ctx.answerCbQuery('❌ Помилка');
        await ctx.reply(MESSAGES.ERROR, mainMenuKeyboard());
      }
    } catch (error) {
      this.logger.error('Error canceling appointment:', error);
      await ctx.answerCbQuery('❌ Помилка');
      await ctx.reply(MESSAGES.ERROR, mainMenuKeyboard());
    }
  }

  /**
   * Отримати емодзі статусу
   */
  private getStatusEmoji(status: string): string {
    const emojiMap: Record<string, string> = {
      PENDING: '🟡',
      CONFIRMED: '🟢',
      REJECTED: '🔴',
      COMPLETED: '✅',
      NO_SHOW: '⭕',
    };
    return emojiMap[status] || '⚪';
  }

  /**
   * Отримати текст статусу
   */
  private getStatusText(status: string): string {
    const textMap: Record<string, string> = {
      PENDING: 'На розгляді',
      CONFIRMED: 'Підтверджено',
      REJECTED: 'Відхилено',
      COMPLETED: 'Завершено',
      NO_SHOW: "Не з'явився",
    };
    return textMap[status] || status;
  }
}
