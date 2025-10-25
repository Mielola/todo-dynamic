import { Injectable } from '@angular/core';
import { Todo } from '../models/todo';
import { UtilityService } from './utility.service';

export interface SortColumn {
    column: string;
    direction: 'asc' | 'desc';
    priority: number;
}

@Injectable({
    providedIn: 'root'
})
export class FilterService {
    private maxSortColumns = 2;

    constructor(private _utilityService: UtilityService) { }

    get statuses(): Todo['status'][] { return this._utilityService.statuses.map(s => s.value); }
    get priorities(): Todo['priority'][] { return this._utilityService.priorities.map(p => p.value); }
    get types(): Todo['type'][] { return this._utilityService.types.map(t => t.value); }

    filterTodos(
        todos: Todo[],
        searchTerm: string,
        selectedPersons: string[]
    ): Todo[] {
        const term = searchTerm.toLowerCase();

        return todos.filter(todo => {

            // Untuk fitur Searching
            const matchesSearch = todo.title.toLowerCase().includes(term)

            // Untuk fitur filter person
            const matchesPerson = selectedPersons.length === 0 ||
                selectedPersons.some(person =>
                    todo.developer.some(dev => dev.toLowerCase() === person.toLowerCase()));

            return matchesSearch && matchesPerson;
        });
    }

    // Function untuk mengurutkan todos berdasarkan kolom dan arah yang dipilih
    sortTodos(todos: Todo[], sortColumns: SortColumn[]): Todo[] {
        if (sortColumns.length === 0) {
            return todos;
        }

        return [...todos].sort((a, b) => {
            for (const sortConfig of sortColumns) {
                const { column, direction } = sortConfig;
                let aValue: any, bValue: any;
                let comparison = 0;

                // Hasil dari compareResult akan bernilai -1, 0, atau 1
                // -1 : Berarti aValue < bValue (sehingga a akan di urutkan sebelum b)
                // 0 : Berarti aValue == bValue (sehingga posisi a dan b tetap)
                // 1 : Berarti aValue > bValue (sehingga b akan di urutkan sebelum a)

                switch (column) {
                    case 'title':
                        aValue = a.title.toLowerCase();
                        bValue = b.title.toLowerCase();
                        comparison = aValue.localeCompare(bValue);
                        break;
                    case 'developer':
                        aValue = a.developer.join(', ').toLowerCase();
                        bValue = b.developer.join(', ').toLowerCase();
                        comparison = aValue.localeCompare(bValue);
                        break;
                    case 'status':
                        aValue = this.statuses.indexOf(a.status);
                        bValue = this.statuses.indexOf(b.status);
                        comparison = aValue - bValue;
                        break;
                    case 'priority':
                        aValue = this.priorities.indexOf(a.priority);
                        bValue = this.priorities.indexOf(b.priority);
                        comparison = aValue - bValue;
                        break;
                    case 'type':
                        aValue = this.types.indexOf(a.type);
                        bValue = this.types.indexOf(b.type);
                        comparison = aValue - bValue;
                        break;
                    case 'date':
                        aValue = new Date(a.date).getTime();
                        bValue = new Date(b.date).getTime();
                        comparison = aValue - bValue;
                        break;
                    case 'estimatedSP':
                        comparison = a.estimatedSP - b.estimatedSP;
                        break;
                    case 'actualSP':
                        comparison = a.actualSP - b.actualSP;
                        break;
                    default:
                        continue;
                }

                if (comparison !== 0) {
                    return direction === 'asc' ? comparison : -comparison;
                }
            }
            return 0;
        });
    }

    // Update sort columns priorities
    updateSortPriorities(sortColumns: SortColumn[]): void {
        sortColumns.forEach((col, index) => {
            col.priority = index + 1;
        });
    }

    // Handle column header click untuk sorting
    handleColumnSort(
        column: string,
        sortColumns: SortColumn[]
    ): SortColumn[] {
        // Cek apakah column sudah ada di sortColumns
        const existingIndex = sortColumns.findIndex(sc => sc.column === column);
        // -1 berarti kolom belum ada
        // {{index}} berarti kolom sudah ada
        // console.log(existingIndex);

        // Jika index ditemukan atau != -1, maka toggle arah sorting
        if (existingIndex !== -1) {
            const currentSort = sortColumns[existingIndex];
            // Kalo sorting nya ascending maka ubah ke descendinhg
            if (currentSort.direction === 'asc') {
                currentSort.direction = 'desc';
            } else {
                // Kalo sorting descending, hapus filter nya
                sortColumns.splice(existingIndex, 1);
            }
        } else {
            if (sortColumns.length >= this.maxSortColumns) {
                // Karena pada variable maxSortColumns hanya boleh 2 kolom, maka kolom baru akan menggantikan kolom dengan prioritas terendah
                // sortColumns.pop();
                sortColumns.shift();
            }

            // Tambahkan kolom baru dengan filter ascending
            sortColumns.push({
                column,
                direction: 'asc',
                priority: sortColumns.length + 1
            });
        }
        this.updateSortPriorities(sortColumns);
        return [...sortColumns];
    }

    // Get column sort info
    getColumnSortInfo(
        column: string,
        sortColumns: SortColumn[]
    ): { direction: 'asc' | 'desc' | null; priority: number | null } {
        const sortConfig = sortColumns.find(col => col.column === column);
        return sortConfig
            ? { direction: sortConfig.direction, priority: sortConfig.priority }
            : { direction: null, priority: null };
    }
}