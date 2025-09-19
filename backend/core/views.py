from genericpath import exists
from pyexpat.errors import messages
from rest_framework.response import Response
from rest_framework.decorators import api_view
from rest_framework import status
from .models import Ingredient, MenuItem, PantryItem, PredictedGrocery, Category, IngredientQuantity, Notification, Order, OrderItem, Restaurant
from .serializers import IngredientSerializer, MenuItemSerializer, PantryItemSerializer, PredictedGrocerySerializer, IngredientQuantitySerializer, NotificationSerializer, CategorySerializer, OrderSerializer, OrderItemSerializer, RestaurantSerializer
from django.http import JsonResponse
from . import plts
from . import insights
from decimal import Decimal
from .signals import ingredient_prediction_queue

@api_view(['GET'])
def home_page(request):
    return Response({'message': 'Welcome to the Grocery Prediction API!'})

@api_view(['GET', 'POST'])
def restro_list(request):
    if request.method == 'GET':
        restros = Restaurant.objects.all()
        serializer = RestaurantSerializer(restros, many=True)
        return Response(serializer.data)

    elif request.method == 'POST':
        data = request.data
        if Restaurant.objects.filter(email=data.get('email').strip()).exists():
            return Response({'error': 'Restaurant with this email already exists'}, status=status.HTTP_409_CONFLICT)

        valid = True

        password = data.get('password').strip()

        if len(password) < 8 or len(password) > 16 or not any(char.isdigit() for char in password) or not any(char.isupper() for char in password) or not any(char.islower() for char in password) or not any(char in '!@#$%^&*()-_+=<>?/' for char in password):
            valid = False

        if not valid:
            return Response({'error': "Password is invalid."}, status=status.HTTP_400_BAD_REQUEST)

        restro = Restaurant.objects.create(
            email=data.get('email').strip(),
            name=data.get('name').strip(),
            password=password
        )

        serializer = RestaurantSerializer(restro)
        return Response(serializer.data, status=status.HTTP_201_CREATED)

@api_view(['GET', 'POST'])
def menu_item_view_create(request):
    restro_id = request.GET.get('restaurant')

    if request.method == 'GET':
        menu_items = MenuItem.objects.all()
        if restro_id:
            menu_items = menu_items.filter(restaurant__restaurant_id=restro_id)
        serializer = MenuItemSerializer(menu_items, many=True)
        return Response(serializer.data)

    elif request.method == 'POST':
        data = request.data
        restro = Restaurant.objects.get(restaurant_id=data.get('restaurant'))
        category_name = data.get('category')['name']
        category_obj, _ = Category.objects.get_or_create(name=category_name.strip(), restaurant=restro)

        if MenuItem.objects.filter(name__iexact=data.get('name').strip(), restaurant=restro).exists():
            return Response({'error': 'Menu item with this name already exists in this restaurant.'}, status=status.HTTP_409_CONFLICT)

        menu_item = MenuItem.objects.create(
            name=data.get('name').strip(),
            description=data.get('description', '').strip(),
            price=float(data.get('price')),
            category=category_obj,
            restaurant=restro
        )

        serializer = MenuItemSerializer(menu_item)
        return Response(serializer.data, status=status.HTTP_201_CREATED)

@api_view(['PUT', 'DELETE'])
def menu_item_update_delete(request, id):
    try:
        menu_item = MenuItem.objects.get(id=id)
    except MenuItem.DoesNotExist:
        return Response({'error': 'Menu item not found'}, status=status.HTTP_404_NOT_FOUND)

    if request.method == 'PUT':
        data = request.data
        category_name = data.get('category')['name']
        restro = Restaurant.objects.get(restaurant_id=data.get('restaurant'))
        category_obj, _ = Category.objects.get_or_create(name=category_name.strip(), restaurant=restro)

        new_name = data.get('name').strip()

        if MenuItem.objects.filter(name__iexact=new_name, restaurant=restro).exclude(id=menu_item.id).exists():
            return Response({'error': 'Another menu item with this name already exists.'},status=status.HTTP_409_CONFLICT)

        menu_item.name = new_name
        menu_item.description = data.get('description').strip()
        menu_item.price = data.get('price')
        menu_item.category = category_obj
        menu_item.restaurant = restro
        menu_item.save()

        serializer = MenuItemSerializer(menu_item)
        return Response(serializer.data, status=status.HTTP_200_OK)

    elif request.method == 'DELETE':
        menu_item.delete()
        return Response({'message': 'Item deleted successfully'}, status=status.HTTP_204_NO_CONTENT)

