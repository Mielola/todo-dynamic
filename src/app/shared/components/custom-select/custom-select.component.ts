import { Component, Input, Output, EventEmitter, HostListener, forwardRef, OnDestroy, ViewChild, TemplateRef, ElementRef, ViewContainerRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { TemplatePortal } from '@angular/cdk/portal';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { Overlay, OverlayRef } from '@angular/cdk/overlay';

@Component({
  selector: 'app-custom-select',
  standalone: true,
  imports: [CommonModule],
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => CustomSelectComponent),
      multi: true
    }
  ],
  templateUrl: './custom-select.component.html',
})
export class CustomSelectComponent implements ControlValueAccessor, OnDestroy {
  @Input() options: any[] = [];
  @Input() optionLabel: string = 'label';
  @Input() optionValue: string = 'value';
  @Input() placeholder: string = 'Select option';
  @Input() width: string = 'w-full';

  @ViewChild('dropdownTemplate') dropdownTemplate!: TemplateRef<any>;
  overlayRef!: OverlayRef | null;

  selectedOption: any;
  isOpen = false;

  private onChange: any = () => { };
  private onTouched: any = () => { };

  constructor(
    private overlay: Overlay,
    private elementRef: ElementRef,
    private viewContainerRef: ViewContainerRef
  ) { }

  toggleDropdown() {
    if (this.isOpen) {
      this.closeDropdown();
      return;
    }

    const trigger = this.elementRef.nativeElement.querySelector('button');
    const triggerWidth = trigger.offsetWidth;

    const positionStrategy = this.overlay
      .position()
      .flexibleConnectedTo(this.elementRef)
      .withPositions([
        { originX: 'start', originY: 'bottom', overlayX: 'start', overlayY: 'top' },
      ])
      .withPush(true);

    this.overlayRef = this.overlay.create({
      positionStrategy,
      scrollStrategy: this.overlay.scrollStrategies.close(),
      hasBackdrop: true,
      backdropClass: 'cdk-overlay-transparent-backdrop',
      width: triggerWidth,
    });

    const portal = new TemplatePortal(this.dropdownTemplate, this.viewContainerRef);
    this.overlayRef.attach(portal);
    this.overlayRef.backdropClick().subscribe(() => this.closeDropdown());

    this.isOpen = true;
  }

  selectOption(option: any) {
    this.selectedOption = option;
    this.onChange(option[this.optionValue]);
    this.onTouched();
    this.closeDropdown();
  }

  closeDropdown() {
    if (this.overlayRef) {
      this.overlayRef.detach();
      this.overlayRef.dispose();
      this.overlayRef = null;
    }
    this.isOpen = false;
  }

  writeValue(value: any): void {
    this.selectedOption = this.options.find(
      opt => opt[this.optionValue] === value
    );
  }

  registerOnChange(fn: any): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: any): void {
    this.onTouched = fn;
  }

  @HostListener('document:keydown.escape', ['$event'])
  handleEscape(event: Event) {
    const keyboardEvent = event as KeyboardEvent;
    if (this.isOpen) this.closeDropdown();
  }

  ngOnDestroy() {
    this.closeDropdown();
  }

  get displayText(): string {
    return this.selectedOption
      ? this.selectedOption[this.optionLabel]
      : this.placeholder;
  }

}