import { Injectable, Logger } from '@nestjs/common';
import { Context } from 'telegraf';

export interface SessionData {
  booking?: {
    date?: string;
    time?: string;
    name?: string;
    phone?: string;
    step?: string;
  };
  __scenes?: any;
}

export interface SessionContext extends Context {
  session?: SessionData;
}

/**
 * Middleware для логування запитів
 */
@Injectable()
export class LoggerMiddleware {
  private readonly logger = new Logger('TelegramBot');

  use() {
    return async (ctx: SessionContext, next: () => Promise<void>) => {
      const start = Date.now();
      const updateType = ctx.updateType;
      const userId = ctx.from?.id;
      const username = ctx.from?.username || ctx.from?.first_name || 'Unknown';

      this.logger.log(`📨 [${updateType}] from ${username} (${userId})`);

      await next();

      const duration = Date.now() - start;
      this.logger.log(`✅ Request completed in ${duration}ms`);
    };
  }
}

/**
 * Middleware для обробки помилок
 */
@Injectable()
export class ErrorMiddleware {
  private readonly logger = new Logger('TelegramBot');

  use() {
    return async (ctx: SessionContext, next: () => Promise<void>) => {
      try {
        await next();
      } catch (error: any) {
        this.logger.error(
          `Error processing update: ${error.message}`,
          error.stack,
        );

        try {
          await ctx.reply(
            '❌ Виникла помилка при обробці вашого запиту. Спробуйте ще раз або зверніться до адміністратора.',
          );
        } catch (replyError: any) {
          this.logger.error(
            `Error sending error message: ${replyError.message}`,
          );
        }
      }
    };
  }
}
