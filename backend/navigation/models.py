from django.db import models


class NavigationGroup(models.Model):
    title = models.CharField(max_length=100)
    slug = models.SlugField(unique=True)
    order = models.PositiveIntegerField(default=0)
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ["order", "title"]

    def __str__(self) -> str:
        return self.title


class NavigationItem(models.Model):
    group = models.ForeignKey(
        NavigationGroup,
        related_name="items",
        on_delete=models.CASCADE,
    )
    title = models.CharField(max_length=120)
    url = models.CharField(max_length=255)
    order = models.PositiveIntegerField(default=0)
    is_active = models.BooleanField(default=True)
    open_in_new_tab = models.BooleanField(default=False)

    class Meta:
        ordering = ["order", "title"]

    def __str__(self) -> str:
        return f"{self.group.title} - {self.title}"
