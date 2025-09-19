from django.contrib import admin
from .models import (
    Restaurant,
    Ingredient, PantryItem, PredictedGrocery, MenuItem, IngredientQuantity, Notification,
    Category, Order, OrderItem
)

class RestaurantAdmin(admin.ModelAdmin):
    list_display = ('restaurant_id', 'email', 'name')
    search_fields = ('restaurant_id', 'email', 'name')
    exclude = ('password',)

admin.site.register(Restaurant, RestaurantAdmin)

class CategoryAdmin(admin.ModelAdmin):
    list_display = ('name',)
    search_fields = ('name',)
    ordering = ('name',)

admin.site.register(Category, CategoryAdmin)

class MenuItemAdmin(admin.ModelAdmin):
    list_display = ('name', 'price', 'category', 'description')
    search_fields = ('name', 'category__name')
    list_filter = ('category',)

admin.site.register(MenuItem, MenuItemAdmin)

class IngredientAdmin(admin.ModelAdmin):
    list_display = ('name', 'unit', 'shelf_life', 'threshold')
    search_fields = ('name',)
    ordering = ('name',)

admin.site.register(Ingredient, IngredientAdmin)

class PantryItemAdmin(admin.ModelAdmin):
    list_display = ('ingredient', 'get_unit', 'quantity', 'last_updated')
    search_fields = ('ingredient__name',)

    def get_unit(self, obj):
        return obj.ingredient.unit
    get_unit.short_description = 'Unit'

admin.site.register(PantryItem, PantryItemAdmin)

class PredictedGroceryAdmin(admin.ModelAdmin):
    list_display = ('ingredient', 'restaurant', 'predicted_quantity', 'to_purchase', 'predicted_on', 'is_resolved', 'is_in_purchase')
    search_fields = ('ingredient__name', 'restaurant__name')
    list_filter = ('is_resolved', 'is_in_purchase', 'predicted_on', 'restaurant')
    ordering = ('-predicted_on',)

admin.site.register(PredictedGrocery, PredictedGroceryAdmin)

class IngredientQuantityAdmin(admin.ModelAdmin):
    list_display = ('menu_item', 'ingredient', 'quantity', 'unit')
    search_fields = ('menu_item__name', 'ingredient__name')
    list_filter = ('unit', 'ingredient')

admin.site.register(IngredientQuantity, IngredientQuantityAdmin)

class NotificationAdmin(admin.ModelAdmin):
    list_display = ('restaurant', 'message', 'created_at')
    search_fields = ('restaurant__restaurant_id', 'message')

admin.site.register(Notification, NotificationAdmin)

class OrderAdmin(admin.ModelAdmin):
    list_display = ('order_id', 'restaurant', 'order_date', 'total_price')
    search_fields = ('order_id', 'restaurant__restaurant_id')
    ordering = ('-order_date',)
    date_hierarchy = 'order_date'

admin.site.register(Order, OrderAdmin)

class OrderItemAdmin(admin.ModelAdmin):
    list_display = ('get_order_id', 'menu_item_name', 'quantity', 'rate', 'price')
    search_fields = ('order__order_id', 'menu_item_name')
    list_filter = ('order__order_date',)
    readonly_fields = ('menu_item_name', 'rate', 'price')

    def get_order_id(self, obj):
        return obj.order.order_id
    get_order_id.short_description = 'Order ID'

admin.site.register(OrderItem, OrderItemAdmin)
