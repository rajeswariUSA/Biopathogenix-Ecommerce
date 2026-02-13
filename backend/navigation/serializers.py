from rest_framework import serializers

from .models import NavigationGroup, NavigationItem


class NavigationItemSerializer(serializers.ModelSerializer):
    class Meta:
        model = NavigationItem
        fields = [
            "id",
            "title",
            "url",
            "order",
            "open_in_new_tab",
        ]


class NavigationGroupSerializer(serializers.ModelSerializer):
    items = NavigationItemSerializer(many=True, read_only=True)

    class Meta:
        model = NavigationGroup
        fields = [
            "id",
            "title",
            "slug",
            "order",
            "items",
        ]
