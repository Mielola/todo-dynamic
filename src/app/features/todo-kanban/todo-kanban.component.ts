import { Component, signal, computed, OnInit, OnDestroy, HostListener, ViewChild, TemplateRef, ViewContainerRef, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Todo } from '../../core/models/todo';
import { CustomMultiselectComponent } from '../../shared/components/custom-multiselect/custom-multiselect.component';
import { CustomSelectComponent } from '../../shared/components/custom-select/custom-select.component';
import { DatepickerComponent } from '../../shared/components/date-picker/date-picker.component';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ApiService } from '../../core/services/api.service';
import { TodoService } from '../../core/services/todo.service';
import { Subject, debounceTime, distinctUntilChanged, takeUntil } from 'rxjs';
import { UtilityService } from '../../core/services/utility.service';
import { FilterService } from '../../core/services/filter.service';
import { Overlay, OverlayRef } from '@angular/cdk/overlay';
import { TemplatePortal } from '@angular/cdk/portal';

@Component({
  selector: 'app-todo-kanban',
  imports: [
    CommonModule,
    CustomSelectComponent,
    CustomMultiselectComponent,
    DatepickerComponent,
    ReactiveFormsModule,
  ],
  templateUrl: './todo-kanban.component.html',
  styleUrls: ['./todo-kanban.component.css']
})
export class TodoKanbanComponent implements OnInit, OnDestroy {
  newTaskForm!: FormGroup;
  isNotFound: boolean = false;
  isLoading: boolean = true;

  searchTerm = signal('');
  showNewTaskModal = signal(false);
  selectedPerson: string[] = [];

  sortColumns: { column: string; direction: 'asc' | 'desc'; priority: number }[] = [];
  maxSortColumns = 2;

  allTodos: Todo[] = [];
  todos: Todo[] = [];

  developers: string[] = [];

  private searchSubject = new Subject<string>();
  private destroy$ = new Subject<void>();

  @ViewChild('personDropdownTemplate') personDropdownTemplate!: TemplateRef<any>;
  @ViewChild('sortDropdownTemplate') sortDropdownTemplate!: TemplateRef<any>;

  overlayRef: OverlayRef | null = null;

  constructor(
    private _apiService: ApiService,
    protected _todoService: TodoService,
    private fb: FormBuilder,
    private _filterService: FilterService,
    private _utilityService: UtilityService,
    private overlay: Overlay,
    private viewContainerRef: ViewContainerRef,
    private cdr: ChangeDetectorRef,
  ) {
    this._todoService._todos$.subscribe((t: Todo[]) => {
      this.developers = this._utilityService.extractDevelopers(t);
      this.allTodos = [...t].sort((a, b) => b.id - a.id);
      this.applyFilters();
    });
  }

  get statusColumns() {
    return [
      { title: 'Ready to start', count: this.getTasksByStatus('Ready to start').length },
      { title: 'In Progress', count: this.getTasksByStatus('In Progress').length },
      { title: 'Waiting for review', count: this.getTasksByStatus('Waiting for review').length },
      { title: 'Pending Deploy', count: this.getTasksByStatus('Pending Deploy').length },
      { title: 'Done', count: this.getTasksByStatus('Done').length },
      { title: 'Stuck', count: this.getTasksByStatus('Stuck').length }
    ];
  }
  get statuses() { return this._utilityService.statuses; }
  get priorities() { return this._utilityService.priorities; }
  get types() { return this._utilityService.types; }
  get peopleOptions() { return this._utilityService.peopleOptions; }

  ngOnInit() {
    this.initializeForm();
    this.fetchTodos();
    this.search();
  }

  private initializeForm() {
    this.newTaskForm = this.fb.group({
      title: ['', [Validators.required]],
      developer: ['', [Validators.required]],
      status: ['', [Validators.required]],
      priority: ['', [Validators.required]],
      type: ['', [Validators.required]],
      date: ['', [Validators.required]],
      estimatedSP: ['', [Validators.required]],
      actualSP: ['', [Validators.required]],
    });
  }

