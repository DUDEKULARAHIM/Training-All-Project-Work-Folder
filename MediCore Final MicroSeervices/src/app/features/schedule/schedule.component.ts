import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

import { AppointmentService } from '../../core/services/appointment.service';

@Component({
  selector: 'app-schedule',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './schedule.component.html'
})
export class ScheduleComponent {
  private appointmentSvc = inject(AppointmentService);

  scheduleDate  = signal('');
  selectedTimes = signal<string[]>([]);
  formLoading   = signal(false);
  success       = signal('');
  error         = signal('');

  readonly todayISO = new Date().toISOString().split('T')[0];

  // Full day: 07:00 → 21:00 in 30-minute steps (29 slots)
  readonly timeSlots: string[] = Array.from({ length: 29 }, (_, i) => {
    const totalMinutes = 7 * 60 + i * 30;
    const hours        = Math.floor(totalMinutes / 60);
    const minutes      = totalMinutes % 60;
    return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}`;
  });

  isSlotSelected(slot: string): boolean {
    return this.selectedTimes().includes(slot);
  }

  toggleSlot(slot: string): void {
    const current = this.selectedTimes();
    if (current.includes(slot)) {
      this.selectedTimes.set(current.filter(t => t !== slot));
    } else {
      this.selectedTimes.set([...current, slot]);
    }
  }

  clearSlots(): void {
    this.selectedTimes.set([]);
  }

  formatSlot(time: string): string {
    const [h, m] = time.split(':').map(Number);
    const period = h >= 12 ? 'PM' : 'AM';
    const hour   = h % 12 || 12;
    return `${hour}:${m.toString().padStart(2, '0')} ${period}`;
  }

  createSchedule(): void {
    const date  = this.scheduleDate();
    const times = this.selectedTimes();
    if (!date || times.length === 0) return;

    this.formLoading.set(true);
    this.error.set('');

    this.appointmentSvc.createSchedule({ date, timeSlots: times }).subscribe({
      next: () => {
        this.formLoading.set(false);
        this.success.set(`${times.length} slot${times.length > 1 ? 's' : ''} created successfully!`);
        this.scheduleDate.set('');
        this.selectedTimes.set([]);
        setTimeout(() => this.success.set(''), 3000);
      },
      error: err => {
        this.formLoading.set(false);
        const msg = err?.response?.data?.message ?? err?.response?.data?.title ?? err?.message ?? 'Failed to create slots.';
        this.error.set(msg);
      }
    });
  }
}
