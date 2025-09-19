import os
import django

os.environ.setdefault("DJANGO_SETTINGS_MODULE", "SmartRestroBackend.settings")
django.setup()

from django.db import connection
from core.models import (
    OrderItem, Order, IngredientQuantity, MenuItem,
    PantryItem, Ingredient, Category, PredictedGrocery, Notification
)

table_names = [
    "core_orderitem",
    "core_order",
    "core_ingredientquantity",
    "core_menuitem",
    "core_pantryitem",
    "core_ingredient",
    "core_category",
    "core_predictedgrocery",
    "core_notification"
]

with connection.cursor() as cursor:
    print("Disabling foreign key constraints")
    cursor.execute("PRAGMA foreign_keys = OFF;")

    for table in table_names:
        print(f"Deleting from {table}...")
        cursor.execute(f"DELETE FROM {table};")
        cursor.execute(f"DELETE FROM sqlite_sequence WHERE name='{table}';")

    print("Re-enabling foreign key constraints...")
    cursor.execute("PRAGMA foreign_keys = ON;")

print("All records deleted")
