import React, { useState, useEffect } from 'react';
import { getOrders, getOrderItems, getMenuItems, addOrder } from '../api/data';
import '../css/orders.css';

const Orders = () => {
  const [orders, setOrders] = useState([]);
  const [orderItems, setOrderItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [orderItemsLoading, setOrderItemsLoading] = useState(false);

  const [selectedOrderId, setSelectedOrderId] = useState(null);
  const [showItems, setShowItems] = useState(false);
  const [showModalClass, setShowModalClass] = useState(false);

  const [showAddModal, setShowAddModal] = useState(false);
  const [showAddModalClass, setShowAddModalClass] = useState(false);

  const [dateFilter, setDateFilter] = useState('all');
  const [priceRange, setPriceRange] = useState('all');
  const [sortOption, setSortOption] = useState('dateDesc');
  const [searchOrderId, setSearchOrderId] = useState('');

  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 50;

  const [ordersError, setOrdersError] = useState(null);
  const [orderItemsError, setOrderItemsError] = useState(null);
  
  const [loadingMenuItems , setloadingMenuItems] = useState(true);
  const [menuItemsError, setMenuItemsError] = useState(null);
  const [categoryMap, setCategoryMap] = useState({});
  const [newOrderItems, setNewOrderItems] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [addSuccessMsg, setAddSuccessMsg] = useState('');
  
  const fetchOrders = async () => {
    setLoading(true);
    setOrdersError(null);
    try {
      const response = await getOrders();
      setOrders(response.data);
    } catch (error) {
      console.error('Error fetching orders:', error);
      setOrdersError("Unable to load orders. Please try again later.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, []);
  
  const fetchMenuItems = async () => {
    setloadingMenuItems(true);
    setMenuItemsError(null);
    try {
      const response = await getMenuItems();
      const catMap = {};
      response.data.forEach(item => {
        const cat = item.category.name;
        if (!catMap[cat]) catMap[cat] = [];
        catMap[cat].push(item);
      });
      setCategoryMap(catMap);
    } catch (err) {
      console.error("Error fetching menu items:", err);
      setMenuItemsError("Unable to load menu items. Please try again later.");
    } finally {
      setloadingMenuItems(false);
    }
  };

  useEffect(() => {
    fetchMenuItems();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const categories = ['All', ...Object.keys(categoryMap)];

  useEffect(() => {
    setCurrentPage(1);
  }, [priceRange, dateFilter]);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [currentPage]);

  useEffect(() => {
    const esc = (e) => e.key === 'Escape' && (closeModal() || closeAddModal());
    if (showItems) window.addEventListener('keydown', esc);
    if (showAddModal) window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  }, [showItems, showAddModal]);

  useEffect(() => {
    if (showItems || showAddModal) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [showItems, showAddModal]);

  const handleRowClick = async (orderId) => {
    setSelectedOrderId(orderId);
    setShowItems(true);
    setShowModalClass(false);
    setOrderItems([]);
    setOrderItemsError(null);
    setOrderItemsLoading(true);
    setTimeout(() => setShowModalClass(true), 10);
    try {
      const response = await getOrderItems(orderId);
      setOrderItems(response.data);
    } catch (error) {
      console.error('Error fetching order items:', error);
      setOrderItemsError("Unable to load order items. Please try again later.");
      setOrderItems([]);
    } finally {
      setOrderItemsLoading(false);
    }
  };

  const closeModal = () => {
    setShowModalClass(false);
    setTimeout(() => setShowItems(false), 300);
  };

  const handleAddMenuItem = (item) => {
    const found = newOrderItems.find(i => i.menuItemId === item.id);
    if (found) {
      setNewOrderItems(newOrderItems.map(i =>
        i.menuItemId === item.id ? { ...i, quantity: i.quantity + 1 } : i
      ));
    } else {
      setNewOrderItems([...newOrderItems, { menuItemId: item.id, name: item.name, quantity: 1 }]);
    }
  };

  const handleQtyChange = (id, delta) => {
    setNewOrderItems(prev =>
      prev.map(i => i.menuItemId === id
        ? { ...i, quantity: Math.max(1, i.quantity + delta) }
        : i
      )
    );
  };

  const handleRemove = (id) => {
    setNewOrderItems(prev => prev.filter(i => i.menuItemId !== id));
  };

  const handleSubmitNewOrder = async (e) => {
    e.preventDefault();
    if (newOrderItems.length === 0) {
      alert("No menu items are added.")
      return
    };

    const newOrder = {
        items: newOrderItems.map(i => ({ menuItemId: i.menuItemId, quantity: i.quantity })),
    };

    try {
      const response = await addOrder(newOrder);
      setOrders(prev => [...prev, response.data]);
      setAddSuccessMsg('Order added successfully!');
      closeAddModal();
      setTimeout(() => setAddSuccessMsg(''), 3000);
    } catch (err) {
      console.error("Error adding order:", err);
      alert('Failed to add order.');
    }
  };

  const closeAddModal = () => {
    setShowAddModalClass(false);
    setTimeout(() => setShowAddModal(false), 300);
    setTimeout(() => {
      setNewOrderItems([])
    }, 300)
  };

  const filterByDate = (orderDate) => {
    if (dateFilter === 'all') return true;
    const orderTime = new Date(orderDate).getTime();
    const now = Date.now();
    switch (dateFilter) {
      case '7days':
        return orderTime >= now - 7 * 86400000;
      case 'month':
        return orderTime >= now - 30 * 86400000;
      case 'year':
        return orderTime >= now - 365 * 86400000;
      default:
        return true;
    }
  };

  const filterByPrice = (price) => {
    switch (priceRange) {
      case 'all': return true;
      case 'below100': return price < 100;
      case '100to500': return price >= 100 && price <= 500;
      case '500to1000': return price > 500 && price <= 1000;
      case 'above1000': return price > 1000;
      default: return true;
    }
  };

  const filteredOrders = orders.filter((order) => {
    const price = parseFloat(order.total_price);
    const matchesSearch = searchOrderId === '' || order.order_id.toString() === searchOrderId;
    return filterByDate(order.order_date) && filterByPrice(price) && matchesSearch;
  });

  const sortedFilteredOrders = [...filteredOrders].sort((a, b) => {
    const priceA = parseFloat(a.total_price);
    const priceB = parseFloat(b.total_price);
    const dateA = new Date(a.order_date);
    const dateB = new Date(b.order_date);
    switch (sortOption) {
      case 'dateAsc': return dateA - dateB;
      case 'dateDesc': return dateB - dateA;
      case 'priceAsc': return priceA - priceB;
      case 'priceDesc': return priceB - priceA;
      default: return 0;
    }
  });

  const filteredCategories = Object.entries(categoryMap).filter(([cat, items]) => {
    if (selectedCategory !== 'All' && selectedCategory !== cat) return false;
    return items.some(i => i.name.toLowerCase().includes(searchTerm.toLowerCase()));
  });

  const totalPages = Math.ceil(sortedFilteredOrders.length / itemsPerPage);
  const paginatedOrders = sortedFilteredOrders.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  return (
    <div className="container my-5">
      <div className="card shadow-lg rounded-4">
        <div className="card-body">
          <div className="d-flex flex-wrap justify-content-between align-items-center mb-4 gap-3">
            <h2 className="mb-0 text-dark"><i className="bi bi-journal-text"></i> Orders Logs</h2>
            <button
              className="btn btn-success px-4"
              onClick={() => {
                setShowAddModal(true);
                setTimeout(() => setShowAddModalClass(true), 10);
                document.activeElement?.blur();
              }}
            >
              + Add Order
            </button>
          </div>

          <div className="d-flex flex-wrap gap-3 mb-4 align-items-center">
            <select className="form-select" value={dateFilter} onChange={(e) => setDateFilter(e.target.value)} style={{ maxWidth: '200px' }}>
              <option value="all">All Dates</option>
              <option value="7days">Past 7 Days</option>
              <option value="month">Past Month</option>
              <option value="year">Past Year</option>
            </select>

            <select className="form-select" value={priceRange} onChange={(e) => setPriceRange(e.target.value)} style={{ maxWidth: '200px' }}>
              <option value="all">All Prices</option>
              <option value="below100">Below ₹100</option>
              <option value="100to500">₹100 - ₹500</option>
              <option value="500to1000">₹500 - ₹1000</option>
              <option value="above1000">Above ₹1000</option>
            </select>

            <div className="position-relative">
              <input
                type="text"
                className="form-control"
                placeholder="Search Order ID"
                value={searchOrderId}
                onChange={(e) => setSearchOrderId(e.target.value)}
                style={{ maxWidth: '200px' }}
              />
              {searchOrderId && (
                <button
                  type="button"
                  className="btn btn-sm btn-close position-absolute top-50 end-0 translate-middle-y me-2"
                  onClick={() => setSearchOrderId('')}
                  style={{ zIndex: 5 }}
                ></button>
              )}
            </div>

            <div className="d-flex align-items-center ms-auto" style={{ gap: '10px', whiteSpace: 'nowrap' }}>
              <label className="mb-0" htmlFor="sortSelect">Sort By :</label>
              <select id="sortSelect" className="form-select" value={sortOption} onChange={(e) => setSortOption(e.target.value)} style={{ maxWidth: '250px' }}>
                <option value="dateDesc">Date: Latest First</option>
                <option value="dateAsc">Date: Earliest First</option>
                <option value="priceAsc">Price: Low to High</option>
                <option value="priceDesc">Price: High to Low</option>
              </select>
            </div>
          </div>

          {ordersError && (
            <div className="alert alert-danger text-center">
              {ordersError} <button className="btn btn-sm btn-light ms-2" onClick={fetchOrders}>Retry</button>
            </div>
          )}

          {loading && !ordersError && (
            <div className="alert text-center">Loading orders...</div>
          )}

          {!loading && !ordersError && (
            <>
              <div className="mb-3 fw-semibold">
                {sortedFilteredOrders.length > 0
                  ? `Showing ${sortedFilteredOrders.length} order${sortedFilteredOrders.length !== 1 ? 's' : ''} (Page ${currentPage} of ${totalPages})`
                  : `Showing 0 orders`}
              </div>

              {orders.length === 0 ? (<div className="alert alert-warning text-center">No orders found.</div>) : (sortedFilteredOrders.length === 0 ? (
                <div className="alert alert-warning text-center">No orders match your filters.</div>
              ) : (
                <>
                  <div className="table-responsive">
                    <table className="table table-hover align-middle text-center">
                      <thead className="table-light">
                        <tr>
                          <th>Order ID</th>
                          <th>Date</th>
                          <th>Total Price</th>
                        </tr>
                      </thead>
                      <tbody>
                        {paginatedOrders.map((order) => (
                          <tr
                            key={order.order_id}
                            onClick={() => handleRowClick(order.order_id)}
                            style={{ cursor: 'pointer' }}
                          >
                            <td>{order.order_id}</td>
                            <td>{new Date(order.order_date).toLocaleString()}</td>
                            <td>₹{parseFloat(order.total_price).toFixed(2)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  <div className="d-flex justify-content-between align-items-center mt-3">
                    <button className="btn btn-outline-secondary" disabled={currentPage === 1} onClick={() => setCurrentPage((prev) => prev - 1)}>Previous</button>
                    <span className="mx-3">Page {currentPage} of {totalPages}</span>
                    <button className="btn btn-outline-secondary" disabled={currentPage === totalPages} onClick={() => setCurrentPage((prev) => prev + 1)}>Next</button>
                  </div>

                  {showItems && (
                    <div
                      className={`modal fade ${showModalClass ? 'show' : ''}`}
                      tabIndex="-1"
                      style={{
                        display: 'block',
                        backgroundColor: 'rgba(0, 0, 0, 0.5)'
                      }}
                      role="dialog"
                    >
                      <div className="modal-dialog modal-lg modal-dialog-centered" role="document">
                        <div className="modal-content">
                          <div className="modal-header">
                            <h5 className="modal-title">Items in Order #{selectedOrderId}</h5>
                            <button type="button" className="btn-close" onClick={closeModal}></button>
                          </div>
                          <div className="modal-body">
                            {orderItemsLoading && <div className="alert text-center">Loading order items...</div>}
                            {orderItemsError && (
                              <div className="alert alert-danger text-center">
                                {orderItemsError}{' '}
                                <button className="btn btn-sm btn-light ms-2" onClick={() => handleRowClick(selectedOrderId)}>Retry</button>
                              </div>
                            )}
                            {!orderItemsLoading && !orderItemsError && orderItems.length === 0 && (
                              <div className="alert alert-warning text-center">No items found for this order.</div>
                            )}
                            {!orderItemsLoading && !orderItemsError && orderItems.length > 0 && (
                              <div className="table-responsive">
                                <table className="table table-bordered text-center">
                                  <thead className="table-light">
                                    <tr>
                                      <th>Item Name</th>
                                      <th>Quantity</th>
                                      <th>Rate (₹)</th>
                                      <th>Total (₹)</th>
                                    </tr>
                                  </thead>
                                  <tbody>
                                    {orderItems.map((item) => (
                                      <tr key={item.id}>
                                        <td>{item.menu_item_name}</td>
                                        <td>{item.quantity}</td>
                                        <td>{parseFloat(item.rate).toFixed(2)}</td>
                                        <td>{(item.quantity * item.rate).toFixed(2)}</td>
                                      </tr>
                                    ))}
                                  </tbody>
                                </table>
                              </div>
                            )}
                          </div>
                          <div className="modal-footer">
                            <button type="button" className="btn btn-secondary" onClick={closeModal}>Close</button>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </>
              ))}
            </>
          )}

          {showAddModal && (
            <div
              className={`modal fade ${showAddModalClass ? 'show' : ''}`}
              style={{
                display: 'block',
                backgroundColor: 'rgba(0,0,0,0.5)',
                overflowX: 'hidden'
              }}
              role="dialog"
              aria-modal="true"
            >
              <div className="modal-dialog modal-xl modal-dialog-centered">
                <div
                  className="modal-content"
                  style={{
                    height: '90vh',
                    overflow: 'hidden',
                    borderRadius: '1rem'
                  }}
                >
                  <div className="modal-header sticky-top bg-white z-3">
                    <h5 className="modal-title">Add New Order</h5>
                    <button
                      type="button"
                      className="btn-close"
                      onClick={closeAddModal}
                    ></button>
                  </div>

                  <form onSubmit={handleSubmitNewOrder}>
                    <div
                      className="modal-body"
                      style={{
                        height: 'calc(90vh - 130px)',
                      }}
                    >
                      <div className="row">
                        <div className="col-md-7 pe-4 border-end">
                          <div className="row mb-3">
                            <div className="col-md-6">
                              <div className="position-relative">
                                <input
                                  type="text"
                                  className="form-control pe-5"
                                  placeholder="Search items..."
                                  value={searchTerm}
                                  onChange={(e) => setSearchTerm(e.target.value)}
                                />
                                {searchTerm && (
                                  <button
                                    className="btn btn-sm btn-close position-absolute top-50 end-0 translate-middle-y me-2"
                                    onClick={() => setSearchTerm('')}
                                    style={{ zIndex: 5 }}
                                  ></button>
                                )}
                              </div>
                            </div>
                            <div className="col-md-6">
                              <select
                                className="form-select"
                                value={selectedCategory}
                                onChange={(e) => setSelectedCategory(e.target.value)}
                              >
                                {categories.map((cat, idx) => (
                                  <option key={idx} value={cat}>{cat}</option>
                                ))}
                              </select>
                            </div>
                          </div>

                          <div style={{ maxHeight: '425px', overflowY: 'auto', overflowX: 'hidden' }}>
                            {menuItemsError && (
                              <div className="p-3">
                                <div className="alert alert-danger text-center rounded-3">
                                  {menuItemsError}{' '}
                                  <button className="btn btn-sm btn-light ms-2" onClick={fetchMenuItems}>Retry</button>
                                </div>
                              </div>
                            )}

                            {loadingMenuItems ? (
                              <div className="p-3">
                                <div className="alert text-center">Loading...</div>
                              </div>
                            ) : (!menuItemsError && filteredCategories.length === 0 ) ? (
                              <div className="p-3">
                                <div className="alert alert-warning text-center rounded-3">
                                  No items found.
                                </div>
                              </div>
                            ) : (
                              <div className="row">
                                {filteredCategories.map(([cat, items], idx) => {
                                  const filtered = items.filter(i =>
                                    i.name.toLowerCase().includes(searchTerm.toLowerCase())
                                  );

                                  return (
                                    <div key={idx} className="col-md-6 mb-3">
                                      <div className="card h-100">
                                        <div className="card-header fw-bold text-primary px-2 py-1">
                                          {cat}
                                        </div>
                                        <div className="card-body px-2 py-1">
                                          {filtered.map(item => (
                                            <div
                                              key={item.id}
                                              className="d-flex justify-content-between align-items-center border-bottom py-1"
                                            >
                                              <span>{item.name}</span>
                                              <button
                                                type="button"
                                                className="btn btn-sm btn-outline-success"
                                                onClick={() => handleAddMenuItem(item)}
                                              >
                                                <i className="bi bi-plus"></i>
                                              </button>
                                            </div>
                                          ))}
                                        </div>
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        </div>

                        <div className="col-md-5 ps-4">
                          <h6 className="text-success mb-3">
                            <i className="bi bi-cart-check me-1"></i>Selected Items
                          </h6>
                          {newOrderItems.length === 0 ? (
                            <div className="alert alert-info">No items added yet.</div>
                          ) : (
                            <div style={{ maxHeight: '440px', overflowY: 'auto', overflowX: 'hidden'}}>
                              <ul className="list-group">
                                {newOrderItems.map((item, idx) => (
                                  <li key={idx} className="list-group-item d-flex justify-content-between align-items-center">
                                    <strong>{item.name}</strong>
                                    <div className="d-flex align-items-center gap-2">
                                      <button
                                        type="button"
                                        className="btn btn-sm btn-outline-secondary"
                                        onClick={() => handleQtyChange(item.menuItemId, -1)}
                                      >-</button>
                                      <span>{item.quantity}</span>
                                      <button
                                        type="button"
                                        className="btn btn-sm btn-outline-secondary"
                                        onClick={() => handleQtyChange(item.menuItemId, 1)}
                                      >+</button>
                                      <button
                                        type="button"
                                        className="btn btn-sm btn-outline-danger"
                                        onClick={() => handleRemove(item.menuItemId)}
                                      >
                                        <i className="bi bi-x-lg"></i>
                                      </button>
                                    </div>
                                  </li>
                                ))}
                              </ul>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="modal-footer bg-light border-top sticky-bottom">
                      <button className="btn btn-secondary" type="button" onClick={closeAddModal}>
                        Cancel
                      </button>
                      <button className="btn btn-primary" type="submit">
                        Submit Order
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            </div>
          )}

          {addSuccessMsg && <div className="toast-message alert alert-success">{addSuccessMsg}</div>}
        </div>
      </div>
    </div>
  );
};

export default Orders;
