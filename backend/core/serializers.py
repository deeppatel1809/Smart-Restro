from rest_framework import serializers
from .models import Ingredient, PantryItem, PredictedGrocery, MenuItem, IngredientQuantity, Notification, Category, Order, OrderItem, Restaurant

class RestaurantSerializer(serializers.ModelSerializer):
    
    class Meta:
        model = Restaurant
        fields = '__all__'

class CategorySerializer(serializers.ModelSerializer):

    class Meta:
        model = Category
        fields = '__all__'

class MenuItemSerializer(serializers.ModelSerializer):

    category = CategorySerializer()

    class Meta:
        model = MenuItem
        fields = '__all__'

class MenuItemNameSerializer(serializers.ModelSerializer):

    class Meta:
        model = MenuItem
        fields = ['name']

class IngredientSerializer(serializers.ModelSerializer):

    class Meta:
        model = Ingredient
        fields = '__all__'

class IngredientNameSerializer(serializers.ModelSerializer):

    class Meta:
        model = Ingredient
        fields = ['name']

class PantryItemSerializer(serializers.ModelSerializer):

    ingredient = IngredientSerializer()

    class Meta:
        model = PantryItem
        fields = '__all__'

class PredictedGrocerySerializer(serializers.ModelSerializer):

    ingredient = IngredientSerializer()

    class Meta:
        model = PredictedGrocery
        fields = '__all__'

class IngredientQuantitySerializer(serializers.ModelSerializer):

    menu_item = MenuItemNameSerializer()
    ingredient = IngredientNameSerializer()

    class Meta:
        model = IngredientQuantity
        fields = '__all__'

class NotificationSerializer(serializers.ModelSerializer):

    class Meta:
        model = Notification
        fields = '__all__'

class OrderSerializer(serializers.ModelSerializer):
    
    class Meta:
        model = Order
        fields = '__all__'

class OrderItemSerializer(serializers.ModelSerializer):

    menu_item = MenuItemNameSerializer()

    class Meta:
        model = OrderItem
        fields = '__all__'