@api_view(['GET', 'POST'])
def category_view_create(request):
    restro_id = request.GET.get('restaurant')

    if request.method == 'GET':
        categories = Category.objects.all()
        if restro_id:
            categories = categories.filter(restaurant__restaurant_id=restro_id)

        preferred_order = [
            "Starters", "Soups", "Salads", "South Indian", "Chinese Fusion", "Mexican",
            "Main Course", "Indian Breads", "Rice & Biryani", "Pizza & Pasta",
            "Sandwiches & Burgers", "Street Food", "Desserts", "Beverages"
        ]

        serializer = CategorySerializer(categories, many=True)

        def get_order_index(cat):
            try:
                return preferred_order.index(cat['name'])
            except ValueError:
                return len(preferred_order) + 1
        
        sorted_data = sorted(serializer.data, key=get_order_index)

        return Response(sorted_data)

    elif request.method == 'POST':
        data = request.data
        restro = Restaurant.objects.get(restaurant_id=data.get('restaurant'))
        category_name = data.get('category')

        if Category.objects.filter(name__iexact=category_name.strip(), restaurant=restro).exists():
            return Response({'error': 'Category already exists'}, status=status.HTTP_409_CONFLICT)

        category_item = Category.objects.create(name=category_name.strip(), restaurant=restro)
        serializer = CategorySerializer(category_item)
        return Response(serializer.data, status=status.HTTP_201_CREATED)
    
@api_view(['DELETE'])
def category_delete(request, category_name):
    restro_id = request.GET.get('restaurant')
    try:
        category = Category.objects.get(name=category_name, restaurant__restaurant_id=restro_id)
        category.delete()
        return Response({'message': 'Category deleted successfully'}, status=status.HTTP_204_NO_CONTENT)
    except Category.DoesNotExist:
        return Response({'error': 'Category not found'}, status=status.HTTP_404_NOT_FOUND)

@api_view(['GET', 'POST'])
def pantry_view_create(request):
    restro_id = request.GET.get('restaurant')

    if request.method == 'GET':
        pantry_items = PantryItem.objects.all()
        if restro_id:
            pantry_items = pantry_items.filter(restaurant__restaurant_id=restro_id)
        serializer = PantryItemSerializer(pantry_items, many=True)
        return Response(serializer.data)

    elif request.method == 'POST':
        data = request.data
        restro = Restaurant.objects.get(restaurant_id=data.get('restaurant'))
        ingredient_name = data.get('ingredient')['name']
        ingredient_obj, _ = Ingredient.objects.get_or_create(
            name=ingredient_name.strip(),
            restaurant=restro
        )
        qty = float(data.get('quantity'))
        pantry_item, created = PantryItem.objects.get_or_create(
            ingredient=ingredient_obj,
            restaurant=restro,
            defaults={'quantity': qty}
        )

        exists = PredictedGrocery.objects.filter(
            ingredient=ingredient_obj,
            restaurant=ingredient_obj.restaurant,
            is_resolved=False,
        ).exists()

        if exists:
            pg = PredictedGrocery.objects.get(
                ingredient=ingredient_obj,
                restaurant=ingredient_obj.restaurant,
                is_resolved=False,
            )

            if pg.to_purchase > qty:
                pg.to_purchase -= Decimal(qty)
                pg.save()
            else:
                pg.delete()

        if not created:
            pantry_item.quantity += Decimal(qty)
            pantry_item.save()
            return Response(status=status.HTTP_200_OK)
        else:
            serializer = PantryItemSerializer(pantry_item)
            return Response(serializer.data, status=status.HTTP_201_CREATED)

