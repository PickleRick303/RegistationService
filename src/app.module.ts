import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { ScheduleModule } from '@nestjs/schedule';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { CalendarService } from './modules/calendar/calendar.service';
import { AppointmentService } from './modules/calendar/appointment.service';
import {
  Appointment,
  AppointmentSchema,
} from './modules/calendar/appointment.schema';
import { CalendarModule } from './modules/calendar/calendar.module';
import { TelegramModule } from './modules/telegram/telegram.module';

@Module({
  imports: [
    // Підключення до MongoDB
    // Підключаємо MongoDB
    MongooseModule.forRootAsync({
      useFactory: () => {
        // Якщо вказана MONGODB_URI, використовуємо її (для MongoDB Atlas)
        if (process.env.MONGODB_URI) {
          return {
            uri: process.env.MONGODB_URI,
          };
        }

        // Інакше будуємо URI з окремих змінних
        const host = process.env.MONGODB_HOST || 'localhost';
        const port = process.env.MONGODB_PORT || 27017;

        const db = process.env.MONGODB_DB || '';
        const username = process.env.MONGODB_USERNAME;
        const password = process.env.MONGODB_PASSWORD;

        let uri = 'mongodb://';

        // Додаємо аутентифікацію, якщо користувач вказаний
        if (username && password) {
          uri += `${username}:${password}@`;
        }

        uri += `${host}:${port}/${db}`;

        console.log('uri', uri);

        return { uri };
      },
    }),
    // Реєстрація схеми Appointment
    MongooseModule.forFeature([
      { name: Appointment.name, schema: AppointmentSchema },
    ]),
    // Підключення cron scheduler
    ScheduleModule.forRoot(),
    CalendarModule,
    TelegramModule,
  ],
  controllers: [AppController],
  providers: [AppService, CalendarService, AppointmentService],
})
export class AppModule {}