  private search() {
    this.searchSubject.pipe(
      debounceTime(300),
      distinctUntilChanged(),
      takeUntil(this.destroy$)
    ).subscribe((term: string) => {
      this.searchTerm.set(term);
      this.applyFilters();
    });
  }

  // Function untuk menerapkan filter pada todo list
  // Jadi pada saat ada perubahan pada todos atau filter, tinggal panggil function ini
  // Sehingga todos selalu terupdate sesuai filter
  private applyFilters() {
    const filteredTodos = this._filterService.filterTodos(
      this.allTodos,
      this.searchTerm(),
      this.selectedPerson
    );
    this.todos = this._filterService.sortTodos(filteredTodos, this.sortColumns);
  }

  // Mengambil Data dari API
  private async fetchTodos() {
    this.isLoading = true;
    // Cek apakah data sudah ada atau belum
    const currentTodos = this._todoService.getTodos()
    if (currentTodos.length === 0) {
      const { data, status } = await this._apiService.get("f7861fc0-9071-4034-afed-777f3b590c3c")
      // Jika sudah ada tidak usah masukin lagi dari API
      // Catatan : Kasus ini diperbolehkan kareena pada project ini hanya menggunakan state RXJS
      if (data.data.length > 0 && data.response && status === 200) {
        // Karena pada API tidak terdapat id pada setiap task, maka tambahkan id sesuai index + 1
        const todos: Todo[] = []
        // Pertama kali ambil data dari API
        // Ubah developer dari string ke array string
        data.data.map((t: any, index: number) => {
          todos.push({
            id: index + 1,
            title: t.title,
            developer: t.developer ? t.developer.split(',').map((name: string) => name.trim()) : [],
            status: t.status,
            priority: t.priority,
            type: t.type,
            date: "2024-01-15",
            estimatedSP: t['Estimated SP'],
            actualSP: t['Actual SP']
          });
        })
        // console.log(this.developers);
        this._todoService.setTodos(todos);
        this.isNotFound = this.todos.length === 0;

      } else {
        this.isNotFound = true;
      }
      this.isLoading = false;
    }
  }

  // =========================== Statistics Functions ===========================

  getTasksByStatus(status: string): Todo[] {
    return this._utilityService.getTasksByStatus(this.todos, status);
  }

  // =========================== Color Functions ===============================

  getStatusColor = (status: string) => this._utilityService.getStatusColor(status);
  getPriorityColor = (priority: string) => this._utilityService.getPriorityColor(priority);
  getTypeColor = (type: string) => this._utilityService.getTypeColor(type);


  // =========================== Sorting Functions ===========================

  onColumnHeaderClick(column: string) {
    this.sortColumns = this._filterService.handleColumnSort(column, this.sortColumns);
    this.applyFilters()
    // console.log(this.sortColumns);
  }

  getColumnSortInfo(column: string) {
    return this._filterService.getColumnSortInfo(column, this.sortColumns);
  }

  // =========================== Filter Functions ===========================

  onSearch(event: Event) {
    const target = event.target as HTMLInputElement;
    this.searchSubject.next(target.value);
  }

  onPersonFilterToggle(person: string) {
    const alreadySelected = this.selectedPerson.includes(person);

    if (alreadySelected) {
      this.selectedPerson = this.selectedPerson.filter(p => p !== person);
    } else {
      this.selectedPerson = [...this.selectedPerson, person];
    }

    this.applyFilters();
    this.cdr.detectChanges();
  }

  // =========================== Utility Functions ===========================

  onSubmit() {
    if (this.newTaskForm.invalid) {
      console.log('Form is invalid');
      return;
    }

    const newTask: Todo = {
      id: this.allTodos.length + 1,
      title: this.newTaskForm.value.title,
      developer: this.newTaskForm.value.developer,
      status: this.newTaskForm.value.status,
      priority: this.newTaskForm.value.priority,
      type: this.newTaskForm.value.type,
      date: this.newTaskForm.value.date,
      estimatedSP: this.newTaskForm.value.estimatedSP,
      actualSP: this.newTaskForm.value.actualSP
    };

    this._todoService.addTodo(newTask);
    this.newTaskForm.reset();
    this.closeNewTaskModal();
  }

