from collections import defaultdict
import holidays
import numpy as np
import pandas as pd
from sklearn.calibration import LabelEncoder
import xgboost as xgb
from sklearn.model_selection import train_test_split, GridSearchCV
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score
import os
import joblib

# 1. Prepare Ingredient Usage Data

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

# 2. Load Ingredient Usage Data

df = pd.read_csv("data1/ingredient_usage_timeseries.csv")
df['date'] = pd.to_datetime(df['date'])
df = df.sort_values(['ingredient', 'date'])

# 3. Feature Engineering

indian_holidays = holidays.India()

df['is_holiday'] = df['date'].isin(indian_holidays).astype(int)
df['is_weekend'] = df['date'].dt.dayofweek.isin([5, 6]).astype(int)
df['dayofweek'] = df['date'].dt.dayofweek
df['month'] = df['date'].dt.month
df['day'] = df['date'].dt.day

# 4. Encode ingredient

le = LabelEncoder()
df['ingredient_code'] = le.fit_transform(df['ingredient'])

# 5. Lag + rolling features

df['lag_1'] = df.groupby('ingredient')['quantity'].shift(1)
df['lag_7'] = df.groupby('ingredient')['quantity'].shift(7)
df['rolling_3'] = df.groupby('ingredient')['quantity'].rolling(3).mean().reset_index(0, drop=True)
df['rolling_7'] = df.groupby('ingredient')['quantity'].rolling(7).mean().reset_index(0, drop=True)

df.dropna(inplace=True)

# 6. Train-Test Split

features = ['ingredient_code', 'is_holiday', 'is_weekend',
            'dayofweek', 'month', 'day',
            'lag_1', 'lag_7', 'rolling_3', 'rolling_7']
target = 'quantity'

X = df[features]
y = df[target]

X_train, X_test, y_train, y_test = train_test_split(
    X, y, test_size=0.2, shuffle=False
)

# 7. Train Model

# Base XGBoost model

model = xgb.XGBRegressor(
    objective='reg:squarederror',
    random_state=42
)

# Hyperparameter grid

param_grid = {
    'n_estimators': [300, 500, 700],
    'learning_rate': [0.03, 0.05, 0.07],
    'max_depth': [4, 6, 8],
    'subsample': [0.7, 0.8, 0.9],
    'colsample_bytree': [0.7, 0.8, 0.9]
}

# Grid search

grid = GridSearchCV(model, param_grid, scoring='r2', cv=3, verbose=1, n_jobs=-1)
grid.fit(X_train, y_train)

# Best model

best_model = grid.best_estimator_

# Predictions and evaluation

y_pred = best_model.predict(X_test)
print("Best Parameters:", grid.best_params_)
print("MAE:", mean_absolute_error(y_test, y_pred))
print("RMSE:", np.sqrt(mean_squared_error(y_test, y_pred)))
print("R2 Score:", r2_score(y_test, y_pred))

# Save the model

# os.makedirs("model", exist_ok=True)
# joblib.dump(best_model, "model/global_ingredient_predictor.pkl")
print("Best model saved with R²:", r2_score(y_test, y_pred))
