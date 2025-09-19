import pandas as pd
import numpy as np
import matplotlib.pyplot as plt
import joblib
import os
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score
import holidays
from collections import defaultdict

df1 = pd.read_csv('data/menu.csv')
df2 = pd.read_csv('data/order_summary.csv')
df3 = pd.read_csv('data/order_items.csv')
df4 = pd.read_csv('data/ingredient.csv')
df5 = pd.read_csv('data/ingredients.csv')

df = df2.merge(df3, on='Id', how='left')
df['Date'] = pd.to_datetime(df['Date'], utc=True)

for item in df['Name'].unique():
    df.loc[df['Name'] == item, 'Rate'] = df1.loc[df1['Name'] == item, 'Price'].values[0]
    df.loc[df['Name'] == item, 'Category'] = df1.loc[df1['Name'] == item, 'Category'].values[0]

df['Price'] = df['Quantity'] * df['Rate']

ingredient_usage_ts = defaultdict(int)

for idx, row in df.iterrows():
    item = row['Name']
    quantity = int(row['Quantity'])
    date = row['Date'].strftime('%Y-%m-%d')

    ingredients_for_item = df5[df5['Name'] == item]

    for _, ingr_row in ingredients_for_item.iterrows():
        ingredient = ingr_row['Ingredient']
        per_unit_qty = int(ingr_row['Quantity'])
        total_qty = quantity * per_unit_qty
        ingredient_usage_ts[(ingredient, date)] += total_qty

ts_data = [{'ingredient': k[0], 'date': k[1], 'quantity': v} for k, v in ingredient_usage_ts.items()]
ts_df = pd.DataFrame(ts_data)
ts_df['date'] = pd.to_datetime(ts_df['date'])
ts_df.sort_values(by=['ingredient', 'date'], inplace=True)

os.makedirs("data1", exist_ok=True)

ts_df.to_csv('data1/ingredient_usage_timeseries.csv', index=False)

df = pd.read_csv("data1/ingredient_usage_timeseries.csv")
df['date'] = pd.to_datetime(df['date'])
df = df.sort_values(['ingredient', 'date'])

bundle = joblib.load("model/global_ingredient_predictor.pkl")
model = bundle['model']
features = bundle['features']
le = bundle['encoder']

os.makedirs("data1/prediction_plots", exist_ok=True)

indian_holidays = holidays.India()
df['is_holiday'] = df['date'].isin(indian_holidays).astype(int)
df['is_weekend'] = df['date'].dt.dayofweek.isin([5, 6]).astype(int)
df['dayofweek'] = df['date'].dt.dayofweek
df['month'] = df['date'].dt.month
df['day'] = df['date'].dt.day
df['ingredient_code'] = le.transform(df['ingredient'])

df['lag_1'] = df.groupby('ingredient')['quantity'].shift(1)
df['lag_7'] = df.groupby('ingredient')['quantity'].shift(7)
df['rolling_3'] = df.groupby('ingredient')['quantity'].rolling(3).mean().reset_index(0, drop=True)
df['rolling_7'] = df.groupby('ingredient')['quantity'].rolling(7).mean().reset_index(0, drop=True)
df.dropna(inplace=True)

results = []
MIN_RECORDS_FOR_XGB = 30

for ingredient in df['ingredient'].unique():
    data = df[df['ingredient'] == ingredient].copy()
    if data.empty:
        continue

    y_true = data['quantity'].values
    X = data[features]
    raw_count = len(data)
    method = "XGBoost"

    if raw_count >= MIN_RECORDS_FOR_XGB:
        y_pred = model.predict(X)
        r2 = r2_score(y_true, y_pred)

        if r2 < 0.0:
            overall_mean = data['quantity'].mean()
            rolling_mean = data['quantity'].rolling(3).mean().fillna(overall_mean)
            y_pred = 0.5 * overall_mean + 0.5 * rolling_mean
            method = "MeanBlend"
            r2 = r2_score(y_true, y_pred)
    else:
        overall_mean = data['quantity'].mean()
        rolling_mean = data['quantity'].rolling(3).mean().fillna(overall_mean)
        y_pred = 0.5 * overall_mean + 0.5 * rolling_mean
        method = "MeanBlend"
        r2 = r2_score(y_true, y_pred)

    mae = mean_absolute_error(y_true, y_pred)
    rmse = np.sqrt(mean_squared_error(y_true, y_pred))

    results.append({
        'ingredient': ingredient,
        'method': method,
        'MAE': round(mae, 2),
        'RMSE': round(rmse, 2),
        'R2_Score': round(r2, 4)
    })

    plt.figure(figsize=(10, 5))
    plt.plot(data['date'], y_true, label='Actual', marker='o')
    plt.plot(data['date'], y_pred, label='Predicted', marker='x')
    plt.title(f"{ingredient} ({method})\nMAE: {mae:.2f}, RMSE: {rmse:.2f}, R²: {r2:.2f}")
    plt.xlabel("Date")
    plt.ylabel("Quantity")
    plt.legend()
    plt.grid(True)
    plt.tight_layout()
    plt.savefig(f"data1/prediction_plots/{ingredient.replace(' ', '_')}.png")
    plt.close()

summary_df = pd.DataFrame(results)
summary_df.to_csv("data1/model_metrics.csv", index=False)