  // Function untuk menambahkan spasi di antara nama developer
  // Contoh : Alice, Bob
  formatDevelopers = (devs: string[]): string => this._utilityService.formatDevelopers(devs);

  isPersonSelected(person: string): boolean {
    return this.selectedPerson.includes(person);
  }

  openNewTaskModal() {
    this.showNewTaskModal.set(true);
  }

  closeNewTaskModal() {
    this.showNewTaskModal.set(false);
  }

  addNewTask() {
    console.log('Adding new task');
    this.closeNewTaskModal();
  }

  openPersonDropdown(event: MouseEvent) {
    if (this.overlayRef) {
      this.overlayRef.detach();
      this.overlayRef.dispose();
      this.overlayRef = null;
    }

    const trigger = event.currentTarget as HTMLElement;

    const positionStrategy = this.overlay.position()
      .flexibleConnectedTo(trigger)
      .withPositions([
        { originX: 'start', originY: 'bottom', overlayX: 'start', overlayY: 'top' },
        { originX: 'start', originY: 'top', overlayX: 'start', overlayY: 'bottom' }
      ]);

    this.overlayRef = this.overlay.create({
      positionStrategy,
      hasBackdrop: true,
      backdropClass: 'cdk-overlay-transparent-backdrop'
    });

    const portal = new TemplatePortal(this.personDropdownTemplate, this.viewContainerRef);
    this.overlayRef.attach(portal);

    this.overlayRef.backdropClick().subscribe(() => {
      if (this.overlayRef) {
        this.overlayRef.dispose();
        this.overlayRef = null;
      }
    });
  }

  openSortDropdown(event: MouseEvent) {
    if (this.overlayRef) {
      this.overlayRef.detach();
      this.overlayRef.dispose();
      this.overlayRef = null;
    }

    const trigger = event.currentTarget as HTMLElement;

    const positionStrategy = this.overlay.position()
      .flexibleConnectedTo(trigger)
      .withPositions([
        { originX: 'start', originY: 'bottom', overlayX: 'start', overlayY: 'top' },
        { originX: 'start', originY: 'top', overlayX: 'start', overlayY: 'bottom' }
      ]);

    this.overlayRef = this.overlay.create({
      positionStrategy,
      hasBackdrop: true,
      backdropClass: 'cdk-overlay-transparent-backdrop'
    });

    const portal = new TemplatePortal(this.sortDropdownTemplate, this.viewContainerRef);
    this.overlayRef.attach(portal);

    this.overlayRef.backdropClick().subscribe(() => {
      if (this.overlayRef) {
        this.overlayRef.dispose();
        this.overlayRef = null;
      }
    });
  }

  // =========================== Drag and Drop Functions ===========================

  // Saat mulai di drag simpan data card yang di drag
  // Kenapa tidak disimpan di variable biasa/RXJS? karena untuk kasus ringan seperti ini
  // lebih baik menggunakan dataTransfer dari event drag karena lebih reliable 
  onDragStart(event: DragEvent, todo: Todo) {
    if (event.dataTransfer) {
      event.dataTransfer.setData('text/plain', todo.id.toString());
      event.dataTransfer.effectAllowed = 'move';
    }
  }

  // Saat card di drag over area tujuan, harus mencegah default behaviornya
  // Agar browser mengijinkan drop
  onDragOver(event: DragEvent) {
    event.preventDefault();
    event.dataTransfer!.dropEffect = 'move';
  }

  // Saat card di drop ke area tujuan, ambil data dari dataTransfer
  // Lalu update status todo jika berbeda
  onDrop(event: DragEvent, newStatus: string) {
    event.preventDefault();
    if (event.dataTransfer) {
      const todoId = parseInt(event.dataTransfer.getData('text/plain'));
      const todo = this.allTodos.find(t => t.id === todoId);

      // Cek apakah status
      if (todo && todo.status !== newStatus) {
        this._todoService.updateTodo(todoId, { status: newStatus as Todo['status'] });
      }
    }
  }

  ngOnDestroy() {
    this.destroy$.next();
    this.destroy$.complete();
  }
}
