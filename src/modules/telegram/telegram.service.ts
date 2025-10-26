import { Injectable, Logger } from '@nestjs/common';
import { CalendarService } from '../calendar/calendar.service';
import { AppointmentService } from '../calendar/appointment.service';
import { CreateAppointmentDto } from '../calendar/dto';
import dayjs from 'dayjs';

@Injectable()
export class TelegramService {
  private readonly logger = new Logger(TelegramService.name);

  constructor(
    private readonly calendarService: CalendarService,
    private readonly appointmentService: AppointmentService,
  ) {}

  /**
   * Отримати доступні дати на наступні N днів
   */
  async getAvailableDates(days: number = 14): Promise<string[]> {
    try {
      const availableDates: string[] = [];

      for (let i = 0; i < days; i++) {
        const date = new Date();
        date.setDate(date.getDate() + i);
        date.setHours(0, 0, 0, 0);
        console.log('search by date ', date.toISOString());
        const sessions =
          await this.calendarService.getAvailableSessionsForDate(date);
        if (sessions.length > 0) {
          availableDates.push(dayjs(date).format('YYYY-MM-DD'));
        }
      }

      return availableDates;
    } catch (error) {
      this.logger.error('Error getting available dates:', error.message);
      throw error;
    }
  }

  /**
   * Отримати доступні часові слоти на дату
   */
  async getAvailableTimeSlots(
    dateStr: string,
  ): Promise<{ label: string; googleEventId: string }[]> {
    try {
      const date = new Date(dateStr);
      const sessions =
        await this.calendarService.getAvailableSessionsForDate(date);

      return sessions.map((session) => ({
        label: dayjs(session.start).format('HH:mm'),
        googleEventId: session.googleEventId,
      }));
    } catch (error) {
      this.logger.error('Error getting available time slots:', error.message);
      throw error;
    }
  }

  /**
   * Створити запис на прийом
   */
  async createAppointment(
    dto: CreateAppointmentDto,
  ): Promise<{ success: boolean; appointmentId?: string; error?: string }> {
    try {
      console.log('createAppointment', dto);
      const appointment = await this.appointmentService.createAppointment(dto);
      // await this.calendarService.updateAppointmentColor(
      //   appointment.googleEventId,
      //   dto.colorId,
      // );
      return {
        success: true,
        appointmentId: appointment._id?.toString(),
      };
    } catch (error) {
      this.logger.error('Error creating appointment:', error.message);
      return {
        success: false,
        error: error.message,
      };
    }
  }

  /**
   * Отримати записи користувача
   */
  async getUserAppointments(telegramId: string) {
    try {
      const appointments =
        await this.appointmentService.getAppointmentsByTelegramId(telegramId);

      // Фільтруємо тільки майбутні записи
      const now = new Date();
      return appointments.filter((apt) => apt.startTime > now);
    } catch (error) {
      this.logger.error('Error getting user appointments:', error.message);
      return [];
    }
  }

  /**
   * Скасувати запис
   */
  async cancelAppointment(appointmentId: string): Promise<boolean> {
    try {
      await this.appointmentService.deleteAppointment(appointmentId);
      return true;
    } catch (error) {
      this.logger.error('Error canceling appointment:', error.message);
      return false;
    }
  }
}
