import pandas as pd
import numpy as np
import joblib
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score
import holidays

# Load your ingredient usage data
df = pd.read_csv("data1/ingredient_usage_timeseries.csv")
df['date'] = pd.to_datetime(df['date'])
df = df.sort_values(['ingredient', 'date'])

# Load the saved model bundle
bundle = joblib.load("model/global_ingredient_predictor.pkl")
model = bundle['model']
features = bundle['features']
le = bundle['encoder']

# Feature engineering
indian_holidays = holidays.India()
df['is_holiday'] = df['date'].isin(indian_holidays).astype(int)
df['is_weekend'] = df['date'].dt.dayofweek.isin([5, 6]).astype(int)
df['dayofweek'] = df['date'].dt.dayofweek
df['month'] = df['date'].dt.month
df['day'] = df['date'].dt.day
df['ingredient_code'] = le.transform(df['ingredient'])

# Lag and rolling features
df['lag_1'] = df.groupby('ingredient')['quantity'].shift(1)
df['lag_7'] = df.groupby('ingredient')['quantity'].shift(7)
df['rolling_3'] = df.groupby('ingredient')['quantity'].rolling(3).mean().reset_index(0, drop=True)
df['rolling_7'] = df.groupby('ingredient')['quantity'].rolling(7).mean().reset_index(0, drop=True)

df.dropna(inplace=True)

# Prepare features and target
X = df[features]
y_true = df['quantity']

# Predict using the existing model
y_pred = model.predict(X)

# Evaluate accuracy
mae = mean_absolute_error(y_true, y_pred)
rmse = np.sqrt(mean_squared_error(y_true, y_pred))
r2 = r2_score(y_true, y_pred)

print(f"Loaded Model MAE: {mae:.2f}")
print(f"Loaded Model RMSE: {rmse:.2f}")
print(f"Loaded Model R² Score: {r2:.4f}")
