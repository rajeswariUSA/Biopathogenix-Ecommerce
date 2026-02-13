from django.contrib import admin
from .models import UserProfile


@admin.register(UserProfile)
class UserProfileAdmin(admin.ModelAdmin):
	list_display = (
		"email",
		"first_name",
		"last_name",
		"Town_City",
		"Country_and_State",
		"user_type",
		"role",
		"is_active",
		"is_staff",
		"date_joined",
	)
	list_filter = ("user_type", "role", "Country_and_State", "is_active", "is_staff")
	search_fields = ("email", "first_name", "last_name", "Company_name")
