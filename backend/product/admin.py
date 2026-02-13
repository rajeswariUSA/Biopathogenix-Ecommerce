from django.contrib import admin
from django.utils.html import format_html

from .models import Product, ProductImage, ProductReview


class ProductImageInline(admin.TabularInline):
    model = ProductImage
    extra = 2
    fields = ["image_url", "alt_text", "is_primary", "sort_order", "preview"]
    readonly_fields = ["preview"]

    def preview(self, obj):
        if not obj or not obj.image_url:
            return ""
        return format_html(
            '<img src="{}" alt="{}" style="height: 48px; width: 48px; object-fit: cover;" />',
            obj.image_url.url,
            obj.alt_text or "Product image",
        )

    preview.short_description = "Preview"


@admin.register(Product)
class ProductAdmin(admin.ModelAdmin):
    list_display = ['name', 'sku', 'category', 'price', 'stock_quantity', 'is_active', 'is_featured']
    list_filter = ['is_active', 'is_featured', 'category', 'created_at']
    search_fields = ['name', 'sku', 'description']
    prepopulated_fields = {'slug': ('name',)}
    inlines = [ProductImageInline]


@admin.register(ProductReview)
class ProductReviewAdmin(admin.ModelAdmin):
    list_display = ['product', 'user', 'rating', 'is_approved', 'is_verified_purchase', 'created_at']
    list_filter = ['is_approved', 'is_verified_purchase', 'rating', 'created_at']
    search_fields = ['product__name', 'user__email', 'title', 'comment']
