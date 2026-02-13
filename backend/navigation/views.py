from django.db.models import Prefetch
from rest_framework import generics
from rest_framework.permissions import AllowAny

from .models import NavigationGroup, NavigationItem
from .serializers import NavigationGroupSerializer


class NavigationMenuListView(generics.ListAPIView):
    serializer_class = NavigationGroupSerializer
    permission_classes = [AllowAny]

    def get_queryset(self):
        item_queryset = NavigationItem.objects.filter(is_active=True).order_by("order", "title")
        return (
            NavigationGroup.objects.filter(is_active=True)
            .order_by("order", "title")
            .prefetch_related(Prefetch("items", queryset=item_queryset))
        )
