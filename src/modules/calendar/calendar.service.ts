import { Injectable, Logger } from '@nestjs/common';
import { google } from 'googleapis';
import * as fs from 'fs';
import * as path from 'path';
import dayjs from 'dayjs';
import { Appointment } from './appointment.schema';
import {
  STATUS_COLOR_MAP,
  EVENT_DESCRIPTION_TAGS,
  DEFAULT_SESSION_DURATION,
  AVAILABLE_COLORS,
  STATUS_BY_COLOR,
} from './calendar.constants';

interface TimeSlot {
  start: Date;
  end: Date;
  googleEventId: string;
}

interface AvailableSlot extends TimeSlot {
  googleEventId: string; // ID события AVAILABLE
}

@Injectable()
export class CalendarService {
  private readonly logger = new Logger(CalendarService.name);
  private calendar;
  private auth;
  private calendarId: string;

  constructor() {
    this.initializeGoogleCalendar();
  }

  /**
   * Ініціалізація Google Calendar API
   */
  private initializeGoogleCalendar() {
    try {
      const keyPath = path.join(
        process.cwd(),
        process.env.GOOGLE_SERVICE_ACCOUNT_KEY_PATH ||
          './service-account-key.json',
      );

      if (!fs.existsSync(keyPath)) {
        throw new Error(`Service account key not found at ${keyPath}`);
      }

      const keyFile = JSON.parse(fs.readFileSync(keyPath, 'utf-8'));

      this.auth = new google.auth.JWT({
        email: keyFile.client_email,
        key: keyFile.private_key,
        scopes: ['https://www.googleapis.com/auth/calendar'],
      });

      this.calendar = google.calendar({
        version: 'v3',
        auth: this.auth,
      });

      if (!process.env.GOOGLE_CALENDAR_ID) {
        throw new Error('Google Calendar ID is not set');
      }
      this.calendarId = process.env.GOOGLE_CALENDAR_ID;

      this.logger.log('Google Calendar API initialized successfully');
    } catch (error) {
      this.logger.error('Failed to initialize Google Calendar:', error.message);
      throw error;
    }
  }

  /**
   * Отримати усі события на дату (лише AVAILABLE статусу)
   */
  async getAvailableSlots(date: Date): Promise<AvailableSlot[]> {
    try {
      const startOfDay = new Date(date);
      startOfDay.setHours(0, 0, 0, 0);

      const endOfDay = new Date(date);
      endOfDay.setHours(23, 59, 59, 999);

      const response = await this.calendar.events.list({
        calendarId: this.calendarId,
        timeMin: startOfDay.toISOString(),
        timeMax: endOfDay.toISOString(),
        singleEvents: true,
        orderBy: 'startTime',
      });

      const events = (response.data.items as any[]) || [];

      // Фільтруємо лише события типу AVAILABLE
      return events
        .filter((event) => event.colorId === STATUS_COLOR_MAP.AVAILABLE)
        .map((event) => ({
          start: new Date(event.start.dateTime),
          end: new Date(event.end.dateTime),
          googleEventId: event.id,
        }));
    } catch (error) {
      this.logger.error(
        `Error getting available slots for ${date.toISOString()}:`,
        error.message,
      );
      throw error;
    }
  }

  /**
   * Отримати усі записи на конкретну дату (усіх статусів крім AVAILABLE)
   */
  async getBookedSlots(date: Date): Promise<TimeSlot[]> {
    try {
      const startOfDay = new Date(date);
      startOfDay.setHours(0, 0, 0, 0);

      const endOfDay = new Date(date);
      endOfDay.setHours(23, 59, 59, 999);

      const response = await this.calendar.events.list({
        calendarId: this.calendarId,
        timeMin: startOfDay.toISOString(),
        timeMax: endOfDay.toISOString(),
        singleEvents: true,
        orderBy: 'startTime',
      });

      const events = (response.data.items as any[]) || [];

      // Фільтруємо события, які НЕ типу AVAILABLE
      return events
        .filter((event) => !AVAILABLE_COLORS.includes(event.colorId))
        .map((event) => ({
          start: new Date(event.start.dateTime),
          end: new Date(event.end.dateTime),
          googleEventId: event.id,
        }));
    } catch (error) {
      this.logger.error(
        `Error getting booked slots for ${date.toISOString()}:`,
        error.message,
      );
      throw error;
    }
  }

