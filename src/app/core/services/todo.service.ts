import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';
import { Todo } from '../models/todo';

@Injectable({
  providedIn: 'root'
})
export class TodoService {

  todos = new BehaviorSubject<Todo[]>([]);
  _todos$ = this.todos.asObservable();

  constructor() { }

  setTodos(todos: Todo[]) {
    this.todos.next(todos);
  }

  getTodos() {
    return this.todos.getValue();
  }


  // @Add
  addTodo(todo: any) {
    try {
      const currentTodos = this.todos.getValue();
      this.todos.next([...currentTodos, todo]);
      console.log(this.todos.getValue());
    } catch (error) {
      console.error('Error adding todo:', error);
    }
  }

  // @Update
  updateTodo(id: number, updates: Partial<Todo>) {
    const currentTodos = this.todos.getValue();
    const updatedTodos = currentTodos.map(todo =>
      todo.id === id
        ? { ...todo, ...updates }
        : todo
    );
    this.todos.next(updatedTodos);
  }

  // @Delete
  deleteTodo(id: number) {
    const currentTodos = this.todos.getValue();
    const updatedTodos = currentTodos.filter(todo => todo.id !== id);
    this.todos.next(updatedTodos);
  }
}
