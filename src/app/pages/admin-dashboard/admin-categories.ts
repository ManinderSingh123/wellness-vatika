import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AdminCategory } from './admin-data.models';
import { AdminMockDataService } from './admin-mock-data.service';

interface CategoryForm {
  name: string;
  slug: string;
  parentId: number | null;
  description: string;
  active: boolean;
  imageUrl: string;
}

@Component({
  imports: [FormsModule],
  selector: 'app-admin-categories',
  templateUrl: './admin-categories.html',
})
export class AdminCategories {
  protected readonly data = inject(AdminMockDataService);
  protected readonly searchTerm = signal('');
  protected readonly editingCategoryId = signal<number | null>(null);
  protected readonly categoryToDelete = signal<AdminCategory | null>(null);
  protected readonly feedback = signal('');
  protected categoryForm: CategoryForm = this.emptyForm();

  protected readonly filteredCategories = computed(() => {
    const query = this.searchTerm().trim().toLowerCase();
    return this.data.categories().filter((category) =>
      !query
      || category.name.toLowerCase().includes(query)
      || category.slug.toLowerCase().includes(query),
    );
  });

  protected setCategoryName(name: string): void {
    this.categoryForm = {
      ...this.categoryForm,
      name,
      slug: this.slugify(name),
    };
  }

  protected editCategory(category: AdminCategory): void {
    this.editingCategoryId.set(category.id);
    this.categoryForm = {
      name: category.name,
      slug: category.slug,
      parentId: category.parentId,
      description: category.description,
      active: category.active,
      imageUrl: category.imageUrl ?? '',
    };
    this.feedback.set('');
  }

  protected saveCategory(): void {
    const category: Omit<AdminCategory, 'id'> = {
      ...this.categoryForm,
      name: this.categoryForm.name.trim(),
      slug: this.slugify(this.categoryForm.slug),
    };

    if (!category.name || !category.slug) {
      this.feedback.set('Enter a category name and slug.');
      return;
    }

    const duplicate = this.data.categories().some((item) =>
      item.slug === category.slug && item.id !== this.editingCategoryId(),
    );
    if (duplicate) {
      this.feedback.set('That slug is already in use. Choose a unique slug.');
      return;
    }

    const editingId = this.editingCategoryId();
    if (editingId === null) {
      this.data.addCategory(category);
      this.feedback.set('Category added to the sample catalog.');
    } else {
      if (this.createsParentCycle(editingId, category.parentId)) {
        this.feedback.set('Choose a parent category that does not create a hierarchy cycle.');
        return;
      }
      this.data.updateCategory(editingId, category);
      this.feedback.set('Category changes saved.');
    }
    this.resetForm();
  }

  protected deleteCategory(): void {
    const category = this.categoryToDelete();
    if (!category) return;
    const hasProducts = this.data.products().some((product) => product.categoryId === category.id);
    const hasChildren = this.data.categories().some((item) => item.parentId === category.id);
    if (hasProducts || hasChildren) {
      this.feedback.set('This category is assigned to products or child categories and cannot be deleted yet.');
      this.categoryToDelete.set(null);
      return;
    }
    this.data.removeCategory(category.id);
    this.categoryToDelete.set(null);
    this.feedback.set('Category removed from the sample catalog.');
    if (this.editingCategoryId() === category.id) this.resetForm();
  }

  protected resetForm(): void {
    this.editingCategoryId.set(null);
    this.categoryForm = this.emptyForm();
  }

  protected selectCategoryImage(event: Event): void {
    const input = event.currentTarget as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      this.feedback.set('Choose a valid image file.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      this.categoryForm.imageUrl = String(reader.result ?? '');
      this.feedback.set('');
    };
    reader.readAsDataURL(file);
  }

  protected parentName(parentId: number | null): string {
    return parentId === null
      ? 'None (Top Level)'
      : this.data.categories().find((category) => category.id === parentId)?.name ?? 'None (Top Level)';
  }

  private slugify(value: string): string {
    return value
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
  }

  private createsParentCycle(categoryId: number, proposedParentId: number | null): boolean {
    let parentId = proposedParentId;
    const visited = new Set<number>();
    while (parentId !== null) {
      if (parentId === categoryId || visited.has(parentId)) return true;
      visited.add(parentId);
      parentId = this.data.categories().find((category) => category.id === parentId)?.parentId ?? null;
    }
    return false;
  }

  private emptyForm(): CategoryForm {
    return { name: '', slug: '', parentId: null, description: '', active: true, imageUrl: '' };
  }
}
