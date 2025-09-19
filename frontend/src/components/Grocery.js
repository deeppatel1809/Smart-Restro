import React, { useEffect, useState } from 'react';
import { getGroceryPredictions, updateGroceryPrediction, updateGroceryPredictions, addPurchaseItem, addPurchaseItems, deletePurchaseItem, deletePurchaseItems } from '../api/data';
import '../css/grocery.css';

const Grocery = () => {
  const [allItems, setAllItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState('');
  const [sortOption, setSortOption] = useState('qty_high');

  const [showPurchaseModal, setShowPurchaseModal] = useState(false);
  const [showPurchaseModalClass, setShowPurchaseModalClass] = useState(false);

  const [addSuccessMessage, setAddSuccessMessage] = useState("");
  const [removeSuccessMessage, setRemoveSuccessMessage] = useState("");

  const [purchaseSuccessMessage, setPurchaseSuccessMessage] = useState("");

  const fetchAllItems = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await getGroceryPredictions();
      setAllItems(response.data);
    } catch (error) {
      console.error('Error fetching grocery predictions:', error);
      setError('Unable to load grocery predictions. Please try again later.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAllItems();
  }, []);

  const groceryList = allItems.filter(
    item => !item.is_in_purchase && item.ingredient.name.toLowerCase().includes(search.toLowerCase())
  );
  const purchaseList = allItems.filter(item => item.is_in_purchase);

  useEffect(() => {
    const esc = (e) => e.key === 'Escape' && (closePurchaseModal());
    if (showPurchaseModal) window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  // eslint-disable-next-line react-hooks/exhaustive-deps
}, [showPurchaseModal]);

  useEffect(() => {
    if (showPurchaseModal) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [showPurchaseModal]);

  const handleAdd = async (id) => {
    try {
      const response = await addPurchaseItem(id);
      setAllItems(prev =>
        prev.map(item =>
          item.id === response.data.id ? response.data : item
        )
      );
      setAddSuccessMessage("Item added to purchase list.");
    } catch (error) {
      console.error("Error adding item to purchase:", error);
      alert("Failed to add item to purchase list.");
    }
    finally {
      setTimeout(() => setAddSuccessMessage(""), 3000);
    }
  };

  const handleAddAll = async () => {
    try {
      const response = await addPurchaseItems();
      setAllItems(response.data);
      if (groceryList.length !== 0) {
        setAddSuccessMessage("All items added to purchase list.");
      } else {
        setAddSuccessMessage("No items to add to purchase list.");
      }
    } catch (error) {
      console.error("Error adding items to purchase:", error);
      alert("Failed to add items to purchase list.");
    } finally {
      setTimeout(() => setAddSuccessMessage(""), 3000);
    }
  };

  const handleRemove = async (id) => {
    try {
      const response = await deletePurchaseItem(id);
      setAllItems(prev =>
        prev.map(item =>
          item.id === response.data.id ? response.data : item
        )
      );
      setRemoveSuccessMessage("Item removed from purchase list.");
    } catch (error) {
      console.error("Error removing item from purchase:", error);
      alert("Failed to remove item from purchase list.");
    } finally {
      setTimeout(() => setRemoveSuccessMessage(""), 3000);
    }
  };

  const handleRemoveAll = async () => {
    try {
      const response = await deletePurchaseItems();
      setAllItems(response.data);
      if (purchaseList.length !== 0) {
        setRemoveSuccessMessage("All items removed from purchase list.");
      }
      else {
        setRemoveSuccessMessage("No items in purchase list.");
      }
    } catch (error) {
      console.error("Error removing items from purchase:", error);
      alert("Failed to remove items from purchase list.");
    } finally {
      setTimeout(() => setRemoveSuccessMessage(""), 3000);
    }
  };

  const handlePurchase = async (id) => {
    try {
      const response = await updateGroceryPrediction(id);
      setAllItems(prev =>
        prev.filter(item => item.id !== response.data.id)
      );
      setPurchaseSuccessMessage("Item purchased and added to pantry.");
    } catch (error) {
      console.error("Error purchasing item:", error);
      alert("Failed to purchase item.");
    } finally {
      setTimeout(() => setPurchaseSuccessMessage(""), 3000);
    }
  };

  const handlePurchaseAll = async () => {
    try {
      await updateGroceryPredictions();
      setAllItems(prev => prev.filter(item => !item.is_in_purchase));
      if (purchaseList.length !== 0) {
        setPurchaseSuccessMessage("All items purchased and added to pantry.");
      } else {
        setPurchaseSuccessMessage("No items to purchase.");
      }
    } catch (error) {
      console.error("Error purchasing items:", error);
      alert("Failed to purchase items.");
    } finally {
      setTimeout(() => setPurchaseSuccessMessage(""), 3000);
      closePurchaseModal();
    }
  };

  const closePurchaseModal = () => {
    setShowPurchaseModalClass(false);
    setTimeout(() => setShowPurchaseModal(false), 300);
  };

  const formatQty = (qty, unit) => {
    const num = parseFloat(qty);
    if (unit === 'g' && num >= 1000) {
      const kg = Math.floor(num / 1000);
      const g = Math.round(num % 1000);
      return `${kg} kg${g > 0 ? ` ${g} g` : ''}`;
    }
    if (unit === 'ml' && num >= 1000) {
      const l = Math.floor(num / 1000);
      const ml = Math.round(num % 1000);
      return `${l} l${ml > 0 ? ` ${ml} ml` : ''}`;
    }
    return `${num} ${unit}`;
  };

  const formatDays = (days) => {
    if (days < 0) return "Invalid";

    if (days < 30) {
      if (days % 7 === 0) {
        const weeks = days / 7;
        return `${weeks} week${weeks > 1 ? "s" : ""}`;
      } else {
        const weeks = Math.floor(days / 7);
        const remainingDays = days % 7;

        let parts = [];
        if (weeks > 0) parts.push(`${weeks} week${weeks > 1 ? "s" : ""}`);
        if (remainingDays > 0) parts.push(`${remainingDays} day${remainingDays > 1 ? "s" : ""}`);
        return parts.join(" ");
      }
    }

    const years = Math.floor(days / 365);
    const months = Math.floor((days % 365) / 30);
    const remainingDays = (days % 365) % 30;

    let parts = [];
    if (years > 0) parts.push(`${years} year${years > 1 ? "s" : ""}`);
    if (months > 0) parts.push(`${months} month${months > 1 ? "s" : ""}`);
    if (remainingDays > 0) parts.push(`${remainingDays} day${remainingDays > 1 ? "s" : ""}`);

    return parts.join(" ");
  };

  const sortedGroceryList = [...groceryList].sort((a, b) => {
    if (sortOption === 'qty_high') return b.predicted_quantity - a.predicted_quantity;
    if (sortOption === 'qty_low') return a.predicted_quantity - b.predicted_quantity;
    if (sortOption === 'name_asc') return a.ingredient.name.localeCompare(b.ingredient.name);
    return 0;
  });

  return (
    <div className="container py-5">
      <div className="d-flex justify-content-between align-items-center mb-4">
        <h2><i className="bi bi-bag-check me-2"></i>Grocery Forecast</h2>
        <div className="d-flex gap-2">
          <button
            className="btn btn-primary px-4 py-2 d-flex gap-2 shadow-sm"
            onClick={handleAddAll}
          >
            <i className="bi bi-cart-plus"></i>
            Add All to Purchase
          </button>
          <button
            className="btn btn-success px-4"
            onClick={() => {
              setShowPurchaseModal(true);
              setTimeout(() => setShowPurchaseModalClass(true), 10);
              document.activeElement?.blur();
            }}
          >
            <i className="bi bi-list-ul me-2"></i> View purchase list
          </button>
        </div>
      </div>

      <div className="d-flex flex-wrap gap-3 mb-4 align-items-center">
        <div className="position-relative" style={{ width: '500px' }}>
          <input
            type="text"
            className="form-control pe-5"
            placeholder="Search ingredients..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
          {search && (
            <button
              type="button"
              className="btn-close position-absolute top-50 end-0 translate-middle-y me-2"
              onClick={() => setSearch('')}
              style={{ zIndex: 2 }}
            ></button>
          )}
        </div>
        <div className="d-flex align-items-center ms-auto" style={{ gap: '10px', whiteSpace: 'nowrap' }}>
          <label className="mb-0" htmlFor="sortSelect">Sort By :</label>
          <select
            className="form-select"
            value={sortOption}
            onChange={(e) => setSortOption(e.target.value)}
          >
            <option value="qty_high">Quantity: High to Low</option>
            <option value="qty_low">Quantity: Low to High</option>
            <option value="name_asc">Name: A to Z</option>
          </select>
        </div>
      </div>

      {error && (
        <div className="alert alert-danger text-center">
          {error}
          <button className="btn btn-sm btn-light ms-2" onClick={fetchAllItems}>
            Retry
          </button>
        </div>
      )}
      {loading && <div className="alert text-center">Loading predictions...</div>}
      {!loading && !error && sortedGroceryList.length === 0 && (
        <div className="alert alert-warning text-center">No grocery predictions found.</div>
      )}
      {!loading && !error && sortedGroceryList.length !== 0 && (
        <div className="row row-cols-1 row-cols-md-3 g-4">
          {sortedGroceryList.map((item) => {
            const qty = parseFloat(item.predicted_quantity);
            return (
              <div key={item.id} className="col">
                <div className="card h-100 shadow-sm rounded-4 p-4 hover-shadow transition">
                  <div className="d-flex justify-content-between align-items-center mb-3">
                    <h5 className="text-capitalize mb-0">{item.ingredient.name}</h5>
                  </div>
                  <ul className="list-unstyled small mb-4 text-muted">
                    <li className="mb-2">
                      <i className="bi bi-box-seam me-2 text-primary"></i>
                      <strong>Predicted:</strong> {formatQty(qty, item.ingredient.unit)}
                    </li>
                    <li className="mb-2">
                      <i className="bi bi-bag me-2 text-success"></i>
                      <strong>To buy:</strong> {formatQty(item.to_purchase, item.ingredient.unit)}
                    </li>
                    <li>
                      <i className="bi bi-calendar4 me-2 text-warning"></i>
                      <strong>For next:</strong> {formatDays(item.ingredient.shelf_life)}
                    </li>
                  </ul>
                  <div className="d-flex">
                    <button
                      className="btn btn-outline-primary w-100 rounded-pill d-flex align-items-center justify-content-center gap-2"
                      onClick={() => handleAdd(item.id)}
                    >
                      <i className="bi bi-cart-plus"></i> Add to Purchase
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {showPurchaseModal && (
        <div className={`modal fade ${showPurchaseModalClass ? 'show' : ''}`} style={{ display: 'block', backgroundColor: 'rgba(0,0,0,0.5)' }} role="dialog" aria-modal="true">
          <div className="modal-dialog modal-lg modal-dialog-centered modal-dialog-scrollable">
            <div className="modal-content">
              <div className="modal-header">
                <h5 className="modal-title"><i className="bi bi-cart-check me-2"></i> Purchase List</h5>
                <button type="button" className="btn-close" onClick={closePurchaseModal}></button>
              </div>
              <div className="modal-body">
                {purchaseList.length === 0 ? (
                  <div className="alert alert-warning text-center">No items in purchase list.</div>
                ) : (
                  <div className="table-responsive">
                    <table className="table table-hover align-middle">
                      <thead className="table-light">
                        <tr>
                          <th>#</th>
                          <th>Ingredient</th>
                          <th>Quantity</th>
                          <th>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {purchaseList.map((item, idx) => (
                          <tr key={item.id}>
                            <td>{idx + 1}</td>
                            <td>{item.ingredient.name}</td>
                            <td>{formatQty(item.to_purchase, item.ingredient.unit)}</td>
                            <td>
                              <div className="d-flex gap-2">
                                <button
                                  className="btn btn-success btn-sm"
                                  onClick={() => handlePurchase(item.id)}
                                >
                                  Purchased
                                </button>
                                <button
                                  className="btn btn-danger btn-sm"
                                  onClick={() => handleRemove(item.id)}
                                >
                                  Remove
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
              <div className="modal-footer">
                {/* <button className="btn btn-primary">
                  <i className="bi bi-download"></i> Download List
                </button> */}
                <button className="btn btn-danger" onClick={handleRemoveAll}>
                  <i className="bi bi-trash"></i> Remove All
                </button>
                <button className="btn btn-success" onClick={handlePurchaseAll}>
                  <i className="bi bi-check2-square"></i> Purchased All
                </button>
                <button className="btn btn-secondary" onClick={closePurchaseModal}>
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {addSuccessMessage && <div className="toast-message alert alert-success">{addSuccessMessage}</div>}

      {removeSuccessMessage && <div className="toast-message alert alert-success">{removeSuccessMessage}</div>}

      {purchaseSuccessMessage && <div className="toast-message alert alert-success">{purchaseSuccessMessage}</div>}
    </div>
  );
};

export default Grocery;
