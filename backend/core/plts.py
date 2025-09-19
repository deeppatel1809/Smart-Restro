import pandas as pd
import matplotlib
import matplotlib.pyplot as plt
import matplotlib.ticker as mtick
import seaborn as sns
import io
import base64
from core.models import MenuItem, Order, OrderItem, Ingredient, IngredientQuantity

matplotlib.use('Agg')
sns.set_theme(style='whitegrid')

def fetch_dynamic_data():
    df1 = pd.DataFrame(MenuItem.objects.all().values(
        'restaurant__restaurant_id', 'category__name', 'name'
    ))
    if not df1.empty:
        df1.columns = ['RestaurantId', 'Category', 'Name']

    df2 = pd.DataFrame(Order.objects.all().values(
        'restaurant__restaurant_id', 'order_id', 'order_date', 'total_price'
    ))
    if not df2.empty:
        df2.columns = ['RestaurantId', 'Id', 'Date', 'Amount']
        df2['Amount'] = df2['Amount'].astype(float)

    df3 = pd.DataFrame(OrderItem.objects.all().values(
        'restaurant__restaurant_id', 'order__order_id', 'menu_item_name', 'quantity', 'rate', 'price'
    ))
    if not df3.empty:
        df3.columns = ['RestaurantId', 'Id', 'Name', 'Quantity', 'Rate', 'Price']
        df3[['Quantity', 'Rate', 'Price']] = df3[['Quantity', 'Rate', 'Price']].astype(float)

    df4 = pd.DataFrame(Ingredient.objects.all().values(
        'restaurant__restaurant_id', 'name', 'unit'
    ))
    if not df4.empty:
        df4.columns = ['RestaurantId', 'Ingredient', 'Unit']

    df5 = pd.DataFrame(IngredientQuantity.objects.all().values(
        'restaurant__restaurant_id', 'menu_item__name', 'ingredient__name', 'quantity', 'unit'
    ))
    if not df5.empty:
        df5.columns = ['RestaurantId', 'Name', 'Ingredient', 'Quantity', 'Unit']
        df5['Quantity'] = df5['Quantity'].astype(float)

    if not df2.empty and not df3.empty:
        df = df2.merge(df3, on=['RestaurantId', 'Id'], how='left')
        df['Date'] = pd.to_datetime(df['Date'], utc=True)

        if not df1.empty:
            df = df.merge(df1[['RestaurantId', 'Name', 'Category']], on=['RestaurantId', 'Name'], how='left')
    else:
        df = pd.DataFrame()

    return df, df1, df2, df3, df4, df5

def get_filtered_df(df, filter_type, restaurant_id):
    today = pd.Timestamp.now(tz='UTC').normalize()
    df_rest = df[df['RestaurantId'] == restaurant_id]

    if filter_type == 'allTime':
        return df_rest
    elif filter_type == 'today':
        return df_rest[df_rest['Date'].dt.normalize() == today]
    elif filter_type == 'lastWeek':
        start_date = today - pd.Timedelta(days=6)
        return df_rest[(df_rest['Date'].dt.normalize() >= start_date) & (df_rest['Date'].dt.normalize() <= today)]
    elif filter_type == 'lastMonth':
        start_date = today - pd.DateOffset(months=1)
        return df_rest[(df_rest['Date'].dt.normalize() >= start_date) & (df_rest['Date'].dt.normalize() <= today)]
    elif filter_type == 'lastYear':
        start_date = today - pd.DateOffset(years=1)
        return df_rest[(df_rest['Date'].dt.normalize() >= start_date) & (df_rest['Date'].dt.normalize() <= today)]

def get_colors(values):
    return ['#90ee90' if x == max(values)
            else '#f08080' if x == min(values)
            else '#87cefa' for x in values]

def total_amount_by_category(category, filter_type, restaurant_id):
    df, *_ = fetch_dynamic_data()

    if df.get('Name') is None or df.get('Price') is None or df.get('Category') is None:
        return "No data available."
    
    df_filtered = get_filtered_df(df, filter_type, restaurant_id)
    if df_filtered.empty:
        return "No data available."
    rows = []
    for item in df_filtered['Name'].unique():
        total_price = df_filtered[df_filtered['Name'] == item]['Price'].sum()
        item_category = df_filtered[df_filtered['Name'] == item]['Category'].iloc[0]
        rows.append({'Category': item_category, 'Name': item, 'Total': total_price})

    d1 = pd.DataFrame(rows)
    d1 = d1[d1['Category'] == category].sort_values('Total', ascending=True)

    if d1.empty:
        return "No data available."

    plt.figure(figsize=(8,6))
    plt.bar(d1['Name'], d1['Total'], color=get_colors(d1['Total']))
    if not d1.empty:
        plt.ylim(d1['Total'].min() * 0.95, d1['Total'].max() * 1.05)
    for i, v in enumerate(d1['Total']):
        plt.text(i, v, f'{v:,.0f}', ha='center', va='bottom', fontsize=8)
    plt.xlabel('Menu Item')
    plt.ylabel('Total Amount')
    plt.xticks(rotation=45, ha='right')
    plt.tight_layout()
    buf = io.BytesIO()
    plt.savefig(buf, format='png')
    plt.close()
    return base64.b64encode(buf.getvalue()).decode('utf-8')

