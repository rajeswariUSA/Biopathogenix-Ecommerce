from django.db import migrations


def seed_navigation(apps, schema_editor):
    NavigationGroup = apps.get_model("navigation", "NavigationGroup")
    NavigationItem = apps.get_model("navigation", "NavigationItem")

    groups = {
        "services": {
            "title": "Services",
            "order": 1,
            "items": [
                ("Biobank Validation Services", "/services/biobank-validation-services", 1),
                ("Custom Kit Development", "/services/custom-kit-development", 2),
                ("Assay Development", "/services/assay-development", 3),
            ],
        },
        "resources": {
            "title": "Resources",
            "order": 2,
            "items": [
                ("Blog / Learning Center", "/learning-center", 1),
                ("Product Sheets (PDF Hub)", "/resources/product-sheets", 2),
                ("Protocols & Guides", "/resources/protocols-guides", 3),
                ("FAQs", "/resources/faqs", 4),
                ("Webinars / Events / Training", "/resources/webinars-events-training", 5),
            ],
        },
        "about": {
            "title": "About",
            "order": 3,
            "items": [
                ("Our Story", "/about/our-story", 1),
                ("Manufacturing & Quality", "/about/manufacturing-quality", 2),
                ("Leadership / PR", "/about/leadership-pr", 3),
                ("Careers", "/about/careers", 4),
                ("Contact", "/contact", 5),
            ],
        },
    }

    for slug, group_data in groups.items():
        group, _ = NavigationGroup.objects.get_or_create(
            slug=slug,
            defaults={
                "title": group_data["title"],
                "order": group_data["order"],
                "is_active": True,
            },
        )
        for title, url, order in group_data["items"]:
            NavigationItem.objects.get_or_create(
                group=group,
                title=title,
                defaults={
                    "url": url,
                    "order": order,
                    "is_active": True,
                    "open_in_new_tab": False,
                },
            )


def unseed_navigation(apps, schema_editor):
    NavigationGroup = apps.get_model("navigation", "NavigationGroup")
    NavigationGroup.objects.filter(slug__in=["services", "resources", "about"]).delete()


class Migration(migrations.Migration):
    dependencies = [
        ("navigation", "0001_initial"),
    ]

    operations = [
        migrations.RunPython(seed_navigation, unseed_navigation),
    ]