@api_view(['PUT', 'DELETE'])
def pantry_update_delete(request, id):
    try:
        pantry_item = PantryItem.objects.get(id=id)
    except PantryItem.DoesNotExist:
        return Response({'error': 'Pantry item not found'}, status=status.HTTP_404_NOT_FOUND)

    if request.method == 'PUT':
        data = request.data
        ingredient = data.get('ingredient')
        ingredient_name = ingredient['name']
        ingredient_self_life = ingredient['shelf_life']
        ingredient_threshold = ingredient['threshold']

        restro = Restaurant.objects.get(restaurant_id=data.get('restaurant'))
        ingredient_obj = Ingredient.objects.get(
            name=ingredient_name.strip(),
            restaurant=restro
        )

        ingredient_obj.shelf_life = Decimal(ingredient_self_life)
        ingredient_obj.threshold = Decimal(ingredient_threshold)
        ingredient_obj.save()

        pantry_item.ingredient = ingredient_obj
        old_qty = pantry_item.quantity
        if data.get('unit').strip() == "kg" or data.get('unit').strip() == "l":
            qty = Decimal(str(data.get('quantity'))) * 1000
        else:
            qty = Decimal(str(data.get('quantity')))

        pantry_item.quantity = qty
        pantry_item.save()

        if old_qty < qty:
            difference = qty - old_qty

            exists = PredictedGrocery.objects.filter(
                ingredient=ingredient_obj,
                restaurant=ingredient_obj.restaurant,
                is_resolved=False,
            ).exists()

            if exists:
                pg = PredictedGrocery.objects.get(
                    ingredient=ingredient_obj,
                    restaurant=ingredient_obj.restaurant,
                    is_resolved=False,
                )

                if pg.to_purchase > difference:
                    pg.to_purchase -= Decimal(difference)
                    pg.save()
                else:
                    pg.delete()

        serializer = PantryItemSerializer(pantry_item)
        return Response(serializer.data, status=status.HTTP_200_OK)

    elif request.method == 'DELETE':
        pantry_item.delete()
        return Response({'message': 'Item deleted successfully'}, status=status.HTTP_204_NO_CONTENT)

@api_view(['GET', 'POST'])
def ingredient_view_create(request):
    restro_id = request.GET.get('restaurant')
    if request.method == 'GET':
        if restro_id:
            ingredients = Ingredient.objects.filter(restaurant__restaurant_id=restro_id)
        else:
            ingredients = Ingredient.objects.all()
        serializer = IngredientSerializer(ingredients, many=True)
        return Response(serializer.data)
    
    elif request.method == 'POST':
        data = request.data
        restro = Restaurant.objects.get(restaurant_id=data.get('restaurant'))
        name = data.get('name')
        unit = data.get('unit')
        shelf_life = data.get('shelf_life')
        threshold = data.get('threshold')

        if Ingredient.objects.filter(name__iexact=name.strip(), restaurant=restro).exists():
            return Response({'error': 'Ingredient already exists'}, status=status.HTTP_409_CONFLICT)

        ingredient = Ingredient.objects.create(
            name=name.strip(),
            unit=unit.strip(),
            shelf_life=shelf_life,
            threshold=threshold,
            restaurant=restro
        )

        serializer = IngredientSerializer(ingredient)
        return Response(serializer.data, status=status.HTTP_201_CREATED)

