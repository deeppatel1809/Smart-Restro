from django.db import models
from django.db.models.signals import post_save, post_delete
from django.dispatch import receiver

unit_choices = [
    ('g', 'g'),
    ('ml', 'ml'),
    ('pcs', 'pcs'),
]

class Restaurant(models.Model):
    restaurant_id = models.AutoField(primary_key=True)
    email = models.EmailField(unique=True)
    name = models.CharField(max_length=100)
    password = models.CharField(max_length=100)

    def __str__(self):
        return self.name

class Category(models.Model):
    restaurant = models.ForeignKey(Restaurant, on_delete=models.CASCADE)
    name = models.CharField(max_length=100)

    class Meta:
        unique_together = ('restaurant', 'name')

    def __str__(self):
        return f"{self.name} ({self.restaurant.restaurant_id})"

class MenuItem(models.Model):
    restaurant = models.ForeignKey(Restaurant, on_delete=models.CASCADE)
    name = models.CharField(max_length=100)
    description = models.TextField()
    price = models.DecimalField(max_digits=10, decimal_places=2)
    category = models.ForeignKey(Category, on_delete=models.CASCADE)

    class Meta:
        unique_together = ('restaurant', 'name')

    def __str__(self):
        return f"{self.name} ({self.restaurant.restaurant_id})"

class Ingredient(models.Model):
    restaurant = models.ForeignKey(Restaurant, on_delete=models.CASCADE)
    name = models.CharField(max_length=100)
    unit = models.CharField(max_length=10, choices=unit_choices)
    shelf_life = models.PositiveIntegerField(default=0)
    threshold = models.DecimalField(max_digits=10, decimal_places=2, default=0.00)

    class Meta:
        unique_together = ('restaurant', 'name')

    def __str__(self):
        return f"{self.name} ({self.restaurant.restaurant_id})"

class PantryItem(models.Model):
    restaurant = models.ForeignKey(Restaurant, on_delete=models.CASCADE)
    ingredient = models.OneToOneField(Ingredient, on_delete=models.CASCADE)
    quantity = models.DecimalField(max_digits=10, decimal_places=2)
    last_updated = models.DateTimeField(auto_now=True)

    class Meta:
        unique_together = ('restaurant', 'ingredient')

    def __str__(self):
        return f"{self.ingredient.name} - {self.quantity} {self.ingredient.unit}"
    
class PredictedGrocery(models.Model):
    restaurant = models.ForeignKey(Restaurant, on_delete=models.CASCADE)
    ingredient = models.ForeignKey(Ingredient, on_delete=models.CASCADE)
    predicted_quantity = models.DecimalField(max_digits=10, decimal_places=2)
    to_purchase = models.DecimalField(max_digits=10, decimal_places=2)
    predicted_on = models.DateTimeField(auto_now_add=True)
    is_resolved = models.BooleanField(default=False)
    is_in_purchase = models.BooleanField(default=False)

    class Meta:
        unique_together = ('restaurant', 'ingredient', 'predicted_on')

    def __str__(self):
        return f"{self.ingredient.name} ({self.predicted_quantity} {self.ingredient.unit}) - {self.restaurant.name}"

class IngredientQuantity(models.Model):
    restaurant = models.ForeignKey(Restaurant, on_delete=models.CASCADE)
    menu_item = models.ForeignKey(MenuItem, on_delete=models.CASCADE)
    ingredient = models.ForeignKey(Ingredient, on_delete=models.CASCADE)
    quantity = models.DecimalField(max_digits=10, decimal_places=2)
    unit = models.CharField(max_length=10, choices=unit_choices)

    class Meta:
        unique_together = ('restaurant', 'menu_item', 'ingredient')

    def __str__(self):
        return f"{self.quantity} {self.unit} of {self.ingredient.name} in {self.menu_item.name}"

class Notification(models.Model):
    restaurant = models.ForeignKey(Restaurant, on_delete=models.CASCADE)
    title = models.CharField(max_length=100)
    message = models.TextField()
    is_read = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"Notification for {self.restaurant.name}: {self.title}"

class Order(models.Model):
    restaurant = models.ForeignKey(Restaurant, on_delete=models.CASCADE)
    order_id = models.PositiveIntegerField()
    order_date = models.DateTimeField(auto_now_add=True)
    total_price = models.DecimalField(max_digits=10, decimal_places=2, default=0.00, editable=False)

    class Meta:
        unique_together = ('restaurant', 'order_id')

    def save(self, *args, **kwargs):
        if not self.order_id:
            last_order = Order.objects.filter(restaurant=self.restaurant).order_by('-order_id').first()
            self.order_id = 1 if not last_order else last_order.order_id + 1
        super().save(*args, **kwargs)

    def __str__(self):
        return f"Order {self.order_id} ({self.restaurant.restaurant_id})"

class OrderItem(models.Model):
    restaurant = models.ForeignKey(Restaurant, on_delete=models.CASCADE)
    order = models.ForeignKey(Order, on_delete=models.CASCADE)
    menu_item = models.ForeignKey(MenuItem, on_delete=models.SET_NULL, null=True, blank=True)
    menu_item_name = models.CharField(max_length=100, editable=False)
    quantity = models.PositiveIntegerField()
    rate = models.DecimalField(max_digits=10, decimal_places=2, editable=False)
    price = models.DecimalField(max_digits=10, decimal_places=2, editable=False)

    class Meta:
        unique_together = ('restaurant', 'order', 'menu_item_name')

    def save(self, *args, **kwargs):
        if self.menu_item:
            self.menu_item_name = self.menu_item.name
            self.rate = self.menu_item.price
        self.price = self.rate * self.quantity
        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.quantity} x {self.menu_item_name} for Order #{self.order.order_id}"

@receiver([post_save, post_delete], sender=OrderItem)
def update_order_total_price(sender, instance, **kwargs):
    order = instance.order
    total = sum(item.price for item in order.orderitem_set.all())
    order.total_price = total
    order.save(update_fields=['total_price'])
