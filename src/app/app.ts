import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { TodoTableComponent } from './features/todo-table/todo-table.component';
import { TodoKanbanComponent } from './features/todo-kanban/todo-kanban.component';

@Component({
  selector: 'app-root',
  imports: [CommonModule, TodoTableComponent, TodoKanbanComponent],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App {
  protected readonly title = signal('dynamic-todo');
  currentView = signal<'table' | 'kanban'>('table');

  switchToTable() {
    this.currentView.set('table');
  }

  switchToKanban() {
    this.currentView.set('kanban');
  }
}
