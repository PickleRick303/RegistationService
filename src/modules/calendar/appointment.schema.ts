import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

export enum AppointmentStatus {
  AVAILABLE = 'AVAILABLE', // Доступно до запису
  PENDING = 'PENDING', // На розгляді
  CONFIRMED = 'CONFIRMED', // Записано
  REJECTED = 'REJECTED', // Відхилено
  COMPLETED = 'COMPLETED', // Відбувся
  NO_SHOW = 'NO_SHOW', // Не прийшов
}

@Schema({ timestamps: true })
export class Appointment extends Document {
  @Prop({ required: true })
  telegramId: string; // ID клієнта в Telegram
  @Prop({ required: true })
  colorId: string; // Колір события в Google Calendar
  @Prop()
  previousColorId: string; // Попередній колір события в Google Calendar
  @Prop()
  clientName: string; // Ім'я клієнта (опціонально)

  @Prop()
  clientPhone: string; // Номер телефону (опціонально)

  @Prop()
  clientEmail: string; // Email (опціонально)

  @Prop({ required: true })
  startTime: Date; // Час початку прийому

  @Prop({ required: true })
  endTime: Date; // Час завершення прийому

  @Prop({ required: true })
  googleEventId: string; // ID события в Google Calendar

  @Prop({
    type: String,
    enum: AppointmentStatus,
    default: AppointmentStatus.PENDING,
  })
  status: AppointmentStatus; // Статус прийому

  @Prop()
  notes: string; // Замітки (від клієнта або фахівця)

  @Prop()
  rejectionReason: string; // Причина відхилення (якщо REJECTED)

  @Prop()
  lastUpdatedBy: string; // Хто востаннє оновив (бот, фахівець, система)

  @Prop()
  googleCalendarColor: string; // Колір события в Google Calendar

  @Prop({ default: false })
  reminderSent: boolean; // Чи було надіслано нагадування
}

export const AppointmentSchema = SchemaFactory.createForClass(Appointment);
