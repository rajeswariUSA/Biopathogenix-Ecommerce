from django.core.management.base import BaseCommand
from django.utils.text import slugify

from category.models import Category


class Command(BaseCommand):
    help = "Seed product categories used by the frontend menu."

    def handle(self, *args, **options):
        categories = [
            {
                "name": "PCR Kits & Panels",
                "icon": "/images/menu/pcr-reagents.png",
            },
            {
                "name": "Extraction & Sample Prep",
                "icon": "/images/menu/dna-rna-extraction.png",
            },
            {
                "name": "Controls & Standards",
                "icon": "/images/menu/quality-control.png",
            },
            {
                "name": "Quality Control",
                "icon": "/images/menu/quality-control.png",
            },
            {
                "name": "Consumable and Lab Supplies",
                "icon": "/images/menu/pcr-lab-consumables.png",
            },
            {
                "name": "PPE",
                "icon": "/images/menu/ppe.png",
            },
            {
                "name": "New Arrivals",
                "icon": "/images/menu/collection-supplies.png",
            },
        ]

        created_count = 0
        updated_count = 0

        for entry in categories:
            name = entry["name"]
            icon = entry["icon"]
            base_slug = slugify(name) or "category"
            slug = base_slug
            counter = 2
            while Category.objects.filter(slug=slug).exclude(name__iexact=name).exists():
                slug = f"{base_slug}-{counter}"
                counter += 1

            category, created = Category.objects.get_or_create(
                name=name,
                defaults={"slug": slug, "icon": icon, "is_active": True},
            )

            if created:
                created_count += 1
                continue

            changes = []
            if category.slug != slug:
                category.slug = slug
                changes.append("slug")
            if category.icon != icon:
                category.icon = icon
                changes.append("icon")
            if not category.is_active:
                category.is_active = True
                changes.append("is_active")

            if changes:
                category.save(update_fields=changes)
                updated_count += 1

        self.stdout.write(
            self.style.SUCCESS(
                f"Seed complete. Created: {created_count}, Updated: {updated_count}."
            )
        )
