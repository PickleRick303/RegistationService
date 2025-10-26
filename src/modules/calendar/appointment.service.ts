import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Cron, CronExpression } from '@nestjs/schedule';
import { Model } from 'mongoose';
import { Appointment, AppointmentStatus } from './appointment.schema';
import { CalendarService } from './calendar.service';
import { CreateAppointmentDto } from './dto';
import {
  DEFAULT_SESSION_DURATION,
  ALLOWED_STATUS_TRANSITIONS,
  STATUS_COLOR_MAP,
} from './calendar.constants';

@Injectable()
export class AppointmentService {
  private readonly logger = new Logger(AppointmentService.name);

  constructor(
    @InjectModel(Appointment.name)
    private appointmentModel: Model<Appointment>,
    private readonly calendarService: CalendarService,
  ) {}

  /**
   * Створити новий запис на прийом
   */
  async createAppointment(
    createDto: CreateAppointmentDto,
  ): Promise<Appointment> {
    try {
      // Розраховуємо час завершення
      const startTime = new Date(createDto.startTime);
      const endTime = new Date(
        startTime.getTime() + DEFAULT_SESSION_DURATION * 60 * 1000,
      );

      // Перевіряємо чи сеанс вільний
      const existingAppointment = await this.appointmentModel.findOne({
        $or: [
          { startTime: { $lt: endTime }, endTime: { $gt: startTime } }, // Перетин часів
        ],
      });

      if (existingAppointment) {
        throw new Error('This time slot is already booked');
      }

      // Створюємо события в Google Calendar
      const appointment = new this.appointmentModel({
        ...createDto,
        startTime,
        endTime,
        status: AppointmentStatus.PENDING,
        lastUpdatedBy: 'bot',
      });

      // Зберігаємо в Google Calendar
      const googleEventId =
        await this.calendarService.createAppointmentEvent(appointment);
      appointment.googleEventId = googleEventId;

      // Зберігаємо в MongoDB
      await appointment.save();

      this.logger.log(`Appointment created: ${appointment._id?.toString()}`);
      return appointment;
    } catch (error) {
      this.logger.error('Error creating appointment:', error.message);
      throw error;
    }
  }

  /**
   * Отримати запис за ID
   */
  async getAppointmentById(id: string): Promise<Appointment> {
    try {
      const appointment = await this.appointmentModel.findById(id);
      if (!appointment) {
        throw new Error('Appointment not found');
      }
      return appointment;
    } catch (error) {
      this.logger.error(`Error getting appointment ${id}:`, error.message);
      throw error;
    }
  }

  /**
   * Отримати записи клієнта
   */
  async getAppointmentsByTelegramId(
    telegramId: string,
  ): Promise<Appointment[]> {
    try {
      return await this.appointmentModel
        .find({ telegramId })
        .sort({ startTime: 1 });
    } catch (error) {
      this.logger.error(
        `Error getting appointments for telegramId ${telegramId}:`,
        error.message,
      );
      throw error;
    }
  }

  /**
   * Отримати записи на конкретну дату
   */
  async getAppointmentsByDate(date: Date): Promise<Appointment[]> {
    try {
      const startOfDay = new Date(date);
      startOfDay.setHours(0, 0, 0, 0);

      const endOfDay = new Date(date);
      endOfDay.setHours(23, 59, 59, 999);

      return await this.appointmentModel
        .find({
          startTime: { $gte: startOfDay, $lte: endOfDay },
        })
        .sort({ startTime: 1 });
    } catch (error) {
      this.logger.error(
        `Error getting appointments for date ${date.toISOString()}:`,
        error.message,
      );
      throw error;
    }
  }

  /**
   * Отримати записи з конкретним статусом
   */
  async getAppointmentsByStatus(
    status: AppointmentStatus,
  ): Promise<Appointment[]> {
    try {
      return await this.appointmentModel
        .find({ status })
        .sort({ startTime: 1 });
    } catch (error) {
      this.logger.error(
        `Error getting appointments with status ${status}:`,
        error.message,
      );
      throw error;
    }
  }

  /**
   * Оновити статус запису
   */
  async updateAppointmentStatus(
    id: string,
    newStatus: AppointmentStatus,
    reason?: string,
  ): Promise<Appointment> {
    try {
      const appointment = await this.appointmentModel.findById(id);

      if (!appointment) {
        throw new Error('Appointment not found');
      }

      const currentStatus = appointment.status;

      // Перевіряємо дозволен перехід
      const allowedTransitions =
        (ALLOWED_STATUS_TRANSITIONS[currentStatus] as AppointmentStatus[]) ||
        [];
      if (!allowedTransitions.includes(newStatus)) {
        throw new Error(
          `Cannot transition from ${currentStatus} to ${newStatus}. Allowed: ${allowedTransitions.join(', ')}`,
        );
      }

      // Оновлюємо статус
      appointment.status = newStatus;
      appointment.lastUpdatedBy = 'specialist';

      if (reason && newStatus === AppointmentStatus.REJECTED) {
        appointment.rejectionReason = reason;
      }

      // Оновлюємо в Google Calendar
      await this.calendarService.updateAppointmentColor(
        appointment.googleEventId,
        STATUS_COLOR_MAP[newStatus],
      );

      // Зберігаємо в MongoDB
      await appointment.save();

      this.logger.log(
        `Appointment ${id} status updated: ${currentStatus} → ${newStatus}`,
      );
      return appointment;
    } catch (error) {
      this.logger.error(`Error updating appointment status:`, error.message);
      throw error;
    }
  }

  /**
   * Видалити запис
   */
  async deleteAppointment(id: string): Promise<void> {
    try {
      const appointment = await this.appointmentModel.findById(id);

      if (!appointment) {
        throw new Error('Appointment not found');
      }

      // Видаляємо з Google Calendar
      await this.calendarService.deleteAppointmentEvent(
        appointment.googleEventId,
      );

      // Видаляємо з MongoDB
      await this.appointmentModel.findByIdAndDelete(id);

      this.logger.log(`Appointment ${id} deleted`);
    } catch (error) {
      this.logger.error(`Error deleting appointment:`, error.message);
      throw error;
    }
  }

  /**
   * Синхронізувати записи з Google Calendar
   * Запускається автоматично кожні 5 хвилин за допомогою cron
   */
  @Cron(CronExpression.EVERY_5_MINUTES)
  async syncCalendar(): Promise<void> {
    try {
      console.log('syncCalendar');
      const appointments = await this.appointmentModel.find();
      await this.calendarService.syncAppointmentsFromCalendar(appointments);
      this.logger.log('Calendar sync completed');
    } catch (error) {
      this.logger.error('Error syncing calendar:', error.message);
      // Не пробрасуємо помилку, щоб cron продовжував працювати
    }
  }
}
