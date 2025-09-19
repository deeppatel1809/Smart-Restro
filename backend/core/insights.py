import pandas as pd
from .plts import fetch_dynamic_data
from .models import PantryItem

def generate_insights(restaurant_id):
    df, df1, df2, df3, df4, df5 = fetch_dynamic_data()
    insights = []
    restaurant_id = int(restaurant_id)

    if not df.empty: df['RestaurantId'] = df['RestaurantId'].astype(int)
    if not df2.empty: df2['RestaurantId'] = df2['RestaurantId'].astype(int)
    if not df3.empty: df3['RestaurantId'] = df3['RestaurantId'].astype(int)
    if not df4.empty: df4['RestaurantId'] = df4['RestaurantId'].astype(int)
    if not df5.empty: df5['RestaurantId'] = df5['RestaurantId'].astype(int)


    df_rest = df[df['RestaurantId'] == restaurant_id] if not df.empty else pd.DataFrame()
    df2_rest = df2[df2['RestaurantId'] == restaurant_id] if not df2.empty else pd.DataFrame()
    df3_rest = df3[df3['RestaurantId'] == restaurant_id] if not df3.empty else pd.DataFrame()
    df4_rest = df4[df4['RestaurantId'] == restaurant_id] if not df4.empty else pd.DataFrame()
    df5_rest = df5[df5['RestaurantId'] == restaurant_id] if not df5.empty else pd.DataFrame()

    # --- 1. Top & Underperforming Items ---
    if not df_rest.empty:
        top_items = df_rest.groupby('Name')['Quantity'].sum().sort_values(ascending=False).head(5)
        low_items = df_rest.groupby('Name')['Quantity'].sum().sort_values(ascending=True).head(5)
        if not top_items.empty:
            insights.append(f"Top Selling Items: {', '.join(top_items.index.tolist())}")
        if not low_items.empty:
            insights.append(f"Underperforming Items: {', '.join(low_items.index.tolist())}")
    else:
        insights.append("No sales data available.")

    # --- 2. Category Performance ---
    if not df_rest.empty:
        category_sales = df_rest.groupby('Category')['Price'].sum()
        if not category_sales.empty:
            insights.append(f"Best Performing Category: {category_sales.idxmax()} (₹{category_sales.max():,.0f})")
            insights.append(f"Lowest Performing Category: {category_sales.idxmin()} (₹{category_sales.min():,.0f})")

    # --- 3. Ingredient Usage & Optimization ---
    if not df4_rest.empty and not df5_rest.empty and not df_rest.empty:
        usage = {i: 0 for i in df4_rest['Ingredient'].unique()}
        for item in df5_rest['Name'].unique():
            qty_ordered = df_rest[df_rest['Name'] == item]['Quantity'].sum()
            for _, row in df5_rest[df5_rest['Name'] == item].iterrows():
                usage[row['Ingredient']] += row['Quantity'] * qty_ordered

        top_ingredients = sorted(usage.items(), key=lambda x: x[1], reverse=True)[:5]
        if top_ingredients:
            ingredients_str = ", ".join([f"{name} ({qty:,.0f} {df4_rest[df4_rest['Ingredient']==name]['Unit'].values[0]})" 
                                         for name, qty in top_ingredients])
            insights.append(f"Most Used Ingredients: {ingredients_str}")

        # Identify under-utilized ingredients
        under_used = sorted(usage.items(), key=lambda x: x[1])[:5]
        if under_used:
            insights.append(f"Under-Used Ingredients (potential for cost saving): " + 
                            ", ".join([f"{name} ({qty:,.0f} {df4_rest[df4_rest['Ingredient']==name]['Unit'].values[0]})" for name, qty in under_used]))

    # --- 4. Revenue & Profit Trends ---
    if not df2_rest.empty:
        df2_rest.loc[:, 'Date'] = pd.to_datetime(df2_rest['Date'])
        monthly_sales = df2_rest.groupby(df2_rest['Date'].dt.month)['Amount'].sum()
        if not monthly_sales.empty:
            peak_month = monthly_sales.idxmax()
            slow_month = monthly_sales.idxmin()
            insights.append(f"Peak Revenue Month: {peak_month}")
            insights.append(f"Slow Revenue Month: {slow_month}")

        # Profitability estimate (Revenue - cost)
        if not df5_rest.empty:
            total_sales = df2_rest['Amount'].sum()
            ingredient_cost = 0
            for _, row in df5_rest.iterrows():
                ingredient_cost += row['Quantity'] * 0.5
            profit = total_sales - ingredient_cost
            insights.append(f"Estimated Profit: ₹{profit:,.0f} (based on ingredient costs)")

    # --- 5. Smart Recommendations ---
    # Promote underperforming high-margin items
    if not df_rest.empty and not low_items.empty:
        for item in low_items.index.tolist():
            avg_price = df_rest[df_rest['Name'] == item]['Price'].mean()
            insights.append(f"Consider promoting '{item}' priced around ₹{avg_price:,.0f} to boost revenue.")

    # Stock Optimization
    pantry_items = PantryItem.objects.filter(restaurant__restaurant_id=restaurant_id)
    for p in pantry_items:
        if p.quantity > 5 * p.ingredient.threshold:
            insights.append(f"Consider reducing '{p.ingredient.name}' stock to free up storage and reduce spoilage risk.")

    # Menu Optimizations
    if not df_rest.empty:
        combined_orders = df3_rest.groupby(['Name'])['Quantity'].sum().sort_values(ascending=False)
        top_combo_items = combined_orders.head(3).index.tolist()
        if top_combo_items:
            insights.append(f"Suggest combo offers for top selling items: {', '.join(top_combo_items)}")

    # Seasonal/Trend Insights (based on months)
    if not df2_rest.empty:
        monthly_sales_total = df2_rest.groupby(df2_rest['Date'].dt.month)['Amount'].sum()
        high_season_months = monthly_sales_total[monthly_sales_total >= monthly_sales_total.mean()].index.tolist()
        if high_season_months:
            insights.append(f"High Season Months: {', '.join(map(str, high_season_months))} - prepare stock & staffing accordingly.")

    if not insights:
        insights.append("No smart insights available for this restaurant at the moment.")

    return insights