@api_view(['GET', 'POST'])
def ingredient_quantity_view_create(request):
        if request.method == 'GET':
            menu_item_id = request.GET.get('menu')
            restro_id = request.GET.get('restaurant')
            
            queryset = IngredientQuantity.objects.all()
            
            if restro_id:
                queryset = queryset.filter(restaurant__restaurant_id=restro_id)
            
            if menu_item_id:
                queryset = queryset.filter(menu_item_id=menu_item_id)

            serializer = IngredientQuantitySerializer(queryset, many=True)
            return Response(serializer.data)
        
        elif request.method == 'POST':
            data = request.data
            try:
                restro = Restaurant.objects.get(restaurant_id=data.get('restaurant'))
                menu_item = MenuItem.objects.get(id=data.get('menu_item'), restaurant=restro)
                ingredient = Ingredient.objects.get(name=data.get('ingredient'), restaurant=restro)
            except (Restaurant.DoesNotExist, MenuItem.DoesNotExist, Ingredient.DoesNotExist):
                return Response({'error': 'Invalid restaurant, menu item or ingredient'}, status=status.HTTP_400_BAD_REQUEST)

            if IngredientQuantity.objects.filter(menu_item=menu_item, ingredient=ingredient, restaurant=restro).exists():
                return Response({'error': 'Ingredient already added to this recipe'}, status=status.HTTP_409_CONFLICT)

            iq = IngredientQuantity.objects.create(
                menu_item=menu_item,
                ingredient=ingredient,
                quantity=Decimal(str(data.get('quantity'))),
                unit=data.get('unit'),
                restaurant=restro
            )
            serializer = IngredientQuantitySerializer(iq)
            return Response(serializer.data, status=status.HTTP_201_CREATED)

@api_view(['PUT', 'DELETE'])
def ingredient_quantity_update_delete(request, id):
    try:
        iq = IngredientQuantity.objects.get(id=id)
    except IngredientQuantity.DoesNotExist:
        return Response({'error': 'IngredientQuantity not found'}, status=status.HTTP_404_NOT_FOUND)

    if request.method == 'PUT':
        data = request.data
        iq.quantity = Decimal(str(data.get('quantity')))
        iq.unit = data.get('unit')
        iq.save()
        serializer = IngredientQuantitySerializer(iq)
        return Response(serializer.data, status=status.HTTP_200_OK)

    elif request.method == 'DELETE':
        iq.delete()
        return Response({'message': 'Deleted successfully'}, status=status.HTTP_204_NO_CONTENT)
    
@api_view(['GET'])
def notification_view(request):
    if request.method == 'GET':
        restro_id = request.GET.get('restaurant')
        notifications = Notification.objects.filter(restaurant__restaurant_id=restro_id)
        serializer = NotificationSerializer(notifications, many=True)
        return Response(serializer.data)

@api_view(['PUT'])
def notification_update(request, id):
    try:
        restro_id = request.data.get('restaurant')
        notification = Notification.objects.get(id=id, restaurant__restaurant_id=restro_id)
    except Notification.DoesNotExist:
        return Response({'error': 'Notification not found'}, status=status.HTTP_404_NOT_FOUND)

    if request.method == 'PUT':
        notification.is_read = True
        notification.save()
        serializer = NotificationSerializer(notification)
        return Response(serializer.data, status=status.HTTP_200_OK)

@api_view(['GET', 'POST'])
def order_view_create(request):
    if request.method == 'GET':
        restro_id = request.GET.get('restaurant')
        queryset = Order.objects.all()
        if restro_id:
            queryset = queryset.filter(restaurant__restaurant_id=restro_id)
        serializer = OrderSerializer(queryset, many=True)
        return Response(serializer.data)

    elif request.method == 'POST':
        try:
            data = request.data
            restaurant_id = data.get('restaurant')
            items = data.get('items', [])

            restaurant = Restaurant.objects.get(pk=restaurant_id)

            order = Order.objects.create(
                restaurant=restaurant,
            )

            for item in items:
                menu_item_id = item.get('menuItemId')
                quantity = item.get('quantity')
                menu_item = MenuItem.objects.get(pk=menu_item_id)

                OrderItem.objects.create(
                    restaurant=restaurant,
                    order=order,
                    menu_item=menu_item,
                    quantity=quantity
                )

                iq_list = IngredientQuantity.objects.filter(menu_item=menu_item, restaurant=restaurant)

                for iq in iq_list:
                    required_qty = iq.quantity * quantity

                    try:
                        pantry_item = PantryItem.objects.get(ingredient=iq.ingredient, restaurant=restaurant)
                        
                        if pantry_item.quantity > required_qty:
                            pantry_item.quantity -= required_qty
                            pantry_item.save()
                        else:
                            pantry_item.delete()

                    except PantryItem.DoesNotExist:
                        ingredient_prediction_queue.add(iq.ingredient)

            order.refresh_from_db()                
            serializer = OrderSerializer(order)
            return Response(serializer.data, status=status.HTTP_201_CREATED)

        except Restaurant.DoesNotExist:
            return Response({'error': 'Invalid restaurant ID'}, status=status.HTTP_400_BAD_REQUEST)
        except MenuItem.DoesNotExist:
            return Response({'error': 'Invalid menu item ID'}, status=status.HTTP_400_BAD_REQUEST)
        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_400_BAD_REQUEST)

