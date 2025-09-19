import os
import django
import csv
from datetime import datetime
from decimal import Decimal
from django.utils import timezone

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'SmartRestroBackend.settings')
django.setup()

from core.models import (
    Ingredient, MenuItem, IngredientQuantity, Category,
    Order, OrderItem, Restaurant
)

def parse_and_format_datetime(raw_date_str):
    raw_date_str = raw_date_str.strip()
    if len(raw_date_str) == 10:
        raw_date_str += ' 00:00:00'
    naive_dt = datetime.strptime(raw_date_str, "%Y-%m-%d %H:%M:%S")
    return timezone.make_aware(naive_dt)

def to_decimal(val):
    try:
        return Decimal(str(val).strip())
    except:
        return Decimal('0.00')

RESTAURANT_ID = '1'
restaurant, _ = Restaurant.objects.get_or_create(
    restaurant_id=RESTAURANT_ID,
    email='restaurant1@gmail.com',
    name='Restaurant 1',
    password='Restro1@123'
)

menu_items = []
CSV_FILE = 'data/menu.csv'
with open(CSV_FILE, newline='', encoding='utf-8') as f:
    reader = csv.DictReader(f)
    for row in reader:
        try:
            cat, _ = Category.objects.get_or_create(
                restaurant=restaurant,
                name=row['Category'].strip()
            )
            menu_items.append(MenuItem(
                restaurant=restaurant,
                name=row['Name'].strip(),
                description=row.get('Description', '').strip(),
                price=to_decimal(row['Price']),
                category=cat
            ))
        except Exception as e:
            print(f"MenuItem error {row}: {e}")

MenuItem.objects.bulk_create(menu_items, ignore_conflicts=True)
print(f"Loaded {len(menu_items)} MenuItems")

ingredient_data = []
CSV_FILE = 'data/ingredient.csv'
with open(CSV_FILE, newline='', encoding='utf-8') as f:
    reader = csv.DictReader(f)
    for row in reader:
        try:
            ingredient_data.append(Ingredient(
                restaurant=restaurant,
                name=row['Ingredient'].strip(),
                unit=row['Unit'],
                shelf_life=int(row['Shelf_life']),
                threshold=to_decimal(row['Threshold'])
            ))
        except Exception as e:
            print(f"Ingredient error {row}: {e}")

Ingredient.objects.bulk_create(ingredient_data, ignore_conflicts=True)
print(f"Loaded {len(ingredient_data)} Ingredients")

ingredients_data = []
CSV_FILE = 'data/ingredients.csv'
with open(CSV_FILE, newline='', encoding='utf-8') as f:
    reader = csv.DictReader(f)
    for row in reader:
        try:
            menu = MenuItem.objects.get(name=row['Name'].strip(), restaurant=restaurant)
            ing = Ingredient.objects.get(name=row['Ingredient'].strip(), restaurant=restaurant)
            ingredients_data.append(IngredientQuantity(
                restaurant=restaurant,
                menu_item=menu,
                ingredient=ing,
                quantity=to_decimal(row['Quantity']),
                unit=row['Unit'].strip()
            ))
        except Exception as e:
            print(f"IngredientQuantity error {row}: {e}")

IngredientQuantity.objects.bulk_create(ingredients_data, ignore_conflicts=True)
print(f"Loaded {len(ingredients_data)} IngredientQuantities")

orders = []
CSV_FILE = 'data/order_summary.csv'
with open(CSV_FILE, newline='', encoding='utf-8') as f:
    reader = csv.DictReader(f)
    for row in reader:
        try:
            orders.append(Order(
                restaurant=restaurant,
                order_id=int(row['Id']),
                order_date=parse_and_format_datetime(row['Date']),
                total_price=to_decimal(row.get('Amount', 0))
            ))
        except Exception as e:
            print(f"Order error {row}: {e}")

Order.objects.bulk_create(orders, ignore_conflicts=True)
print(f"Loaded {len(orders)} Orders")

order_items = []
CSV_FILE = 'data/order_items.csv'
with open(CSV_FILE, newline='', encoding='utf-8') as f:
    reader = csv.DictReader(f)
    for row in reader:
        try:
            order = Order.objects.get(order_id=row['Id'], restaurant=restaurant)
            menu = MenuItem.objects.get(name=row['Name'].strip(), restaurant=restaurant)
            order_items.append(OrderItem(
                restaurant=restaurant,
                order=order,
                menu_item=menu,
                menu_item_name=menu.name,
                quantity=int(row['Quantity']),
                rate=menu.price,
                price=menu.price * int(row['Quantity'])
            ))
        except Exception as e:
            print(f"OrderItem error {row}: {e}")

OrderItem.objects.bulk_create(order_items, ignore_conflicts=True)
print(f"Loaded {len(order_items)} OrderItems")