def total_quantity_by_category(category, filter_type, restaurant_id):
    df, *_ = fetch_dynamic_data()
    
    if df.get('Name') is None or df.get('Quantity') is None or df.get('Category') is None:
        return "No data available."
    
    df_filtered = get_filtered_df(df, filter_type, restaurant_id)
    if df_filtered.empty:
        return "No data available."
    rows = []
    for item in df_filtered['Name'].unique():
        qty = df_filtered[df_filtered['Name'] == item]['Quantity'].sum()
        item_category = df_filtered[df_filtered['Name'] == item]['Category'].iloc[0]
        rows.append({'Category': item_category, 'Name': item, 'Quantity': qty})

    d2 = pd.DataFrame(rows)
    d2 = d2[d2['Category'] == category].sort_values('Quantity', ascending=True)

    if d2.empty:
        return "No data available."

    plt.figure(figsize=(8,6))
    plt.bar(d2['Name'], d2['Quantity'], color=get_colors(d2['Quantity']))
    if not d2.empty:
        plt.ylim(d2['Quantity'].min() * 0.95, d2['Quantity'].max() * 1.05)
    for i, v in enumerate(d2['Quantity']):
        plt.text(i, v, f'{v:,.0f}', ha='center', va='bottom', fontsize=8)
    plt.xlabel('Menu Item')
    plt.ylabel('Quantities Sold')
    plt.xticks(rotation=45, ha='right')
    plt.tight_layout()
    buf = io.BytesIO()
    plt.savefig(buf, format='png')
    plt.close()
    return base64.b64encode(buf.getvalue()).decode('utf-8')

def total_amount_category(filter_type, restaurant_id):
    df, *_ = fetch_dynamic_data()
    
    if df.get('Price') is None or df.get('Category') is None:
        return "No data available."
    
    df_filtered = get_filtered_df(df, filter_type, restaurant_id)
    if df_filtered.empty:
        return "No data available."
    d3 = df_filtered.groupby('Category')['Price'].sum().reset_index().sort_values('Price', ascending=True)
    plt.figure(figsize=(8,6))
    plt.bar(d3['Category'], d3['Price'], color=get_colors(d3['Price']))
    if not d3.empty:
        plt.ylim(d3['Price'].min() * 0.95, d3['Price'].max() * 1.05)
    for i, v in enumerate(d3['Price']):
        plt.text(i, v, f'{v:,.0f}', ha='center', va='bottom', fontsize=8)
    plt.xlabel('Category')
    plt.ylabel('Total Amount')
    plt.xticks(rotation=45, ha='right')
    plt.tight_layout()
    buf = io.BytesIO()
    plt.savefig(buf, format='png')
    plt.close()
    return base64.b64encode(buf.getvalue()).decode('utf-8')

def total_quantity_category(filter_type, restaurant_id):
    df, *_ = fetch_dynamic_data()
    
    if df.get('Quantity') is None or df.get('Category') is None:
        return "No data available."
    
    df_filtered = get_filtered_df(df, filter_type, restaurant_id)
    if df_filtered.empty:
        return "No data available."
    d4 = df_filtered.groupby('Category')['Quantity'].sum().reset_index().sort_values('Quantity', ascending=True)
    plt.figure(figsize=(8,6))
    plt.bar(d4['Category'], d4['Quantity'], color=get_colors(d4['Quantity']))
    if not d4.empty:
        plt.ylim(d4['Quantity'].min() * 0.95, d4['Quantity'].max() * 1.05)
    for i, v in enumerate(d4['Quantity']):
        plt.text(i, v, f'{v:,.0f}', ha='center', va='bottom', fontsize=8)
    plt.xlabel('Category')
    plt.ylabel('Quantities Sold')
    plt.xticks(rotation=45, ha='right')
    plt.tight_layout()
    buf = io.BytesIO()
    plt.savefig(buf, format='png')
    plt.close()
    return base64.b64encode(buf.getvalue()).decode('utf-8')