@api_view(['GET'])
def order_item_view(request):
    order_id = request.query_params.get('order')
    restro_id = request.GET.get('restaurant')
    if not order_id:
        return Response({"error": "Missing required query parameter: order_id"}, status=status.HTTP_400_BAD_REQUEST)

    order_items = OrderItem.objects.filter(order__order_id=order_id)

    if restro_id:
        order_items = order_items.filter(restaurant__restaurant_id=restro_id)

    serializer = OrderItemSerializer(order_items, many=True)
    return Response(serializer.data)

@api_view(['GET', 'PUT'])
def predict_view_update(request):
    if request.method == 'GET':
        restro_id = request.GET.get('restaurant')

        if not restro_id:
            return Response({'error': 'Missing restaurant ID'}, status=status.HTTP_400_BAD_REQUEST)

        try:
            restaurant = Restaurant.objects.get(restaurant_id=restro_id)
        except Restaurant.DoesNotExist:
            return Response({'error': 'Invalid restaurant ID'}, status=status.HTTP_404_NOT_FOUND)

        predictions = PredictedGrocery.objects.filter(
            restaurant=restaurant,
            is_resolved=False,
        ).order_by('-predicted_on')

        serializer = PredictedGrocerySerializer(predictions, many=True)
        return Response(serializer.data, status=status.HTTP_200_OK)
    
    elif request.method == 'PUT':
        restro_id = request.GET.get('restaurant')

        if not restro_id:
            return Response({'error': 'Missing restaurant ID'}, status=status.HTTP_400_BAD_REQUEST)

        try:
            predictions = PredictedGrocery.objects.filter(restaurant__restaurant_id=restro_id, is_resolved=False, is_in_purchase=True)
        except PredictedGrocery.DoesNotExist:
            return Response({'error': 'Prediction not found'}, status=status.HTTP_404_NOT_FOUND)

        restro = Restaurant.objects.get(restaurant_id=restro_id)

        for prediction in predictions:
            ingredient_obj, _ = Ingredient.objects.get_or_create(
                name=prediction.ingredient.name.strip(),
                restaurant=restro
            )

            qty = float(prediction.to_purchase)

            pantry_item, created = PantryItem.objects.get_or_create(
                ingredient=ingredient_obj,
                restaurant=restro,
                defaults={'quantity': qty}
            )

            if not created:
                pantry_item.quantity += Decimal(qty)
                pantry_item.save()

        predictions.update(is_resolved=True)

        return Response(status=status.HTTP_200_OK)

@api_view(['PUT'])
def predict_update(request, id):
    restro_id = request.GET.get('restaurant')

    if not restro_id:
        return Response({'error': 'Missing restaurant ID'}, status=status.HTTP_400_BAD_REQUEST)

    try:
        prediction = PredictedGrocery.objects.get(id=id, restaurant__restaurant_id=restro_id)
    except PredictedGrocery.DoesNotExist:
        return Response({'error': 'Prediction not found'}, status=status.HTTP_404_NOT_FOUND)

    restro = Restaurant.objects.get(restaurant_id=restro_id)

    ingredient_obj, _ = Ingredient.objects.get_or_create(
        name=prediction.ingredient.name.strip(),
        restaurant=restro
    )

    qty = float(prediction.to_purchase)

    pantry_item, created = PantryItem.objects.get_or_create(
        ingredient=ingredient_obj,
        restaurant=restro,
        defaults={'quantity': qty}
    )

    if not created:
        pantry_item.quantity += Decimal(qty)
        pantry_item.save()

    prediction.is_resolved = True
    prediction.save()

    serializer = PredictedGrocerySerializer(prediction)
    return Response(serializer.data, status=status.HTTP_200_OK)

