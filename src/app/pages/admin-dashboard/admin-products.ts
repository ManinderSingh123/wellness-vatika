import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AdminProduct, ProductStatus } from './admin-data.models';
import { AdminMockDataService } from './admin-mock-data.service';

interface ProductForm {
  name: string;
  categoryId: number;
  price: number;
  stock: number;
  status: ProductStatus;
  description: string;
  imageUrl: string;
}

@Component({
  imports: [FormsModule],
  selector: 'app-admin-products',
  templateUrl: './admin-products.html',
})
export class AdminProducts {
  protected readonly data = inject(AdminMockDataService);
  protected readonly searchTerm = signal('');
  protected readonly productFormOpen = signal(false);
  protected readonly editingProductId = signal<number | null>(null);
  protected readonly productToDelete = signal<AdminProduct | null>(null);
  protected readonly feedback = signal('');
  protected productForm: ProductForm = this.emptyForm();

  protected readonly filteredProducts = computed(() => {
    const query = this.searchTerm().trim().toLowerCase();
    return this.data.products().filter((product) => {
      const category = this.data.categories().find((item) => item.id === product.categoryId);
      return !query
        || product.name.toLowerCase().includes(query)
        || (category?.name.toLowerCase().includes(query) ?? false);
    });
  });

  protected openNewProduct(): void {
    this.editingProductId.set(null);
    this.productForm = {
      ...this.emptyForm(),
      categoryId: this.data.activeCategories()[0]?.id ?? 0,
    };
    this.productFormOpen.set(true);
    this.feedback.set('');
  }

  protected editProduct(product: AdminProduct): void {
    this.editingProductId.set(product.id);
    this.productForm = {
      name: product.name,
      categoryId: product.categoryId,
      price: product.price,
      stock: product.stock,
      status: product.status,
      description: product.description ?? '',
      imageUrl: product.imageUrl ?? '',
    };
    this.productFormOpen.set(true);
    this.feedback.set('');
  }

  protected saveProduct(): void {
    const product: Omit<AdminProduct, 'id'> = {
      ...this.productForm,
      name: this.productForm.name.trim(),
      categoryId: Number(this.productForm.categoryId),
      price: Number(this.productForm.price),
      stock: Number(this.productForm.stock),
      type: 'Simple',
      description: this.productForm.description.trim(),
      imageUrl: this.productForm.imageUrl,
    };

    if (!product.name || !this.data.categories().some((category) => category.id === product.categoryId)) {
      this.feedback.set('Enter a product name and choose a valid category.');
      return;
    }

    const id = this.editingProductId();
    if (id === null) {
      this.data.addProduct(product);
      this.feedback.set('Product added to the sample catalog.');
    } else {
      this.data.updateProduct(id, product);
      this.feedback.set('Product changes saved.');
    }
    this.productFormOpen.set(false);
  }

  protected deleteProduct(): void {
    const product = this.productToDelete();
    if (!product) return;
    this.data.removeProduct(product.id);
    this.productToDelete.set(null);
    this.feedback.set('Product removed from the sample catalog.');
  }

  protected selectProductImage(event: Event): void {
    const input = event.currentTarget as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      this.feedback.set('Choose a valid image file.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      this.productForm.imageUrl = String(reader.result ?? '');
      this.feedback.set('');
    };
    reader.readAsDataURL(file);
  }

  protected categoryName(categoryId: number): string {
    return this.data.categories().find((category) => category.id === categoryId)?.name ?? 'Uncategorized';
  }

  protected formatCurrency(value: number): string {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 2,
    }).format(value);
  }

  private emptyForm(): ProductForm {
    return { name: '', categoryId: 0, price: 0, stock: 0, status: 'Active', description: '', imageUrl: '' };
  }
}
