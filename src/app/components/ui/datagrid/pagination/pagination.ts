import { Component, computed, input, output } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';

/** Page numbers to show: the first, the last and those around the current one; null for a gap. */
export function pageItems(current: number, totalPages: number): (number | null)[] {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }
  const start = Math.max(2, Math.min(current - 1, totalPages - 4));
  const end = Math.min(totalPages - 1, Math.max(current + 1, 5));
  const items: (number | null)[] = [1];
  if (start > 2) items.push(null);
  for (let page = start; page <= end; page++) items.push(page);
  if (end < totalPages - 1) items.push(null);
  items.push(totalPages);
  return items;
}

@Component({
  selector: 'app-ui-datagrid-pagination',
  imports: [MatButtonModule, MatIconModule, MatMenuModule],
  templateUrl: './pagination.html',
  styleUrls: ['./pagination.css'],
})
export class Pagination {
  count = input<number>(0);
  total = input<number>(0);
  currentPage = input<number>(1);
  size = input<number>(10);
  sizes = input<number[]>([10, 25, 50, 100]);

  paginationChange = output<{ page: number; size: number }>();

  totalPages = computed(() => Math.max(1, Math.ceil(this.total() / Math.max(1, this.size()))));
  pages = computed(() => pageItems(this.currentPage(), this.totalPages()));
  from = computed(() => (this.count() === 0 ? 0 : (this.currentPage() - 1) * this.size() + 1));
  to = computed(() => (this.count() === 0 ? 0 : this.from() + this.count() - 1));

  onPage(page: number) {
    if (page < 1 || page > this.totalPages() || page === this.currentPage()) {
      return;
    }
    this.paginationChange.emit({ page, size: this.size() });
  }

  onSize(size: number) {
    if (size !== this.size()) {
      this.paginationChange.emit({ page: 1, size });
    }
  }
}
