from django.db import migrations


class Migration(migrations.Migration):
    dependencies = [
        ("product", "0001_initial"),
    ]

    operations = [
        migrations.RunSQL(
            sql=(
                "CREATE TABLE IF NOT EXISTS \"product_productreview\" ("
                "\"id\" integer NOT NULL PRIMARY KEY AUTOINCREMENT, "
                "\"product_id\" bigint NOT NULL REFERENCES \"product_product\" (\"id\") DEFERRABLE INITIALLY DEFERRED, "
                "\"user_id\" bigint NOT NULL REFERENCES \"superadmin_userprofile\" (\"id\") DEFERRABLE INITIALLY DEFERRED, "
                "\"rating\" integer NOT NULL, "
                "\"title\" varchar(255) NOT NULL, "
                "\"comment\" text NOT NULL, "
                "\"is_verified_purchase\" bool NOT NULL, "
                "\"is_approved\" bool NOT NULL, "
                "\"created_at\" datetime NOT NULL, "
                "\"updated_at\" datetime NOT NULL, "
                "CONSTRAINT \"product_productreview_product_id_user_id_uniq\" UNIQUE (\"product_id\", \"user_id\")"
                ")"
            ),
            reverse_sql="DROP TABLE IF EXISTS \"product_productreview\"",
        ),
    ]
