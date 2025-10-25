import { Injectable } from '@angular/core';
import { Todo } from '../models/todo';

@Injectable({
  providedIn: 'root'
})
export class UtilityService {

  readonly statuses: { label: string, value: Todo['status'] }[] = [
    { label: 'Ready to start', value: 'Ready to start' },
    { label: 'In Progress', value: 'In Progress' },
    { label: 'Waiting for review', value: 'Waiting for review' },
    { label: 'Pending Deploy', value: 'Pending Deploy' },
    { label: 'Done', value: 'Done' },
    { label: 'Stuck', value: 'Stuck' },
  ];

  readonly priorities: { label: string, value: Todo['priority'] }[] = [
    { label: 'Best Effort', value: 'Best Effort' },
    { label: 'Low', value: 'Low' },
    { label: 'Medium', value: 'Medium' },
    { label: 'High', value: 'High' },
    { label: 'Critical', value: 'Critical' }
  ];

  readonly types: { label: string, value: Todo['type'] }[] = [
    { label: 'Feature Enhancements', value: 'Feature Enhancements' },
    { label: 'Bug', value: 'Bug' },
    { label: 'Other', value: 'Other' }
  ];

  readonly peopleOptions = [
    { label: 'Alice', value: 'Alice' },
    { label: 'Bob', value: 'Bob' },
    { label: 'Charlie', value: 'Charlie' },
  ];

  extractDevelopers(todos: Todo[]): string[] {
    return [...new Set(todos.flatMap(todo => todo.developer))];
  }

  formatDevelopers(devs: string[]): string {
    return devs?.length ? devs.join(', ') : '-';
  }
  

  getCompletedTasksCount(todos: Todo[]): number {
    return todos.filter(todo => todo.status === 'Done').length;
  }

  getInProgressTasksCount(todos: Todo[]): number {
    return todos.filter(todo => todo.status === 'In Progress').length;
  }

  getTasksByStatus(todos: Todo[], status: string): Todo[] {
    return todos.filter(todo => todo.status === status);
  }

  getTotalEstimatedSP(todos: Todo[]): number {
    return todos.reduce((sum, t) => sum + (t.estimatedSP || 0), 0);
  }

  getTotalActualSP(todos: Todo[]): number {
    return todos.reduce((sum, t) => sum + (t.actualSP || 0), 0);
  }

  getStatusColor(status: string): string {
    switch (status) {
      case 'Ready to start': return 'bg-blue-600 border-blue-500';
      case 'In Progress': return 'bg-orange-600 border-orange-500';
      case 'Waiting for review': return 'bg-purple-600 border-purple-500';
      case 'Pending Deploy': return 'bg-yellow-600 border-yellow-500';
      case 'Done': return 'bg-green-600 border-green-500';
      case 'Stuck': return 'bg-red-600 border-red-500';
      default: return 'bg-gray-600 border-gray-500';
    }
  }

  getPriorityColor(priority: string): string {
    switch (priority) {
      case 'Critical': return 'bg-red-500';
      case 'High': return 'bg-orange-500';
      case 'Medium': return 'bg-blue-500';
      case 'Low': return 'bg-green-500';
      case 'Best Effort': return 'bg-gray-500';
      default: return 'bg-gray-500';
    }
  }

  getTypeColor(type: string): string {
    switch (type) {
      case 'Feature Enhancements': return 'bg-purple-500';
      case 'Bug': return 'bg-red-500';
      case 'Other': return 'bg-gray-500';
      default: return 'bg-gray-500';
    }
  }

  getStatusStatistics(todos: Todo[]) {
    const total = todos.length;
    if (total === 0) return [];

    const statusCounts: Record<string, number> = {};
    this.statuses.forEach(status => {
      statusCounts[status.value] = 0;
    });

    todos.forEach(todo => {
      if (statusCounts.hasOwnProperty(todo.status)) {
        statusCounts[todo.status]++;
      }
    });

    return Object.entries(statusCounts)
      .filter(([_, count]) => count > 0)
      .map(([status, count]) => ({
        label: status,
        count,
        percentage: Math.round((count / total) * 100),
        color: this.getStatusColorClass(status)
      }));
  }

  getPriorityStatistics(todos: Todo[]) {
    const total = todos.length;
    if (total === 0) return [];

    const priorityCounts: Record<string, number> = {};
    this.priorities.forEach(priority => {
      priorityCounts[priority.value] = 0;
    });

    todos.forEach(todo => {
      if (priorityCounts.hasOwnProperty(todo.priority)) {
        priorityCounts[todo.priority]++;
      }
    });

    return Object.entries(priorityCounts)
      .filter(([_, count]) => count > 0)
      .map(([priority, count]) => ({
        label: priority,
        count,
        percentage: Math.round((count / total) * 100),
        color: this.getPriorityColorClass(priority)
      }));
  }

  getTypeStatistics(todos: Todo[]) {
    const total = todos.length;
    if (total === 0) return [];

    const typeCounts: Record<string, number> = {};
    this.types.forEach(type => {
      typeCounts[type.value] = 0;
    });

    todos.forEach(todo => {
      if (typeCounts.hasOwnProperty(todo.type)) {
        typeCounts[todo.type]++;
      }
    });

    return Object.entries(typeCounts)
      .filter(([_, count]) => count > 0)
      .map(([type, count]) => ({
        label: type,
        count,
        percentage: Math.round((count / total) * 100),
        color: this.getTypeColorClass(type)
      }));
  }

  private getStatusColorClass(status: string): string {
    switch (status) {
      case 'Ready to start': return 'bg-blue-500';
      case 'In Progress': return 'bg-orange-500';
      case 'Waiting for review': return 'bg-purple-500';
      case 'Pending Deploy': return 'bg-yellow-500';
      case 'Done': return 'bg-green-500';
      case 'Stuck': return 'bg-red-500';
      default: return 'bg-gray-500';
    }
  }

  private getPriorityColorClass(priority: string): string {
    switch (priority) {
      case 'Critical': return 'bg-red-600';
      case 'High': return 'bg-red-500';
      case 'Medium': return 'bg-blue-500';
      case 'Low': return 'bg-green-500';
      case 'Best Effort': return 'bg-gray-500';
      default: return 'bg-gray-500';
    }
  }

  private getTypeColorClass(type: string): string {
    switch (type) {
      case 'Feature Enhancements': return 'bg-purple-500';
      case 'Bug': return 'bg-red-500';
      case 'Other': return 'bg-gray-500';
      default: return 'bg-gray-500';
    }
  }

  formatTodoFromAPI(item: any, index: number): Todo {
    return {
      id: index + 1,
      title: item.title || `Task ${index + 1}`,
      developer: Array.isArray(item.developer) ? item.developer :
        item.developer ? item.developer.split(',').map((d: string) => d.trim()) : ['Unassigned'],
      status: item.status || 'Ready to start',
      priority: item.priority || 'Medium',
      type: item.type || 'Other',
      date: item.date || new Date().toISOString().split('T')[0],
      estimatedSP: Number(item.estimatedSP) || Number(item['Estimated SP']) || 0,
      actualSP: Number(item.actualSP) || Number(item['Actual SP']) || 0
    };
  }

  validateTodoForm(formValue: any): boolean {
    return !!(
      formValue.title?.trim() &&
      formValue.developer &&
      formValue.status &&
      formValue.priority &&
      formValue.type &&
      formValue.date &&
      formValue.estimatedSP !== null &&
      formValue.actualSP !== null
    );
  }

}
