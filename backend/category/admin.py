from django.contrib import admin
from django.utils.html import format_html

from .models import Category


@admin.register(Category)
class CategoryAdmin(admin.ModelAdmin):
	list_display = ["name", "slug", "is_active", "icon_preview", "updated_at"]
	list_filter = ["is_active", "created_at", "updated_at"]
	search_fields = ["name", "slug"]
	prepopulated_fields = {"slug": ("name",)}
	readonly_fields = ["icon_preview", "created_at", "updated_at"]
	fieldsets = (
		("Category", {"fields": ("name", "slug", "icon", "icon_preview", "is_active")}),
		("Timestamps", {"fields": ("created_at", "updated_at")}),
	)

	def icon_preview(self, obj):
		if not obj.icon:
			return ""
		return format_html(
			'<img src="{}" alt="{}" style="height: 40px; width: 40px; object-fit: contain;" />',
			obj.icon,
			obj.name,
		)

	icon_preview.short_description = "Icon"
