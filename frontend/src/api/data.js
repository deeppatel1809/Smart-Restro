import axios from 'axios';

const API = axios.create({
  baseURL: 'http://127.0.0.1:8000/',
});

const getRestaurantId = () => {
  const stored = localStorage.getItem('loggedInRestro');
  return stored ? JSON.parse(stored).restaurant_id : null;
};

export const getRestros = () => API.get('restro/');
export const addRestro = (data) => API.post('restro/', data);

export const getMenuItems = () => {
  const restroId = getRestaurantId();
  return API.get(`menu/?restaurant=${restroId}`);
};
export const addMenuItem = (data) => {
  const restroId = getRestaurantId();
  return API.post('menu/', { ...data, restaurant: restroId });
};
export const updateMenuItem = (id, data) => {
  const restroId = getRestaurantId();
  return API.put(`menu/${id}/`, { ...data, restaurant: restroId });
};
export const deleteMenuItem = (id) => API.delete(`menu/${id}/`);

export const getCategories = () => {
  const restroId = getRestaurantId();
  return API.get(`category/?restaurant=${restroId}`);
};
export const addCategory = (data) => {
  const restroId = getRestaurantId();
  return API.post('category/', { ...data, restaurant: restroId });
};
export const deleteCategory = (categoryName) => {
  const restroId = getRestaurantId();
  return API.delete(`category/${encodeURIComponent(categoryName)}/?restaurant=${restroId}`);
};

export const getPantryItems = () => {
  const restroId = getRestaurantId();
  return API.get(`pantry/?restaurant=${restroId}`);
};
export const addPantryItem = (data) => {
  const restroId = getRestaurantId();
  return API.post('pantry/', { ...data, restaurant: restroId });
};
export const updatePantryItem = (id, data) => {
  const restroId = getRestaurantId();
  return API.put(`pantry/${id}/`, { ...data, restaurant: restroId });
};
export const deletePantryItem = (id) => API.delete(`pantry/${id}/`);

export const getIngredients = () => {
  const restroId = getRestaurantId();
  return API.get(`ingredient/?restaurant=${restroId}`);
};
export const addIngredient = (data) => {
  const restroId = getRestaurantId();
  return API.post('ingredient/', { ...data, restaurant: restroId });
};

export const getIngredientQuantities = (menuItemId) => {
  const restroId = getRestaurantId();
  return API.get(`ingredientquantity/?menu=${menuItemId}&restaurant=${restroId}`);
};
export const addIngredientQuantity = (data) => {
  const restroId = getRestaurantId();
  return API.post(`ingredientquantity/`, { ...data, restaurant: restroId });
};
export const updateIngredientQuantity = (id, data) => {
  const restroId = getRestaurantId();
  return API.put(`ingredientquantity/${id}/`, { ...data, restaurant: restroId });
};
export const deleteIngredientQuantity = (id) => API.delete(`ingredientquantity/${id}/`);

export const getOrders = () => {
  const restroId = getRestaurantId();
  return API.get(`order/?restaurant=${restroId}`);
};
export const addOrder = (data) => {
  const restroId = getRestaurantId();
  return API.post(`order/`, { ...data, restaurant: restroId,});
};

export const getOrderItems = (orderId) => {
  const restroId = getRestaurantId();
  return API.get(`orderitem/?order=${orderId}&restaurant=${restroId}`);
};

export const getGroceryPredictions = () => {
  const restroId = getRestaurantId();
  return API.get(`predict/?restaurant=${restroId}`);
};

export const updateGroceryPrediction = (id) => {
  const restroId = getRestaurantId();
  return API.put(`predict/${id}/?restaurant=${restroId}`);
};

export const updateGroceryPredictions = () => {
  const restroId = getRestaurantId();
  return API.put(`predict/?restaurant=${restroId}`);
};

export const addPurchaseItem = (id) => {
  const restroId = getRestaurantId();
  return API.put(`purchase/${id}/`, { in_purchase: true, restaurant: restroId });
};

export const addPurchaseItems = () => {
  const restroId = getRestaurantId();
  return API.put(`purchase/`, { in_purchase: true, restaurant: restroId });
};

export const deletePurchaseItem = (id) => {
  const restroId = getRestaurantId();
  return API.put(`purchase/${id}/`, { in_purchase: false, restaurant: restroId });
};

export const deletePurchaseItems = () => {
  const restroId = getRestaurantId();
  return API.put(`purchase/`, { in_purchase: false, restaurant: restroId });
};

export const getPlot = (plotType, filter, category) => {
  const restroId = getRestaurantId();
  let url = `plot/${plotType}/?filter=${filter}&restaurant=${restroId}`;
  if (category && plotType.includes('by_category')) {
    url += `&category=${encodeURIComponent(category)}`;
  }
  return API.get(url);
};

export const getInsights = () => {
  const restroId = getRestaurantId();
  return API.get(`insight/?restaurant=${restroId}`);
};

export const getNotifications = () => {
  const restroId = getRestaurantId();
  return API.get(`notification/?restaurant=${restroId}`);
};

export const updateNotification = (id) => {
  const restroId = getRestaurantId();
  return API.put(`notification/${id}/`, { restaurant: restroId });
};
