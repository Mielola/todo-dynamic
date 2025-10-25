import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, OnInit } from '@angular/core';

@Component({
  selector: 'app-todo-developer-dropdown',
  standalone: true,
  imports: [
    CommonModule
  ],
  templateUrl: './todo-developer-dropdown.component.html',
  styleUrls: ['./todo-developer-dropdown.component.css']
})
export class TodoDeveloperDropdownComponent {
  @Input() developers: string[] = [];
  @Input() selectedDevelopers: string[] = [];
  @Input() toggle = new EventEmitter<string>();

  isSelected(dev: string) {
    return this.selectedDevelopers.includes(dev);
  }

  onToggle(dev: string, checked: boolean) {
    this.toggle.emit(dev);
  }
}
