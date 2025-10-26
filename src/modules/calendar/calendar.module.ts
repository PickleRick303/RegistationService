import { Module, OnModuleInit } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Appointment, AppointmentSchema } from './appointment.schema';
import { CalendarService } from './calendar.service';
import { AppointmentService } from './appointment.service';
import { CalendarController } from './calendar.controller';

@Module({
  imports: [
    MongooseModule.forFeature([
      {
        name: Appointment.name,
        schema: AppointmentSchema,
      },
    ]),
  ],
  controllers: [CalendarController],
  providers: [CalendarService, AppointmentService],
  exports: [CalendarService, AppointmentService], // Експортуємо для інших модулів
})
export class CalendarModule implements OnModuleInit {
  constructor(private readonly appointmentService: AppointmentService) {}

  /**
   * Запустити Polling при ініціалізації модуля
   */
  async onModuleInit() {
    await this.appointmentService.syncCalendar();
  }
}
