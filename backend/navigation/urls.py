from django.urls import path

from .views import NavigationMenuListView

urlpatterns = [
    path("", NavigationMenuListView.as_view(), name="navigation-menu"),
]