@api_view(['PUT'])
def purchase_update(request, id):
    restro_id = request.data.get('restaurant')

    if not restro_id:
        return Response({'error': 'Missing restaurant ID'}, status=status.HTTP_400_BAD_REQUEST)

    try:
        purchase = PredictedGrocery.objects.get(id=id, restaurant__restaurant_id=restro_id)
    except PredictedGrocery.DoesNotExist:
        return Response({'error': 'Purchase not found'}, status=status.HTTP_404_NOT_FOUND)

    if 'in_purchase' in request.data:
        purchase.is_in_purchase = request.data['in_purchase']
    purchase.save()

    serializer = PredictedGrocerySerializer(purchase)
    return Response(serializer.data, status=status.HTTP_200_OK)

@api_view(['PUT'])
def purchase_update_all(request):
    restro_id = request.data.get('restaurant')

    if not restro_id:
        return Response({'error': 'Missing restaurant ID'}, status=status.HTTP_400_BAD_REQUEST)

    try:
        purchases = PredictedGrocery.objects.filter(restaurant__restaurant_id=restro_id, is_resolved=False)
    except PredictedGrocery.DoesNotExist:
        return Response({'error': 'Purchase not found'}, status=status.HTTP_404_NOT_FOUND)

    if 'in_purchase' in request.data:
        purchases.update(is_in_purchase=request.data['in_purchase'])

    serializer = PredictedGrocerySerializer(purchases, many=True)
    return Response(serializer.data, status=status.HTTP_200_OK)

@api_view(['GET'])
def trend_view(request, id):
    restro_id = request.GET.get('restaurant')

    if not restro_id:
        return Response({'error': 'Missing restaurant ID'}, status=status.HTTP_400_BAD_REQUEST)

@api_view(['GET'])
def plot(request, plot_type):
    filter_type = request.GET.get('filter', 'allTime')
    category = request.GET.get('category', 'starters')
    restaurant_id = int(request.GET.get('restaurant'))

    if not restaurant_id:
        return JsonResponse({'error': 'Missing restaurant ID'}, status=status.HTTP_400_BAD_REQUEST)

    try:
        if plot_type == 'total_amount_by_category':
            image = plts.total_amount_by_category(category, filter_type, restaurant_id)
        elif plot_type == 'total_quantity_by_category':
            image = plts.total_quantity_by_category(category, filter_type, restaurant_id)
        elif plot_type == 'total_amount_category':
            image = plts.total_amount_category(filter_type, restaurant_id)
        elif plot_type == 'total_quantity_category':
            image = plts.total_quantity_category(filter_type, restaurant_id)
        elif plot_type == 'plot_ingredient_usage':
            image = plts.plot_ingredient_usage(restaurant_id)
        elif plot_type == 'total_amount_month':
            image = plts.total_amount_month(restaurant_id)
        elif plot_type == 'total_amount_year':
            image = plts.total_amount_year(restaurant_id)
        elif plot_type == 'cumulative_revenue':
            image = plts.cumulative_revenue(restaurant_id)
        else:
            return JsonResponse({'error': 'Invalid plot type'}, status=status.HTTP_400_BAD_REQUEST)

        return JsonResponse({'image': image}, status=status.HTTP_200_OK)

    except Exception as e:
        return JsonResponse({'error': str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
    
@api_view(['GET'])
def insight_view(request):
    restro_id = request.GET.get('restaurant')

    if not restro_id:
        return JsonResponse({'error': 'Missing restaurant ID'}, status=status.HTTP_400_BAD_REQUEST)

    insight = insights.generate_insights(restro_id)
    return JsonResponse({'insight': insight}, status=status.HTTP_200_OK)
