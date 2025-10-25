import {
  Component,
  ElementRef,
  EventEmitter,
  Input,
  OnDestroy,
  Output,
  TemplateRef,
  ViewChild,
  ViewContainerRef,
  forwardRef,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { Overlay, OverlayRef } from '@angular/cdk/overlay';
import { TemplatePortal } from '@angular/cdk/portal';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

@Component({
  selector: 'app-datepicker',
  standalone: true,
  imports: [CommonModule],
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => DatepickerComponent),
      multi: true,
    },
  ],
  templateUrl: './date-picker.component.html',
  styleUrls: ['./date-picker.component.css'],
})
export class DatepickerComponent implements ControlValueAccessor, OnDestroy {
  @Input() placeholder: string = 'Select date';
  @Output() dateSelected = new EventEmitter<string>();

  @ViewChild('calendarTemplate') calendarTemplate!: TemplateRef<any>;
  private overlayRef?: OverlayRef;

  isOpen = false;
  selectedDate: Date | null = null;
  displayMonth = new Date();

  viewMode: 'day' | 'month' | 'year' = 'day';
  months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  yearRangeStart = new Date().getFullYear() - 6;

  private onChange = (value: any) => { };
  private onTouched = () => { };

  constructor(
    private overlay: Overlay,
    private elementRef: ElementRef,
    private viewContainerRef: ViewContainerRef
  ) { }

  toggleCalendar() {
    if (this.isOpen) {
      this.close();
      return;
    }

    const trigger = this.elementRef.nativeElement.querySelector('#date-picker');
    const positionStrategy = this.overlay
      .position()
      .flexibleConnectedTo(trigger)
      .withPositions([
        { originX: 'start', originY: 'bottom', overlayX: 'start', overlayY: 'top' },
      ])
      .withFlexibleDimensions(false)
      .withPush(false);

    this.overlayRef = this.overlay.create({
      hasBackdrop: true,
      backdropClass: 'cdk-overlay-transparent-backdrop',
      positionStrategy,
      width: trigger.offsetWidth,
    });

    const portal = new TemplatePortal(this.calendarTemplate, this.viewContainerRef);
    this.overlayRef.attach(portal);

    this.overlayRef.backdropClick().subscribe(() => this.close());
    this.isOpen = true;
  }

  selectDate(date: Date) {
    this.selectedDate = date;
    const formattedDate = this.formatDate(date);
    this.onChange(formattedDate);
    this.onTouched();
    this.dateSelected.emit(formattedDate);
    this.close();
  }

  getYearRange(): number[] {
    return Array.from({ length: 12 }, (_, i) => this.yearRangeStart + i);
  }

  prevYearRange() {
    this.yearRangeStart -= 12;
  }

  nextYearRange() {
    this.yearRangeStart += 12;
  }

  selectMonth(month: string) {
    const monthIndex = this.months.indexOf(month);
    this.displayMonth.setMonth(monthIndex);
    this.viewMode = 'day';
  }

  selectYear(year: number) {
    this.displayMonth.setFullYear(year);
    this.viewMode = 'month';
  }

  formatDate(date: Date): string {
    const yyyy = date.getFullYear();
    const mm = ('0' + (date.getMonth() + 1)).slice(-2);
    const dd = ('0' + date.getDate()).slice(-2);
    return `${yyyy}-${mm}-${dd}`;
  }

  getDatesInMonth(): Date[] {
    const year = this.displayMonth.getFullYear();
    const month = this.displayMonth.getMonth();
    const firstDay = new Date(year, month, 1);
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    const dates: Date[] = [];
    for (let i = 1; i <= daysInMonth; i++) {
      dates.push(new Date(year, month, i));
    }
    return dates;
  }

  toggleViewMode() {
    if (this.viewMode === 'day') this.viewMode = 'month';
    else if (this.viewMode === 'month') this.viewMode = 'year';
    else this.viewMode = 'day';
  }

  prevMonth() {
    this.displayMonth = new Date(
      this.displayMonth.getFullYear(),
      this.displayMonth.getMonth() - 1
    );
  }

  nextMonth() {
    this.displayMonth = new Date(
      this.displayMonth.getFullYear(),
      this.displayMonth.getMonth() + 1
    );
  }

  close() {
    if (this.overlayRef) {
      this.overlayRef.detach();
      this.overlayRef.dispose();
      this.overlayRef = undefined;
    }
    this.isOpen = false;
  }

  writeValue(value: string): void {
    if (value) {
      this.selectedDate = new Date(value);
      this.displayMonth = new Date(value);
    } else {
      this.selectedDate = null;
    }
  }

  registerOnChange(fn: any): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: any): void {
    this.onTouched = fn;
  }

  ngOnDestroy() {
    this.close();
  }

  get displayText() {
    return this.selectedDate ? this.formatDate(this.selectedDate) : this.placeholder;
  }
}