from django.urls import path
from . import views

urlpatterns = [
    path('', views.home_page),
    path('restro/', views.restro_list),
    path('menu/', views.menu_item_view_create),
    path('menu/<int:id>/', views.menu_item_update_delete),
    path('category/', views.category_view_create),
    path('category/<str:category_name>/', views.category_delete),
    path('pantry/', views.pantry_view_create),
    path('pantry/<int:id>/', views.pantry_update_delete),
    path('ingredient/', views.ingredient_view_create),
    path('ingredientquantity/', views.ingredient_quantity_view_create),
    path('ingredientquantity/<int:id>/', views.ingredient_quantity_update_delete),
    path('notification/', views.notification_view),
    path('notification/<int:id>/', views.notification_update),
    path('order/', views.order_view_create),
    path('orderitem/', views.order_item_view),
    path('predict/', views.predict_view_update),
    path('predict/<int:id>/', views.predict_update),
    path('purchase/<int:id>/', views.purchase_update),
    path('purchase/', views.purchase_update_all),
    path('plot/<str:plot_type>/', views.plot),
    path('insight/', views.insight_view),
]
