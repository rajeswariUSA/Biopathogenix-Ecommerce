from rest_framework import serializers
from django.db import transaction
from django.utils.text import slugify
from .models import Category

class CategorySerializer(serializers.ModelSerializer):
    class Meta:
        model = Category
        fields = ['id', 'name', 'slug', 'icon', 'is_active', 'created_at', 'updated_at']

    def validate_name(self, value):
        # We use Category instead of category (case sensitive matching depends on DB, but unique=True in model handles most cases)
        if Category.objects.filter(name__iexact=value).exists():
            if self.instance and self.instance.name.lower() == value.lower():
                return value
            raise serializers.ValidationError("Category with this name already exists.")
        return value

    def validate_slug(self, value):
        if Category.objects.filter(slug__iexact=value).exists():
            if self.instance and self.instance.slug.lower() == value.lower():
                return value
            raise serializers.ValidationError("Category with this slug already exists.")
        return value

    def _generate_unique_slug(self, name, current_id=None):
        base_slug = slugify(name) or "category"
        slug = base_slug
        counter = 2
        while Category.objects.filter(slug=slug).exclude(pk=current_id).exists():
            slug = f"{base_slug}-{counter}"
            counter += 1
        return slug

    @transaction.atomic
    def create(self, validated_data):
        if not validated_data.get("slug"):
            validated_data["slug"] = self._generate_unique_slug(validated_data.get("name", ""))
        return Category.objects.create(**validated_data)

    @transaction.atomic
    def update(self, instance, validated_data):
        for attr, value in validated_data.items():
            setattr(instance, attr, value)
        if not instance.slug:
            instance.slug = self._generate_unique_slug(instance.name, current_id=instance.id)
        instance.save()
        return instance
