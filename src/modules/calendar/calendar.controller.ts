import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Param,
  Body,
  Query,
  Logger,
} from '@nestjs/common';
import { CalendarService } from './calendar.service';
import { AppointmentService } from './appointment.service';
import { CreateAppointmentDto, UpdateAppointmentStatusDto } from './dto';

@Controller('calendar')
export class CalendarController {
  private readonly logger = new Logger(CalendarController.name);

  constructor(
    private readonly calendarService: CalendarService,
    private readonly appointmentService: AppointmentService,
  ) {}

  /**
   * Отримати вільні сеанси на конкретну дату
   * GET /calendar/available-sessions?date=2024-01-15
   */
  @Get('available-sessions')
  async getAvailableSessions(@Query('date') dateStr: string) {
    try {
      const date = new Date(dateStr);
      if (isNaN(date.getTime())) {
        return { error: 'Invalid date format. Use YYYY-MM-DD' };
      }

      const sessions =
        await this.calendarService.getAvailableSessionsForDate(date);
      return {
        date: date.toISOString().split('T')[0],
        sessions: sessions.map((s) => ({
          start: s.start.toISOString(),
          end: s.end.toISOString(),
        })),
        count: sessions.length,
      };
    } catch (error) {
      this.logger.error('Error getting available sessions:', error.message);
      return { error: error.message };
    }
  }

  /**
   * Отримати вільні слоти на конкретну дату (без розбиття на сеанси)
   * GET /calendar/free-slots?date=2024-01-15
   */
  @Get('free-slots')
  async getFreeSlots(@Query('date') dateStr: string) {
    try {
      const date = new Date(dateStr);
      if (isNaN(date.getTime())) {
        return { error: 'Invalid date format. Use YYYY-MM-DD' };
      }

      const slots = await this.calendarService.getFreeSlotsForBooking(date);
      return {
        date: date.toISOString().split('T')[0],
        slots: slots.map((s) => ({
          start: s.start.toISOString(),
          end: s.end.toISOString(),
        })),
        count: slots.length,
      };
    } catch (error) {
      this.logger.error('Error getting free slots:', error.message);
      return { error: error.message };
    }
  }

  /**
   * Отримати вільні дати на наступні N днів
   * GET /calendar/available-dates?days=7
   */
  @Get('available-dates')
  async getAvailableDates(@Query('days') daysStr: string = '7') {
    try {
      const days = Math.min(Math.max(parseInt(daysStr) || 7, 1), 90); // мін 1, макс 90
      const availableDates = [] as any[];

      for (let i = 0; i < days; i++) {
        const date = new Date();
        date.setDate(date.getDate() + i);
        date.setHours(0, 0, 0, 0);

        const sessions =
          await this.calendarService.getAvailableSessionsForDate(date);
        if (sessions.length > 0) {
          availableDates.push({
            date: date.toISOString().split('T')[0],
            availableSessions: sessions.length,
          });
        }
      }

      return {
        days,
        availableDates,
      };
    } catch (error) {
      this.logger.error('Error getting available dates:', error.message);
      return { error: error.message };
    }
  }

  /**
   * Створити запис на прийом
   * POST /calendar/appointments
   */
  @Post('appointments')
  async createAppointment(@Body() createDto: CreateAppointmentDto) {
    try {
      const appointment =
        await this.appointmentService.createAppointment(createDto);
      return {
        success: true,
        appointment,
      };
    } catch (error) {
      this.logger.error('Error creating appointment:', error.message);
      return { error: error.message };
    }
  }

  /**
   * Отримати запис за ID
   * GET /calendar/appointments/:id
   */
  @Get('appointments/:id')
  async getAppointment(@Param('id') id: string) {
    try {
      const appointment = await this.appointmentService.getAppointmentById(id);
      if (!appointment) {
        return { error: 'Appointment not found' };
      }
      return appointment;
    } catch (error) {
      this.logger.error('Error getting appointment:', error.message);
      return { error: error.message };
    }
  }

  /**
   * Отримати записи клієнта
   * GET /calendar/appointments/client/:telegramId
   */
  @Get('appointments/client/:telegramId')
  async getClientAppointments(@Param('telegramId') telegramId: string) {
    try {
      const appointments =
        await this.appointmentService.getAppointmentsByTelegramId(telegramId);
      return {
        client: telegramId,
        appointments,
        count: appointments.length,
      };
    } catch (error) {
      this.logger.error('Error getting client appointments:', error.message);
      return { error: error.message };
    }
  }

  /**
   * Оновити статус запису
   * PUT /calendar/appointments/:id/status
   */
  @Put('appointments/:id/status')
  async updateAppointmentStatus(
    @Param('id') id: string,
    @Body() updateDto: UpdateAppointmentStatusDto,
  ) {
    try {
      const appointment = await this.appointmentService.updateAppointmentStatus(
        id,
        updateDto.status,
        updateDto.reason,
      );
      return {
        success: true,
        appointment,
      };
    } catch (error) {
      this.logger.error('Error updating appointment status:', error.message);
      return { error: error.message };
    }
  }

  /**
   * Видалити запис
   * DELETE /calendar/appointments/:id
   */
  @Delete('appointments/:id')
  async deleteAppointment(@Param('id') id: string) {
    try {
      await this.appointmentService.deleteAppointment(id);
      return { success: true };
    } catch (error) {
      this.logger.error('Error deleting appointment:', error.message);
      return { error: error.message };
    }
  }

  /**
   * Синхронізувати календар з БД
   * POST /calendar/sync
   */
  @Post('sync')
  async syncCalendar() {
    try {
      await this.appointmentService.syncCalendar();
      return { success: true, message: 'Sync completed' };
    } catch (error) {
      this.logger.error('Error syncing calendar:', error.message);
      return { error: error.message };
    }
  }
}