  /**
   * Розрахувати вільні слоти для запису
   * = AVAILABLE діапазони мінус BOOKED слоти
   */
  async getFreeSlotsForBooking(date: Date): Promise<TimeSlot[]> {
    try {
      const availableSlots = await this.getAvailableSlots(date);
      const bookedSlots = await this.getBookedSlots(date);
      console.log('availableSlots', availableSlots);
      console.log('bookedSlots', bookedSlots);
      if (availableSlots.length === 0) {
        return [];
      }

      const freeSlots: TimeSlot[] = [];

      for (const available of availableSlots) {
        console.log('available', available);
        let currentStart = available.start;

        for (const booked of bookedSlots) {
          // Якщо BOOKED не перетинається з AVAILABLE, пропускаємо
          if (booked.end <= available.start || booked.start >= available.end) {
            continue;
          }

          // Якщо є вільний промiжок перед BOOKED
          if (currentStart < booked.start) {
            freeSlots.push({
              start: currentStart,
              end: booked.start,
              googleEventId: available.googleEventId,
            });
          }

          // Переходимо після BOOKED
          currentStart = booked.end;
        }

        // Додаємо оставшейся промiжок
        console.log('currentStart', currentStart);
        console.log('available.end', available.end);
        console.log(
          'isBefore',
          dayjs(currentStart).isBefore(dayjs(available.end)),
        );

        if (dayjs(currentStart).isBefore(dayjs(available.end))) {
          freeSlots.push({
            start: currentStart,
            end: available.end,
            googleEventId: available.googleEventId,
          });
        }
      }
      console.log('freeSlots', freeSlots);
      return freeSlots.sort((a, b) => a.start.getTime() - b.start.getTime());
    } catch (error) {
      this.logger.error(
        `Error calculating free slots for ${date.toISOString()}:`,
        error.message,
      );
      throw error;
    }
  }

  /**
   * Розбити вільні слоти на сеанси за DEFAULT_SESSION_DURATION
   */
  splitFreeSlotsIntoSessions(freeSlots: TimeSlot[]): TimeSlot[] {
    const sessionDuration = DEFAULT_SESSION_DURATION * 60 * 1000; // в мілісекундах
    const sessions: TimeSlot[] = [];

    for (const slot of freeSlots) {
      let currentStart = slot.start;

      while (currentStart.getTime() + sessionDuration <= slot.end.getTime()) {
        sessions.push({
          start: new Date(currentStart),
          end: new Date(currentStart.getTime() + sessionDuration),
          googleEventId: slot.googleEventId,
        });
        currentStart = new Date(currentStart.getTime() + sessionDuration);
      }
    }

    return sessions;
  }

  /**
   * Отримати вільні сеанси для запису на дату
   */
  async getAvailableSessionsForDate(date: Date): Promise<TimeSlot[]> {
    try {
      const freeSlots = await this.getFreeSlotsForBooking(date);
      return this.splitFreeSlotsIntoSessions(freeSlots);
    } catch (error) {
      this.logger.error(
        `Error getting available sessions for ${date.toISOString()}:`,
        error.message,
      );
      throw error;
    }
  }

