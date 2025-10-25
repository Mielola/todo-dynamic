import {
  Component, Input, forwardRef, ViewChild, TemplateRef,
  ElementRef, ViewContainerRef, OnDestroy
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { Overlay, OverlayRef } from '@angular/cdk/overlay';
import { TemplatePortal } from '@angular/cdk/portal';

@Component({
  selector: 'app-custom-multiselect',
  standalone: true,
  imports: [CommonModule],
  providers: [{
    provide: NG_VALUE_ACCESSOR,
    useExisting: forwardRef(() => CustomMultiselectComponent),
    multi: true
  }],
  templateUrl: './custom-multiselect.component.html'
})
export class CustomMultiselectComponent implements ControlValueAccessor, OnDestroy {
  @Input() options: any[] = [];
  @Input() optionLabel = 'label';
  @Input() optionValue = 'value';
  @Input() placeholder = 'Select people';
  @Input() width = 'w-full';

  @ViewChild('dropdownTemplate') dropdownTemplate!: TemplateRef<any>;
  overlayRef!: OverlayRef | null;
  isOpen = false;

  selectedValues: any[] = [];

  private onChange = (_: any) => { };
  private onTouched = () => { };

  constructor(
    private overlay: Overlay,
    private elementRef: ElementRef,
    private viewContainerRef: ViewContainerRef
  ) { }

  toggleDropdown() {
    this.isOpen ? this.closeDropdown() : this.openDropdown();
  }

  openDropdown() {
    const trigger = this.elementRef.nativeElement.querySelector('#multi-select');
    const positionStrategy = this.overlay
      .position()
      .flexibleConnectedTo(trigger)
      .withPositions([{ originX: 'start', originY: 'bottom', overlayX: 'start', overlayY: 'top' }]);

    this.overlayRef = this.overlay.create({
      positionStrategy,
      scrollStrategy: this.overlay.scrollStrategies.close(),
      hasBackdrop: true,
      backdropClass: 'cdk-overlay-transparent-backdrop',
      width: trigger.offsetWidth
    });

    const portal = new TemplatePortal(this.dropdownTemplate, this.viewContainerRef);
    this.overlayRef.attach(portal);
    this.overlayRef.backdropClick().subscribe(() => this.closeDropdown());
    this.isOpen = true;
  }

  closeDropdown() {
    if (this.overlayRef) {
      this.overlayRef.detach();
      this.overlayRef.dispose();
      this.overlayRef = null;
    }
    this.isOpen = false;
  }

  isSelected(option: any): boolean {
    return this.selectedValues.some(v => v === option[this.optionValue]);
  }

  toggleSelection(option: any) {
    const value = option[this.optionValue];
    const exists = this.selectedValues.includes(value);
    this.selectedValues = exists
      ? this.selectedValues.filter(v => v !== value)
      : [...this.selectedValues, value];

    this.onChange(this.selectedValues);
    this.onTouched();
  }

  get selectedLabels(): string[] {
    return this.options
      .filter(opt => this.selectedValues.includes(opt[this.optionValue]))
      .map(opt => opt[this.optionLabel]);
  }

  writeValue(values: any[]): void {
    this.selectedValues = values || [];
  }

  registerOnChange(fn: any): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: any): void {
    this.onTouched = fn;
  }

  ngOnDestroy() {
    this.closeDropdown();
  }
}
