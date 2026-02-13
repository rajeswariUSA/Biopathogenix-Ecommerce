from django.contrib import admin

from .models import NavigationGroup, NavigationItem


class NavigationItemInline(admin.TabularInline):
    model = NavigationItem
    extra = 0
    fields = ("title", "url", "order", "is_active", "open_in_new_tab")
    ordering = ("order", "title")


@admin.register(NavigationGroup)
class NavigationGroupAdmin(admin.ModelAdmin):
    list_display = ("title", "slug", "order", "is_active")
    list_filter = ("is_active",)
    search_fields = ("title", "slug")
    ordering = ("order", "title")
    inlines = [NavigationItemInline]


@admin.register(NavigationItem)
class NavigationItemAdmin(admin.ModelAdmin):
    list_display = ("title", "group", "url", "order", "is_active", "open_in_new_tab")
    list_filter = ("group", "is_active")
    search_fields = ("title", "url")
    ordering = ("group__order", "order", "title")
