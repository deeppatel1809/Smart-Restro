from django.db.models.signals import post_save, post_delete
from django.dispatch import receiver
from .models import PantryItem
from .predict import check_for_prediction_ingredient
from queue import Queue
import threading

class IngredientPredictionQueue:
    def __init__(self):
        self.queue = Queue()

    def add(self, ingredient):
        self.queue.put(ingredient)

    def get(self):
        return self.queue.get()

    def size(self):
        return self.queue.qsize()

ingredient_prediction_queue = IngredientPredictionQueue()

def start_prediction():
    while True:
        ingredient = ingredient_prediction_queue.get()
        check_for_prediction_ingredient(ingredient)

@receiver(post_save, sender=PantryItem)
def pantry_saved(sender, instance, created, **kwargs):
    ingredient_prediction_queue.add(instance.ingredient)

@receiver(post_delete, sender=PantryItem)
def pantry_deleted(sender, instance, **kwargs):
    ingredient_prediction_queue.add(instance.ingredient)

threading.Thread(target=start_prediction, daemon=True).start()
