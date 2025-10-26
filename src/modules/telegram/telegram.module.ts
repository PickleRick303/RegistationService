import { Module } from '@nestjs/common';
import { TelegrafModule } from 'nestjs-telegraf';
import { TelegramUpdate } from './telegram.update';
import { TelegramService } from './telegram.service';
import { BookingEEGScene } from './scenes/eeg';
import { CalendarModule } from '../calendar/calendar.module';
import { session } from 'telegraf';

@Module({
  imports: [
    TelegrafModule.forRootAsync({
      useFactory: () => ({
        token: process.env.TELEGRAM_BOT_TOKEN || '',
        middlewares: [session()],
        include: [TelegramModule],
      }),
    }),
    CalendarModule,
  ],
  providers: [TelegramUpdate, TelegramService, BookingEEGScene],
  exports: [TelegramService],
})
export class TelegramModule {}
