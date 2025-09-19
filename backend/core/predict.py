from collections import defaultdict
import joblib
import pandas as pd
import holidays
from datetime import date
from sklearn.metrics import r2_score
import numpy as np
from . import plts
from .models import PantryItem, PredictedGrocery, Notification
from django.utils import timezone
import math
from decimal import Decimal

def predict_ingredient(ingredient):
    restaurant_id = ingredient.restaurant.restaurant_id
    ingredient_name = ingredient.name
    shelf_life = int(ingredient.shelf_life)

    df, df1, df2, df3, df4, df5 = plts.fetch_dynamic_data()

    df = df[df['RestaurantId'] == restaurant_id]

    ingredient_usage_ts = defaultdict(float)

    for _, row in df.iterrows():
        item_name = row['Name']
        quantity_ordered = float(row['Quantity'])
        order_date = row['Date'].strftime('%Y-%m-%d')

        ingredients_for_item = df5[
            (df5['Name'] == item_name) & (df5['Ingredient'] == ingredient_name)
        ]

        for _, ingr_row in ingredients_for_item.iterrows():
            per_unit_qty = float(ingr_row['Quantity'])
            total_qty_used = quantity_ordered * per_unit_qty
            ingredient_usage_ts[(ingredient_name, order_date)] += total_qty_used

    ts_data = [
        {'ingredient': k[0], 'date': k[1], 'quantity': v}
        for k, v in ingredient_usage_ts.items()
    ]
    ts_df = pd.DataFrame(ts_data)

    if ts_df.empty:
        print(f"No time series data available for ingredient: {ingredient_name}.")
        return None
    
    ts_df['date'] = pd.to_datetime(ts_df['date'])
    ts_df.sort_values(by='date', inplace=True)

    df = ts_df.copy()
    df = df.sort_values(['ingredient', 'date'])

    bundle = joblib.load("model/global_ingredient_predictor.pkl")
    model = bundle['model']
    features = bundle['features']
    le = bundle['encoder']

    indian_holidays = holidays.India()
    df['is_holiday'] = df['date'].isin(indian_holidays).astype(int)
    df['is_weekend'] = df['date'].dt.dayofweek.isin([5, 6]).astype(int)
    df['dayofweek'] = df['date'].dt.dayofweek
    df['month'] = df['date'].dt.month
    df['day'] = df['date'].dt.day
    try:
        df['ingredient_code'] = le.transform(df['ingredient'])
    except Exception:
        print(f"No past data is available for {ingredient_name}.")
        return

    df.set_index('date', inplace=True)
    df['lag_1'] = df['quantity'].shift(1)
    df['lag_7'] = df['quantity'].shift(7)
    df['rolling_3'] = df['quantity'].rolling(3).mean()
    df['rolling_7'] = df['quantity'].rolling(7).mean()

    df.dropna(inplace=True)
    if df.empty:
        return None
    
    MIN_RECORDS_FOR_XGB = 30
    y_true = df['quantity'].values
    X = df[features]
    raw_count = len(df)

    if raw_count >= MIN_RECORDS_FOR_XGB:
        y_pred = model.predict(X)
        r2 = r2_score(y_true, y_pred)

        if r2 < 0.0:
            overall_mean = df['quantity'].mean()
            rolling_mean = df['quantity'].rolling(3).mean().fillna(overall_mean)
            y_pred = 0.5 * overall_mean + 0.5 * rolling_mean
            method = "MeanBlend"
            r2 = r2_score(y_true, y_pred)
        else:
            method = "XGBoost"
    else:
        overall_mean = df['quantity'].mean()
        rolling_mean = df['quantity'].rolling(3).mean().fillna(overall_mean)
        y_pred = 0.5 * overall_mean + 0.5 * rolling_mean
        method = "MeanBlend"
        r2 = r2_score(y_true, y_pred)
    
    last_date = date.today()
    future_dates = pd.date_range(start=last_date + pd.Timedelta(days=1), periods=shelf_life)
    future_df = pd.DataFrame({'date': future_dates})
    future_df['ingredient'] = ingredient_name
    future_df['is_holiday'] = future_df['date'].isin(indian_holidays).astype(int)
    future_df['is_weekend'] = future_df['date'].dt.dayofweek.isin([5, 6]).astype(int)
    future_df['dayofweek'] = future_df['date'].dt.dayofweek
    future_df['month'] = future_df['date'].dt.month
    future_df['day'] = future_df['date'].dt.day
    future_df['ingredient_code'] = le.transform([ingredient_name] * shelf_life)

    last_known = df.iloc[-1]
    for col in ['lag_1', 'lag_7', 'rolling_3', 'rolling_7']:
        future_df[col] = last_known[col]

    future_df.set_index('date', inplace=True)
    future_features_df = future_df[features]

    if not future_features_df.empty:
        if method == "XGBoost":
            future_pred = model.predict(future_features_df)
        else:
            overall_mean = df['quantity'].mean()
            rolling_mean = df['quantity'].rolling(3).mean().fillna(overall_mean)
            fallback = 0.5 * overall_mean + 0.5 * rolling_mean
            future_pred = np.repeat(fallback.iloc[-1], len(future_features_df))

        total_forecasted_quantity = future_pred.sum().round(0)
        return total_forecasted_quantity

    return None

def check_for_prediction_ingredient(ingredient):

    today = timezone.now().date()

    try:
        exists = PredictedGrocery.objects.filter(
            ingredient=ingredient,
            restaurant=ingredient.restaurant,
            is_resolved=False,
            predicted_on__date=today).exists()

        if exists:
            print(f"Prediction already exists for today for {ingredient.name} in {ingredient.restaurant.name}.")
            return
        
        pantry_item = PantryItem.objects.get(ingredient=ingredient, restaurant=ingredient.restaurant)

        if pantry_item.quantity < ingredient.threshold:
            predicted_quantity = predict_ingredient(ingredient)
        else:
            print(f"Pantry item for {ingredient.name} in {ingredient.restaurant.name} is sufficient.")
            return

    except PantryItem.DoesNotExist:
        pantry_item = None
        predicted_quantity = predict_ingredient(ingredient)

    try:
        if predicted_quantity is not None and predicted_quantity > 0:
            purchased_quantity = math.ceil(predicted_quantity) if pantry_item is None else math.ceil(predicted_quantity) - pantry_item.quantity
            if purchased_quantity > 0:
                pg, created = PredictedGrocery.objects.get_or_create(
                    restaurant=ingredient.restaurant,
                    ingredient=ingredient,
                    is_resolved=False,
                    defaults={
                        'predicted_quantity': Decimal(math.ceil(predicted_quantity)),
                        'to_purchase': Decimal(purchased_quantity),
                        'predicted_on': timezone.now(),
                        'is_in_purchase': False
                    }
                )

                if not created:
                    pg.predicted_quantity = Decimal(math.ceil(predicted_quantity))
                    pg.to_purchase = Decimal(purchased_quantity)
                    pg.predicted_on = timezone.now()
                    pg.save()

                print(f"Prediction saved {ingredient.name} in {ingredient.restaurant.name} : {predicted_quantity}")

                Notification.objects.create(
                    restaurant=ingredient.restaurant,
                    title=f"Smart Restro - New Prediction",
                    message=f"Your restaurant requirement of {ingredient.name} is been predicted.",
                )
        else:
            print(f"No prediction returned for {ingredient.name} in {ingredient.restaurant.name}")

    except Exception as e:
        print(f"Error in backend prediction for {ingredient.name} in {ingredient.restaurant.name} : {e}")