def plot_ingredient_usage(restaurant_id):
    df, df1, df2, df3, df4, df5 = fetch_dynamic_data()

    if df.empty or df4.empty or df5.empty:
        return "No data available."
    
    d5 = df[df['RestaurantId'] == restaurant_id]
    df4_filtered = df4[df4['RestaurantId'] == restaurant_id]
    df5_filtered = df5[df5['RestaurantId'] == restaurant_id]

    usage = {i: 0 for i in df4_filtered['Ingredient'].unique()}
    for item in df5_filtered['Name'].unique():
        qty_ordered = d5[d5['Name'] == item]['Quantity'].sum()
        for _, row in df5_filtered[df5_filtered['Name'] == item].iterrows():
            usage[row['Ingredient']] += row['Quantity'] * qty_ordered

    top = sorted(usage.items(), key=lambda x: x[1], reverse=True)[:10]
    unit_map = dict(zip(df4_filtered['Ingredient'], df4_filtered['Unit']))
    names, quantities, labels = [], [], []
    for name, qty in top:
        unit = unit_map.get(name, '')
        if unit == 'g':
            qty /= 1000
            unit = 'kg'
        elif unit == 'ml':
            qty /= 1000
            unit = 'L'
        names.append(name)
        quantities.append(qty)
        labels.append(f'{qty:,.2f} {unit}')

    if not names:
        return "No data available."

    plt.figure(figsize=(10,6))
    bars = plt.bar(names, quantities, color='skyblue')
    for bar, label in zip(bars, labels):
        plt.text(bar.get_x() + bar.get_width()/2, bar.get_height(), label,
                 ha='center', va='bottom', fontsize=9)
    plt.xlabel('Ingredient')
    plt.ylabel('Quantity Used')
    plt.title('Top 10 Most Used Ingredients')
    plt.tight_layout()
    buf = io.BytesIO()
    plt.savefig(buf, format='png')
    plt.close()
    return base64.b64encode(buf.getvalue()).decode('utf-8')

def total_amount_month(restaurant_id):
    _, _, df2, *_ = fetch_dynamic_data()
    
    if df2.empty:
        return "No data available."
    
    d6 = df2[df2['RestaurantId'] == restaurant_id].copy()
    if d6.empty:
        return "No data available."
    d6['Date'] = pd.to_datetime(d6['Date'], utc=True).dt.tz_localize(None)
    d6['Month'] = d6['Date'].dt.to_period('M').astype(str)
    d6 = d6.groupby('Month')['Amount'].sum().reset_index()
    plt.figure(figsize=(10,6))
    plt.plot(d6['Month'], d6['Amount'], marker='o', linestyle='-')
    if not d6.empty:
        plt.ylim(d6['Amount'].min() * 0.95, d6['Amount'].max() * 1.05)
    plt.xticks(rotation=45, ha='right')
    plt.xlabel('Month')
    plt.ylabel('Total Amount')
    plt.title('Monthly Revenue')
    plt.gca().yaxis.set_major_formatter(mtick.StrMethodFormatter('{x:,.0f}'))
    for x, y in zip(d6['Month'], d6['Amount']):
        plt.text(x, y, f'{y:,.0f}', ha='center', va='bottom', fontsize=8)
    plt.tight_layout()
    buf = io.BytesIO()
    plt.savefig(buf, format='png')
    plt.close()
    return base64.b64encode(buf.getvalue()).decode('utf-8')

def total_amount_year(restaurant_id):
    _, _, df2, *_ = fetch_dynamic_data()
    
    if df2.empty:
        return "No data available."
    
    d7 = df2[df2['RestaurantId'] == restaurant_id].copy()
    if d7.empty:
        return "No data available."
    d7['Date'] = pd.to_datetime(d7['Date'], utc=True).dt.tz_localize(None)
    d7['Year'] = d7['Date'].dt.year
    d7 = d7.groupby('Year')['Amount'].sum().reset_index()
    plt.figure(figsize=(8,6))
    plt.plot(d7['Year'], d7['Amount'], marker='o', linestyle='-')
    plt.gca().yaxis.set_major_formatter(mtick.StrMethodFormatter('{x:,.0f}'))
    plt.gca().xaxis.set_major_locator(mtick.MaxNLocator(integer=True))
    for x, y in zip(d7['Year'], d7['Amount']):
        plt.text(x, y, f'{y:,.0f}', ha='center', va='bottom', fontsize=8)
    plt.xlabel('Year')
    plt.ylabel('Total Amount')
    plt.tight_layout()
    buf = io.BytesIO()
    plt.savefig(buf, format='png')
    plt.close()
    return base64.b64encode(buf.getvalue()).decode('utf-8')

def cumulative_revenue(restaurant_id):
    _, _, df2, *_ = fetch_dynamic_data()
    
    if df2.empty:
        return "No data available."
    
    d8 = df2[df2['RestaurantId'] == restaurant_id].copy()
    if d8.empty:
        return "No data available."
    d8['Date'] = pd.to_datetime(d8['Date'], utc=True).dt.tz_localize(None)
    d8 = d8.sort_values('Date')
    d8['Cumulative'] = d8['Amount'].cumsum()
    plt.figure(figsize=(8,6))
    plt.plot(d8['Date'], d8['Cumulative'], color='purple')
    plt.gca().yaxis.set_major_formatter(mtick.StrMethodFormatter('{x:,.0f}'))
    plt.xlabel('Date')
    plt.ylabel('Cumulative Revenue')
    plt.tight_layout()
    buf = io.BytesIO()
    plt.savefig(buf, format='png')
    plt.close()
    return base64.b64encode(buf.getvalue()).decode('utf-8')
