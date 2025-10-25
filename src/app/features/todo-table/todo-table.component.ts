import { Component, signal, computed, OnInit, OnDestroy, ElementRef, ViewContainerRef, TemplateRef, ViewChild, ViewChildren, QueryList, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Todo } from '../../core/models/todo';
import { ApiService } from '../../core/services/api.service';
import { TodoService } from '../../core/services/todo.service';
import { debounceTime, distinctUntilChanged, of, Subject, take, takeUntil } from 'rxjs';
import { CustomSelectComponent } from '../../shared/components/custom-select/custom-select.component';
import { DatepickerComponent } from '../../shared/components/date-picker/date-picker.component';
import { CustomMultiselectComponent } from '../../shared/components/custom-multiselect/custom-multiselect.component';
import { FormBuilder, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { Overlay, OverlayRef } from '@angular/cdk/overlay';
import { TemplatePortal } from '@angular/cdk/portal';
import { CardComponent } from '../../shared/components/card/card.component';
import { UtilityService } from '../../core/services/utility.service';
import { FilterService } from '../../core/services/filter.service';

@Component({
  selector: 'app-todo-table',
  imports: [
    CommonModule,
    CustomSelectComponent,
    DatepickerComponent,
    CustomMultiselectComponent,
    ReactiveFormsModule,
    FormsModule,
    CardComponent,
  ],
  standalone: true,
  templateUrl: './todo-table.component.html',
  styleUrls: ['./todo-table.component.css']
})
export class TodoTableComponent implements OnInit, OnDestroy {
  newTaskForm!: FormGroup;
  isNotFound: boolean = false;
  isLoading: boolean = true;

  searchTerm = signal('');
  showNewTaskModal = signal(false);
  selectedPerson: string[] = [];

  sortColumns: { column: string; direction: 'asc' | 'desc'; priority: number }[] = [];
  maxSortColumns = 2;

  // Todos terdapat dua variable kanrea masing masing mempunyai fungsi berbeda
  // allTodos : untuk menyimpan semua data todo yang diambil dari service
  // todos : untuk menampilkan data todo yang sudah di filter
  allTodos: Todo[] = [];
  todos: Todo[] = [];

  developers: string[] = [];

  @ViewChildren('developerDropdown') developerDropdowns!: QueryList<TemplateRef<any>>;
  @ViewChild('personDropdown') personDropdown!: TemplateRef<any>;
  @ViewChildren('statusDropdown') statusDropdowns!: QueryList<TemplateRef<any>>;
  @ViewChildren('priorityDropdown') priorityDropdowns!: QueryList<TemplateRef<any>>;
  @ViewChildren('typeDropdown') typeDropdowns!: QueryList<TemplateRef<any>>;
  @ViewChildren('datepickerDropdown') datepickerDropdowns!: QueryList<TemplateRef<any>>;

  overlayRef!: OverlayRef | null;

  private searchSubject = new Subject<string>();
  private destroy$ = new Subject<void>();

  constructor(
    private _apiService: ApiService,
    public _todoService: TodoService,
    private fb: FormBuilder,
    private overlay: Overlay,
    private viewContainerRef: ViewContainerRef,
    private cdr: ChangeDetectorRef,
    private _filterService: FilterService,
    private _utilityService: UtilityService,
  ) {
    this._todoService._todos$.subscribe((t: Todo[]) => {
      this.developers = this._utilityService.extractDevelopers(t);
      this.allTodos = t.sort((a, b) => b.id - a.id);
      this.applyFilters();
    });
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
  // Masukkan data ke service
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

  // Function untuk menambahkan spasi di antara nama developer
  // Contoh : Alice, Bob
  formatDevelopers = (devs: string[]): string => this._utilityService.formatDevelopers(devs);

  // Function untuk searching
  // Memasukkan value dari input ke subject
  onSearch(event: Event) {
    const target = event.target as HTMLInputElement;
    this.searchTerm.set(target.value);
    this.searchSubject.next(target.value);
  }

  // Function untuk menambah task baru
  // Mengambil data dari formgroup lalu memasukkannya ke service
  onSubmit() {
    if (this.newTaskForm.invalid) {
      console.log('Form is invalid');
      console.log(this.newTaskForm.value)
      return;
    }

    const newTask: Todo = {
      id: this.todos.length + 1,
      title: this.newTaskForm.value.title,
      developer: this.newTaskForm.value.developer,
      status: this.newTaskForm.value.status,
      priority: this.newTaskForm.value.priority,
      type: this.newTaskForm.value.type,
      date: this.newTaskForm.value.date,
      estimatedSP: this.newTaskForm.value.estimatedSP,
      actualSP: this.newTaskForm.value.actualSP
    };

    // console.log(newTask);

    this._todoService.addTodo(newTask);
    this.newTaskForm.reset();
    this.closeNewTaskModal();
  }

  // =========================== Title Functions ===========================

  updateTodoTitle(todo: Todo, event: Event) {
    const target = event.target as HTMLInputElement;
    const newTitle = target.value.trim();

    if (newTitle && newTitle !== todo.title) {
      this._todoService.updateTodo(todo.id, { title: newTitle });
    }
  }

  // =========================== Developer Functions ===========================

  // Function ini berfungsi untuk membuka dropdown developer pada tabel
  // Jadi bisa edit developer pada tiap baris task
  openDeveloperDropdown(todoId: number, event: MouseEvent) {
    const todoIndex = this.todos.findIndex(t => t.id === todoId);

    if (todoIndex === -1) {
      console.error('Todo not found:', todoId);
      return;
    }

    const dropdownTemplate = this.developerDropdowns.toArray()[todoIndex];
    if (!dropdownTemplate) {
      console.error('Dropdown template not found at index:', todoIndex);
      return;
    }

    if (this.overlayRef) {
      this.overlayRef.detach();
      this.overlayRef.dispose();
    }

    const positionStrategy = this.overlay.position()
      .flexibleConnectedTo(event.target as HTMLElement)
      .withPositions([
        { originX: 'start', originY: 'bottom', overlayX: 'start', overlayY: 'top' }
      ]);

    this.overlayRef = this.overlay.create({
      positionStrategy,
      hasBackdrop: true,
      backdropClass: 'cdk-overlay-transparent-backdrop'
    });

    const portal = new TemplatePortal(dropdownTemplate, this.viewContainerRef);
    this.overlayRef.attach(portal);

    this.overlayRef.backdropClick().subscribe(() => {
      this.overlayRef?.dispose();
      this.overlayRef = null;
    });
  }

  onDeveloperCheckboxChange(todo: Todo, developer: string) {
    // Cek apakah developer sudah ada di dalam array todo.list atau belum
    const alreadySelected = todo.developer.includes(developer);

    if (alreadySelected) {
      // Jika memang ada maka hapus dari array
      this._todoService.updateTodo(
        todo.id,
        { developer: todo.developer.filter(dev => dev !== developer) }
      );
    } else {
      // Jika tidak ada, maka tambahkan ke dalam array
      this._todoService.updateTodo(
        todo.id,
        { developer: [...todo.developer, developer] }
      );
    }

    // optional, kalau mau update langsung UI
    this.cdr.detectChanges();
  }

  // =========================== Person Functions =========================== 

  openPersonDropdown(event: MouseEvent) {
    if (this.overlayRef) {
      this.overlayRef.detach();
      this.overlayRef.dispose();
    }

    const trigger = event.currentTarget as HTMLElement;

    const positionStrategy = this.overlay.position()
      .flexibleConnectedTo(trigger)
      .withPositions([
        { originX: 'start', originY: 'bottom', overlayX: 'start', overlayY: 'top' }
      ]);

    this.overlayRef = this.overlay.create({
      positionStrategy,
      hasBackdrop: true,
      backdropClass: 'cdk-overlay-transparent-backdrop'
    });

    const portal = new TemplatePortal(this.personDropdown, this.viewContainerRef);
    this.overlayRef.attach(portal);

    this.overlayRef.backdropClick().subscribe(() => {
      this.overlayRef?.dispose();
    });
  }

  onPersonFilterChange(person: string, event: Event) {
    const target = event.target as HTMLInputElement

    // Jadi pada saat nama developer dicentang, maka akan dimasukkan ke dalam variable selectedPerson
    // Jika tidak dicentang, maka dihapus dari variable selectedPerson
    if (target.checked) {
      if (!this.selectedPerson.includes(person)) {
        this.selectedPerson.push(person);
      }
    } else {
      this.selectedPerson = this.selectedPerson.filter(p => p !== person);
    }

    this.applyFilters();
  }

  isPersonSelected(person: string): boolean {
    return this.selectedPerson.includes(person);
  }

  // =========================== Status Functions ===========================

  openStatusDropdown(todoId: number, event: MouseEvent) {
    const todoIndex = this.todos.findIndex(t => t.id === todoId);

    if (todoIndex === -1) {
      console.error('Todo not found:', todoId);
      return;
    }

    const dropdownTemplate = this.statusDropdowns.toArray()[todoIndex];
    if (!dropdownTemplate) {
      console.error('Dropdown template not found at index:', todoIndex);
      return;
    }

    if (this.overlayRef) {
      this.overlayRef.detach();
      this.overlayRef.dispose();
    }

    const positionStrategy = this.overlay.position()
      .flexibleConnectedTo(event.target as HTMLElement)
      .withPositions([
        { originX: 'start', originY: 'bottom', overlayX: 'start', overlayY: 'top' }
      ]);

    this.overlayRef = this.overlay.create({
      positionStrategy,
      hasBackdrop: true,
      backdropClass: 'cdk-overlay-transparent-backdrop'
    });

    const portal = new TemplatePortal(dropdownTemplate, this.viewContainerRef);
    this.overlayRef.attach(portal);

    this.overlayRef.backdropClick().subscribe(() => {
      this.overlayRef?.dispose();
      this.overlayRef = null;
    });
  }

  onStatusSelectChange(todo: Todo, newStatus: Todo['status']) {
    if (todo.status !== newStatus) {
      this._todoService.updateTodo(todo.id, { status: newStatus });

      if (this.overlayRef) {
        this.overlayRef.detach();
        this.overlayRef.dispose();
      }
    }
  }

  // =========================== Priority Functions ===========================

  openPriorityDropdown(todoId: number, event: MouseEvent) {
    const todoIndex = this.todos.findIndex(t => t.id === todoId);

    if (todoIndex === -1) {
      console.error('Todo not found:', todoId);
      return;
    }

    const dropdownTemplate = this.priorityDropdowns.toArray()[todoIndex];
    if (!dropdownTemplate) {
      console.error('Dropdown template not found at index:', todoIndex);
      return;
    }

    if (this.overlayRef) {
      this.overlayRef.detach();
      this.overlayRef.dispose();
    }

    const positionStrategy = this.overlay.position()
      .flexibleConnectedTo(event.target as HTMLElement)
      .withPositions([
        { originX: 'start', originY: 'bottom', overlayX: 'start', overlayY: 'top' }
      ]);

    this.overlayRef = this.overlay.create({
      positionStrategy,
      hasBackdrop: true,
      backdropClass: 'cdk-overlay-transparent-backdrop'
    });

    const portal = new TemplatePortal(dropdownTemplate, this.viewContainerRef);
    this.overlayRef.attach(portal);

    this.overlayRef.backdropClick().subscribe(() => {
      this.overlayRef?.dispose();
      this.overlayRef = null;
    });
  }

  onPrioritySelectChange(todo: Todo, newPriority: Todo['priority']) {
    if (todo.priority !== newPriority) {
      this._todoService.updateTodo(todo.id, { priority: newPriority });

      if (this.overlayRef) {
        this.overlayRef.detach();
        this.overlayRef.dispose();
      }
    }
  }

  // =========================== Type Functions ===========================

  openTypeDropdown(todoId: number, event: MouseEvent) {
    const todoIndex = this.todos.findIndex(t => t.id === todoId);

    if (todoIndex === -1) {
      console.error('Todo not found:', todoId);
      return;
    }

    const dropdownTemplate = this.typeDropdowns.toArray()[todoIndex];
    if (!dropdownTemplate) {
      console.error('Dropdown template not found at index:', todoIndex);
      return;
    }

    if (this.overlayRef) {
      this.overlayRef.detach();
      this.overlayRef.dispose();
    }

    const positionStrategy = this.overlay.position()
      .flexibleConnectedTo(event.target as HTMLElement)
      .withPositions([
        { originX: 'start', originY: 'bottom', overlayX: 'start', overlayY: 'top' }
      ]);

    this.overlayRef = this.overlay.create({
      positionStrategy,
      hasBackdrop: true,
      backdropClass: 'cdk-overlay-transparent-backdrop'
    });

    const portal = new TemplatePortal(dropdownTemplate, this.viewContainerRef);
    this.overlayRef.attach(portal);

    this.overlayRef.backdropClick().subscribe(() => {
      this.overlayRef?.dispose();
      this.overlayRef = null;
    });
  }

  onTypeSelectChange(todo: Todo, newType: Todo['type']) {
    if (todo.type !== newType) {
      this._todoService.updateTodo(todo.id, { type: newType });

      if (this.overlayRef) {
        this.overlayRef.detach();
        this.overlayRef.dispose();
      }
    }
  }

  // =========================== Date Functions ===========================

  openDatepicker(todoId: number, event: MouseEvent) {
    const todoIndex = this.todos.findIndex(t => t.id === todoId);

    if (todoIndex === -1) {
      console.error('Todo not found:', todoId);
      return;
    }

    const dropdownTemplate = this.datepickerDropdowns.toArray()[todoIndex];
    if (!dropdownTemplate) {
      console.error('Datepicker template not found at index:', todoIndex);
      return;
    }

    if (this.overlayRef) {
      this.overlayRef.detach();
      this.overlayRef.dispose();
    }

    const trigger = event.currentTarget as HTMLElement;

    const positionStrategy = this.overlay.position()
      .flexibleConnectedTo(trigger)
      .withPositions([
        { originX: 'start', originY: 'bottom', overlayX: 'start', overlayY: 'top' },
      ]);

    this.overlayRef = this.overlay.create({
      positionStrategy,
      hasBackdrop: true,
      backdropClass: 'cdk-overlay-transparent-backdrop',
    });

    const portal = new TemplatePortal(dropdownTemplate, this.viewContainerRef);
    this.overlayRef.attach(portal);

    this.overlayRef.backdropClick().subscribe(() => {
      this.overlayRef?.dispose();
      this.overlayRef = null;
    });
  }

  onDateSelectChange(todo: Todo, newDate: string) {
    this._todoService.updateTodo(todo.id, { date: newDate });

    if (this.overlayRef) {
      this.overlayRef.detach();
      this.overlayRef.dispose();
      this.overlayRef = null;
    }
  }

  // =========================== Estimated and Actual Story Points Functions ===========================

  getTotalEstimatedSP = (): number => this._utilityService.getTotalEstimatedSP(this.todos);
  getTotalActualSP = (): number => this._utilityService.getTotalActualSP(this.todos);

  updateTodoEstimatedSP(todo: Todo, event: Event) {
    const target = event.target as HTMLInputElement;
    const newEstimatedSP = parseFloat(target.value);

    if (!isNaN(newEstimatedSP) && newEstimatedSP >= 0 && newEstimatedSP !== todo.estimatedSP) {
      this._todoService.updateTodo(todo.id, { estimatedSP: newEstimatedSP });
    } else {
      target.value = todo.estimatedSP.toString();
    }
  }

  updateTodoActualSP(todo: Todo, event: Event) {
    const target = event.target as HTMLInputElement;
    const newActualSP = parseFloat(target.value);

    if (!isNaN(newActualSP) && newActualSP >= 0 && newActualSP !== todo.actualSP) {
      this._todoService.updateTodo(todo.id, { actualSP: newActualSP });
    } else {
      // Reset value if invalid
      target.value = todo.actualSP.toString();
    }
  }

  // =========================== Utility Functions ===========================

  openNewTaskModal() {
    this.showNewTaskModal.set(true);
  }

  closeNewTaskModal() {
    this.showNewTaskModal.set(false);
  }

  autoResizeTextarea(event: Event) {
    const textarea = event.target as HTMLTextAreaElement;
    textarea.style.height = 'auto';
    textarea.style.height = Math.min(textarea.scrollHeight, 1000) + 'px';
  }

  getInProgressTasksCount = () => this._utilityService.getInProgressTasksCount(this.todos);
  getCompletedTasksCount = () => this._utilityService.getCompletedTasksCount(this.todos);

  // =========================== Statistics Functions ===========================

  getStatusStatistics = () => this._utilityService.getStatusStatistics(this.todos);
  getPriorityStatistics = () => this._utilityService.getPriorityStatistics(this.todos);
  getTypeStatistics = () => this._utilityService.getTypeStatistics(this.todos);

  // =========================== Color Functions ===========================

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


  ngOnDestroy() {
    this.destroy$.next();
    this.destroy$.complete();
  }

}
