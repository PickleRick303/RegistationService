import { IsString, IsOptional, IsDate, IsEnum } from 'class-validator';
// add
import { AppointmentStatus } from '@/modules/calendar/appointment.schema';

export class CreateAppointmentDto {
  @IsString()
  telegramId: string; // ID клієнта в Telegram

  @IsString()
  colorId: string; // Колір события в Google Calendar

  @IsString()
  googleEventId: string; // ID события в Google Calendar

  @IsOptional()
  @IsString()
  clientName?: string; // Ім'я клієнта

  @IsOptional()
  @IsString()
  clientPhone?: string; // Номер телефону

  @IsOptional()
  @IsString()
  clientEmail?: string; // Email

  @IsDate()
  startTime: Date; // Час початку

  @IsOptional()
  @IsString()
  notes?: string; // Замітки
}

export class UpdateAppointmentStatusDto {
  @IsEnum(AppointmentStatus)
  status: AppointmentStatus; // Новий статус

  @IsOptional()
  @IsString()
  reason?: string; // Причина змін (для REJECTED)
}

export class UpdateAppointmentDto {
  @IsOptional()
  @IsString()
  clientName?: string;

  @IsOptional()
  @IsString()
  clientPhone?: string;

  @IsOptional()
  @IsString()
  clientEmail?: string;

  @IsOptional()
  @IsString()
  notes?: string;
}