  /**
   * Створити запис на прийом в Google Calendar
   */
  async createAppointmentEvent(appointment: Appointment): Promise<string> {
    try {
      const event = {
        summary: `Прийом: ${appointment.clientName || 'Клієнт'} (${appointment.telegramId})`,
        description: `${EVENT_DESCRIPTION_TAGS.PENDING}\nТелефон: ${appointment.clientPhone || 'N/A'}\nЗамітки: ${appointment.notes || 'N/A'}`,
        start: {
          dateTime: appointment.startTime.toISOString(),
          timeZone: process.env.TIMEZONE || 'Europe/Kyiv',
        },
        end: {
          dateTime: appointment.endTime.toISOString(),
          timeZone: process.env.TIMEZONE || 'Europe/Kyiv',
        },
        colorId: STATUS_COLOR_MAP.PENDING,
      };

      const response = await this.calendar.events.update({
        calendarId: this.calendarId,
        eventId: appointment.googleEventId,
        resource: event,
      });

      this.logger.log(`Appointment event created: ${response.data.id}`);
      return response.data.id as string;
    } catch (error) {
      this.logger.error('Error creating appointment event:', error.message);
      throw error;
    }
  }

  /**
   * Оновити статус события в Google Calendar
   */
  async updateAppointmentColor(
    googleEventId: string,
    colorId: string,
  ): Promise<void> {
    try {
      const event = await this.calendar.events.get({
        calendarId: this.calendarId,
        eventId: googleEventId,
      });

      const updatedEvent = {
        ...event.data,
        colorId: colorId,
      };

      await this.calendar.events.update({
        calendarId: this.calendarId,
        eventId: googleEventId,
        resource: updatedEvent,
      });

      this.logger.log(
        `Appointment event updated to ${colorId}: ${googleEventId}`,
      );
    } catch (error) {
      this.logger.error(`Error updating appointment color: ${error.message}`);
      throw error;
    }
  }

  /**
   * Видалити запис з Google Calendar
   */
  async deleteAppointmentEvent(googleEventId: string): Promise<void> {
    try {
      await this.calendar.events.delete({
        calendarId: this.calendarId,
        eventId: googleEventId,
      });

      this.logger.log(`Appointment event deleted: ${googleEventId}`);
    } catch (error) {
      this.logger.error(`Error deleting appointment event: ${error.message}`);
      throw error;
    }
  }

  /**
   * Синхронізувати события з Google Calendar з MongoDB
   * (Polling механізм)
   */
  async syncAppointmentsFromCalendar(
    appointments: Appointment[],
  ): Promise<void> {
    try {
      const WEEK_FROM_NOW = dayjs().add(7, 'days').toISOString();
      const WEEK_AGO = dayjs().subtract(1, 'week').toISOString();

      const response = await this.calendar.events.list({
        calendarId: this.calendarId,
        timeMin: WEEK_AGO,
        timeMax: WEEK_FROM_NOW,
        singleEvents: true,
        orderBy: 'startTime',
      });

      const calendarEvents = (response.data.items as any[]) || [];
      this.logger.log('calendarEvents', calendarEvents);
      this.logger.log('appointments', appointments);
      for (const event of calendarEvents) {
        // Пропускаємо события типу AVAILABLE
        if (!AVAILABLE_COLORS.includes(event.colorId)) {
          this.logger.log(`Event ${event.id} is not available`);
          continue;
        }
        if (event.colorId === STATUS_COLOR_MAP.AVAILABLE) {
          this.logger.log(`Event ${event.id} is available`);
          continue;
        }
        // Знаходимо відповідний запис в БД
        const appointment = appointments.find(
          (a) => a.googleEventId === event.id,
        );
        if (!appointment) {
          // logic when we don't find appointment in database
          this.logger.log(`Event ${event.id} is not found in database`);
          continue;
        }
        if (appointment.colorId !== event.colorId) {
          await this.updateAppointmentColor(event.id, event.colorId);
          this.logger.log(
            `update event eventId=${event.id} from status=${STATUS_BY_COLOR[event.colorId]} to status=${STATUS_BY_COLOR[appointment.colorId]}`,
          );
          // logic when we need to update appointment status
        }
      }

      this.logger.log('Calendar sync completed');
    } catch (error) {
      this.logger.error(
        'Error syncing appointments from calendar:',
        error.message,
      );
    }
  }
}
