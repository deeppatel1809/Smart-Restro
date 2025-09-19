import React, { useState, useEffect ,useRef } from 'react';
import { getPantryItems, updatePantryItem, deletePantryItem, addPantryItem, getIngredients, addIngredient} from '../api/data.js';
import '../css/pantry.css';

const Pantry = () => {
  const [pantryItems, setPantryItems] = useState([]);
  const [loadingPantryItems, setLoadingPantryItems] = useState(true);
  const [pantryError, setPantryError] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortOption, setSortOption] = useState('');

  const [ingredients, setIngredients] = useState([]);
  const [loadingIngredients, setLoadingIngredients] = useState(true);
  const [ingredientsError, setIngredientsError] = useState(null);

  const [editingItem, setEditingItem] = useState(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editForm, setEditForm] = useState({ quantity: '', unit: '' });
  const [editModalClass, setEditModalClass] = useState(false);
  const [editSuccessMsg, setEditSuccessMsg] = useState('');
  const [noChangesMsg, setNoChangesMsg] = useState('');

  const [deletingId, setDeletingId] = useState(null);
  const [deleteSuccessMsg, setDeleteSuccessMsg] = useState('');

  const [showAddModal, setShowAddModal] = useState(false);
  const [addModalClass, setAddModalClass] = useState(false);
  const [addForm, setAddForm] = useState({ ingredient: '', quantity: '', unit: '',shelf_life: '', threshold: '' });
  const [addSuccessMsg, setAddSuccessMsg] = useState('');

  const [showAddIngredientModal, setShowAddIngredientModal] = useState(false);
  const [addIngredientModalClass, setAddIngredientModalClass] = useState(false);
  const [newIngredientName, setNewIngredientName] = useState('');
  const [newIngredientUnit, setNewIngredientUnit] = useState('');
  const [newIngredientShelfLife, setNewIngredientShelfLife] = useState('');
  const [newIngredientThreshold, setNewIngredientThreshold] = useState('');

  const [addIngredientSuccessMsg, setAddIngredientSuccessMsg] = useState('');

  const addIngredientNameRef = useRef(null);

  const fetchPantryItems = async () => {
    setLoadingPantryItems(true);
    setPantryError(null);
    try {
      const response = await getPantryItems();
      setPantryItems(response.data);
    } catch (error) {
      console.error('Error fetching pantry items:', error);
      setPantryError('Failed to load pantry items. Please try again later.');
    } finally {
      setLoadingPantryItems(false);
    }
  };

  useEffect(() => {
    fetchPantryItems();
  }, []);

  const fetchIngredients = async () => {
    setLoadingIngredients(true);
    setIngredientsError(null);
    try {
      const response = await getIngredients();
      setIngredients(response.data);
    } catch (error) {
      console.error('Error fetching ingredients:', error);
      setIngredientsError('Failed to load ingredients. Please try again later.');
    } finally {
      setLoadingIngredients(false);
    }
  };

  useEffect(() => {
    fetchIngredients();
  }, []);

  const filteredItems = pantryItems.filter(item =>
    item.ingredient?.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const sortedItems = [...filteredItems].sort((a, b) => {
    if (sortOption === 'qty_low') return a.quantity - b.quantity;
    if (sortOption === 'qty_high') return b.quantity - a.quantity;
    if (sortOption === 'updated_latest') return new Date(b.last_updated) - new Date(a.last_updated);
    if (sortOption === 'updated_earliest') return new Date(a.last_updated) - new Date(b.last_updated);
    return 0;
  });

  const esc = (e) => {
    if (e.key === 'Escape') {
      if (showEditModal) closeEditModal();
      else if (showAddIngredientModal) closeNewIngredient();
      else if (showAddModal) closeAddModal();
    }
  };

  useEffect(() => {
    if (showEditModal || showAddModal || showAddIngredientModal) {
      window.addEventListener('keydown', esc);
    }

    return () => {
      window.removeEventListener('keydown', esc);
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showEditModal, showAddModal, showAddIngredientModal]);

  useEffect(() => {
    if (showEditModal || showAddModal || showAddIngredientModal) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [showEditModal, showAddModal, showAddIngredientModal]);
  
  const handleEditClick = (item) => {
    document.activeElement?.blur();
    setEditingItem(item);
    setEditForm({id:item.id, ingredient:item.ingredient.name, quantity: item.quantity, unit: item.ingredient.unit, shelf_life: item.ingredient.shelf_life, threshold: item.ingredient.threshold });
    setShowEditModal(true);
    setTimeout(() => setEditModalClass(true), 10);
  };

  const handleEditChange = (e) => {
    const { name, value } = e.target;
    if (name === 'ingredient') {
      const ing = ingredients.find(i => i.name === value);
      if (ing) {
        let defaultUnit = '';
        if (ing.unit === 'pcs') defaultUnit = 'pcs';

        setEditForm(prev => ({
          ...prev,
          ingredient: value,
          unit: defaultUnit,
        }));
        return;
      }
    }

    setEditForm(prev => ({ ...prev, [name]: value }));
  };

  const handleEditSubmit = async (e) => {

    e.preventDefault();

    const { id, ingredient, quantity, unit, shelf_life, threshold } = editForm;

    const trimmedIngredient = ingredient.trim();
    const trimmedUnit = unit.trim();

    const noChanges =
      trimmedIngredient === editingItem.ingredient.name &&
      quantity === editingItem.quantity &&
      trimmedUnit === editingItem.ingredient.unit &&
      shelf_life === editingItem.ingredient.shelf_life &&
      threshold === editingItem.ingredient.threshold;

    if (noChanges) {
      setNoChangesMsg('No changes detected.');
      closeEditModal();
      setTimeout(() => setNoChangesMsg(''), 3000);
      return;
    }

    const updatedItem = {
      id: parseInt(id),
      ingredient: {
        name: ingredient.trim(),
        shelf_life: shelf_life,
        threshold: threshold,
      },
      unit: unit.trim(),
      quantity: quantity,
    };

    try {
      const response = await updatePantryItem(editingItem.id, updatedItem);
      setPantryItems(prev =>
        prev.map(item =>
          item.id === editingItem.id ? response.data : item
        )
      );
      setEditSuccessMsg('Pantry item updated successfully.');
    } catch (error) {
      console.error('Error updating pantry item:', error);
      alert('Failed to update pantry item.');
    } finally {
      closeEditModal();
      setTimeout(() => setEditSuccessMsg(''), 3000);
    }
  };

  const closeEditModal = () => {
    setEditModalClass(false);
    setTimeout(() => setShowEditModal(false), 300);
    setTimeout(() => setEditingItem(null), 300);
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this pantry item?')) return;
    setDeletingId(id);
    try {
      await deletePantryItem(id);
      setPantryItems(prev => prev.filter(item => item.id !== id));
      setDeleteSuccessMsg('Pantry item deleted successfully.');
    } catch (error) {
      console.error('Error deleting pantry item:', error);
      alert('Failed to delete pantry item.');
    } finally {
      setDeletingId(null);
      setTimeout(() => setDeleteSuccessMsg(''), 3000);
    }
  };

  const handleAddChange = (e) => {
    const { name, value } = e.target;

    if (name === 'ingredient') {
      const ing = ingredients.find(i => i.name === value);
      if (ing) {
        let defaultUnit = '';
        if (ing.unit === 'pcs') defaultUnit = 'pcs';

        setAddForm(prev => ({
          ...prev,
          ingredient: value,
          unit: defaultUnit,
        }));
        return;
      }
    }

    setAddForm(prev => ({ ...prev, [name]: value }));
  };

  const handleAddSubmit = async (e) => {

    e.preventDefault();

    const { ingredient, quantity, unit } = addForm;

    const newItem = {
      ingredient: { name: ingredient.trim() },
      quantity: (unit.trim() === 'kg' || unit.trim() === 'l') ? (parseFloat(quantity).toFixed(2) * 1000) : (parseFloat(quantity).toFixed(2)),
    };

    try {
      const response = await addPantryItem(newItem);
      if (!response.data) {
        fetchPantryItems();
      }
      setPantryItems(prev => [...prev, response.data]);
      setAddSuccessMsg('Pantry item added successfully.');
      closeAddModal();
      setTimeout(() => setAddSuccessMsg(''), 3000);
    } catch (error) {
      console.error("Error adding pantry item:", error);
      alert('Failed to add pantry item.');
    }
  };

  const closeAddModal = () => {
    setAddModalClass(false);
    setTimeout(() => setShowAddModal(false), 300);
    setTimeout(() => {
      setAddForm({ ingredient: '', quantity: '', unit: '' });
    }, 300);
  };

   const handleAddIngredient = async (e) => {
    e.preventDefault();

    const newIngredient = {
      name: toTitleCase(newIngredientName.trim()),
      unit: newIngredientUnit,
      shelf_life: newIngredientShelfLife,
      threshold: newIngredientThreshold
    };
    
    try {
      const res = await addIngredient(newIngredient);
      setIngredients(prev => [...prev, res.data]);
      setAddIngredientSuccessMsg('New ingredient added successfully.');
      setAddForm(prev => ({
        ...prev, ingredient: res.data.name
      }));
      closeNewIngredient();
      setTimeout(() => setAddIngredientSuccessMsg(''), 3000);
    } catch (error) {
      if (error.response?.status === 409) {
        alert("Ingredient already exists. It has been selected.");
        setAddForm(prev => ({
          ...prev,
          ingredient: toTitleCase(newIngredientName.trim()),
        }));
        closeNewIngredient();
      } else {
        console.error('Error adding ingredient:', error);
        alert('Failed to add new ingredient.');
      }
    }
  };

  const openNewIngredient = () => {
    setAddModalClass(false);
    setTimeout(() => setShowAddModal(false), 300);
    setShowAddIngredientModal(true);
    setTimeout(() => setAddIngredientModalClass(true), 300);
    setNewIngredientName('');
    setNewIngredientUnit('');
    setNewIngredientShelfLife('');
    setNewIngredientThreshold('');
    setAddForm(prev => ({ ...prev, ingredient: '' }));
    setTimeout(() => {
      addIngredientNameRef.current?.focus();
    }, 100);
  };

  const closeNewIngredient = () => {
    setAddIngredientModalClass(false);
    setTimeout(() => {
      setShowAddIngredientModal(false);
      setShowAddModal(true);
      setTimeout(() => setAddModalClass(true), 10);
    }, 300);

    setNewIngredientName('');
    setNewIngredientUnit('');
    setNewIngredientShelfLife('');
    setNewIngredientThreshold('');
  };

  function toTitleCase(str) {
    return str
      .toLowerCase()
      .split(' ')
      .filter(word => word.trim() !== '')
      .map(word => word[0].toUpperCase() + word.slice(1))
      .join(' ');
  }

  return (
    <div className="container py-5">
      <div className="d-flex justify-content-between align-items-center mb-4">
        <h2 className="text-dark"><i className="bi bi-box-seam me-2"></i>Pantry Inventory</h2>
        <button
          className="btn btn-success px-4"
          onClick={() => {
            setShowAddModal(true);
            setTimeout(() => setAddModalClass(true), 10);
            document.activeElement?.blur();
          }}
        >
          <i className="bi bi-plus-lg me-2"></i> Add New Item
        </button>
      </div>

      <div className="row g-3 mb-4">
        <div className="col-md-6">
          <div className="position-relative">
            <input
              type="text"
              className="form-control"
              placeholder="Search ingredients..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            {searchQuery && (
              <button
                type="button"
                className="btn btn-sm btn-close position-absolute top-50 end-0 translate-middle-y me-2"
                onClick={() => setSearchQuery('')}
                style={{ zIndex: 5 }}
              ></button>
            )}
          </div>
        </div>
        <div className="col-md-4 ms-auto">
          <div className="d-flex align-items-center ms-auto" style={{ gap: '10px', whiteSpace: 'nowrap' }}>
            <label className="mb-0" htmlFor="sortSelect">Sort By :</label>
            <select
              className="form-select"
              value={sortOption}
              onChange={(e) => setSortOption(e.target.value)}
            >
              <option value="qty_low">Quantity: Low to High</option>
              <option value="qty_high">Quantity: High to Low</option>
              <option value="updated_latest">Updated: Latest First</option>
              <option value="updated_earliest">Updated: Earliest First</option>
            </select>
          </div>
        </div>
      </div>

      {pantryError && ingredientsError && (
        <div className="alert alert-danger text-center">
          {"Unable to load pantry items and ingredients. Please try again later."}
          <button
            className="btn btn-sm btn-light ms-2"
            onClick={() => {
              fetchPantryItems();
              fetchIngredients();
            }}>
            Retry
          </button>
        </div>
      )}

      {pantryError && !ingredientsError && (
        <div className="alert alert-danger text-center">
          {pantryError}
          <button className="btn btn-sm btn-light ms-2" onClick={fetchPantryItems}>Retry</button>
        </div>
      )}

      {!pantryError && ingredientsError && (
        <div className="alert alert-danger text-center">
          {ingredientsError}
          <button className="btn btn-sm btn-light ms-2" onClick={fetchIngredients}>Retry</button>
        </div>
      )}

      {(loadingPantryItems || loadingIngredients) && !pantryError && !ingredientsError && <div className="alert text-center">Loading...</div>}

      {!(loadingPantryItems || loadingIngredients) && !pantryError && !ingredientsError && (
        filteredItems.length === 0 ? (
          <div className="alert alert-warning text-center">No pantry items found.</div>
        ) : (
          <div className="table-responsive">
            <table className="table table-bordered">
              <thead className="table-light">
                <tr>
                  <th style={{ width: '30%' }}>Ingredient</th>
                  <th style={{ width: '15%' }}>Quantity</th>
                  <th style={{ width: '25%' }}>Last Updated</th>
                  <th style={{ width: '10%' }}>Status</th>
                  <th style={{ width: '20%' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {sortedItems.map(item => {
                  const { id, quantity, last_updated, ingredient } = item;
                  const name = ingredient?.name || 'Unnamed';
                  const unit = ingredient?.unit || 'Unnamed';
                  const threshold = parseFloat(ingredient?.threshold || 0);
                  const isLow = parseFloat(quantity) < threshold;

                  return (
                    <tr key={id}>
                      <td>{name}</td>
                      <td className="fw-semibold">
                        {(() => {
                          const qty = parseFloat(quantity);
                          if (unit === 'g' && qty >= 1000) {
                            const kg = Math.floor(qty / 1000);
                            const g = qty % 1000;
                            return `${kg} kg${g > 0 ? ` ${g} g` : ''}`;
                          }
                          if (unit === 'ml' && qty >= 1000) {
                            const l = Math.floor(qty / 1000);
                            const ml = qty % 1000;
                            return `${l} l${ml > 0 ? ` ${ml} ml` : ''}`;
                          }
                          return `${qty} ${unit}`;
                        })()}
                      </td>
                      <td>{new Date(last_updated).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}</td>
                      <td>
                        <span className={`badge ${isLow ? 'bg-danger' : 'bg-success'}`}>
                          {isLow ? 'Low' : 'OK'}
                        </span>
                      </td>
                      <td>
                        <button className="btn btn-sm btn-outline-primary me-2" onClick={() => handleEditClick(item)}>
                          <i className="bi bi-pencil-square me-1"></i>Edit
                        </button>
                        <button className="btn btn-sm btn-outline-danger" onClick={() => handleDelete(id)} disabled={deletingId === id}>
                          {deletingId === id ? <span className="spinner-border spinner-border-sm"></span> : <i className="bi bi-trash me-1"></i>}
                          Delete
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )
      )}

      {showEditModal && (
        <div className={`modal fade ${editModalClass ? 'show' : ''}`} style={{ display: 'block', backgroundColor: 'rgba(0,0,0,0.5)' }}>
          <div className="modal-dialog modal-lg modal-dialog-centered">
            <div className="modal-content">
              <form onSubmit={handleEditSubmit}>
                <div className="modal-header">
                  <h5>Edit Pantry Item</h5>
                  <button type="button" className="btn-close" onClick={closeEditModal}></button>
                </div>
                <div className="modal-body">
                  <div className="mb-3">
                    <label className="form-label">Ingredient</label>
                    <input
                      type="text"
                      className="form-control"
                      name="ingredient"
                      value={editForm.ingredient}
                      disabled
                    />
                  </div>
                  <div className="mb-3">
                    <label className="form-label">Quantity</label>
                    <input
                      type="number"
                      className="form-control"
                      name="quantity"
                      value={editForm.quantity}
                      onChange={handleEditChange}
                      required
                      min="1"
                      max="99999999"
                    />
                  </div>
                  <div className="mb-3">
                    {(() => {
                      const selectedIng = ingredients.find(ing => ing.name === editForm.ingredient);
                      const baseUnit = selectedIng?.unit || '';
                      
                      let allowedUnits = [];
                      if (baseUnit === 'g') allowedUnits = ['g', 'kg'];
                      else if (baseUnit === 'ml') allowedUnits = ['ml', 'l'];
                      else if (baseUnit === 'pcs') allowedUnits = ['pcs'];

                      return (
                        <>
                          <label className="form-label">Unit</label>
                          <select
                            className="form-select"
                            name="unit"
                            value={editForm.unit}
                            onChange={handleEditChange}
                            required
                          >
                            <option value="" disabled>-- Select unit --</option>
                            {allowedUnits.map(u => (
                              <option key={u} value={u}>{u}</option>
                            ))}
                          </select>
                        </>
                      );
                    })()}
                  </div>
                  <div className="mb-3">
                    <label className="form-label">Shelf Life (in days)</label>
                    <input
                      type="number"
                      className="form-control"
                      name="shelf_life"
                      min="1"
                      max="99999999"
                      value={editForm.shelf_life}
                      onChange={handleEditChange}
                      required
                    />
                  </div>
                  <div className="mb-3">
                    <label className="form-label">
                      Threshold (
                      {{
                        g: 'in g',
                        kg: 'in g',
                        ml: 'in ml',
                        l: 'in ml',
                        pcs: 'in pcs'
                      }[editForm.unit] || 'in selected unit'}
                      )
                    </label>
                    <input
                      type="number"
                      className="form-control"
                      name="threshold"
                      min="0"
                      max="99999999"
                      value={editForm.threshold}
                      onChange={handleEditChange}
                      required
                    />
                  </div>
                </div>
                <div className="modal-footer">
                  <button type="button" className="btn btn-secondary" onClick={closeEditModal}>Cancel</button>
                  <button type="submit" className="btn btn-primary">Save</button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {showAddModal && (
        <div className={`modal fade ${addModalClass ? 'show' : ''}`} style={{ display: 'block', backgroundColor: 'rgba(0,0,0,0.5)' }} role="dialog" aria-modal="true">
          <div className="modal-dialog modal-lg modal-dialog-centered">
            <div className="modal-content">
              <div className="modal-header">
                <h5>Add Pantry Item</h5>
                <button type="button" className="btn-close" onClick={closeAddModal} aria-label="Close"></button>
              </div>
              <form onSubmit={handleAddSubmit}>
                <div className="modal-body">
                  <div className="mb-3">
                    <label className="form-label">Ingredient</label>
                    <select className="form-select" name="ingredient" value={addForm.ingredient} required
                      onChange={(e) => {
                        const selected = e.target.value;
                        if (selected === 'Add new ingredient') {
                          openNewIngredient();
                        } else {
                          setAddForm(prev => ({ ...prev, ingredient: selected }));
                          setShowAddIngredientModal(false);
                          setAddIngredientModalClass(false);
                        }
                      }}
                    >
                      <option value="" disabled>-- Select an ingredient --</option>
                      <option value="Add new ingredient" className='text-primary'>Add new ingredient</option>
                      {ingredients.map((ing) => (
                        <option key={ing.id} value={ing.name}>{ing.name}</option>
                      ))}
                    </select>
                  </div>
                  <div className="mb-3">
                    <label className="form-label">Quantity</label>
                    <input type="number" className="form-control" name="quantity" value={addForm.quantity} onChange={handleAddChange} min="1" max="99999999" required/>
                  </div>
                  <div className="mb-3">
                    {(() => {
                      const selectedIng = ingredients.find(ing => ing.name === addForm.ingredient);
                      const baseUnit = selectedIng?.unit || '';
                      
                      let allowedUnits = [];
                      if (baseUnit === 'g') allowedUnits = ['g', 'kg'];
                      else if (baseUnit === 'ml') allowedUnits = ['ml', 'l'];
                      else if (baseUnit === 'pcs') allowedUnits = ['pcs'];

                      return (
                        <>
                          <label className="form-label">Unit</label>
                          <select
                            className="form-select"
                            name="unit"
                            value={addForm.unit}
                            onChange={handleAddChange}
                            required
                          >
                            <option value="" disabled>-- Select unit --</option>
                            {allowedUnits.map(u => (
                              <option key={u} value={u}>{u}</option>
                            ))}
                          </select>
                        </>
                      );
                    })()}
                  </div>
                </div>
                <div className="modal-footer">
                  <button className="btn btn-secondary" type="button" onClick={closeAddModal}>Cancel</button>
                  <button className="btn btn-primary" type="submit">Add Item</button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {showAddIngredientModal && (
        <div className={`modal fade ${addIngredientModalClass ? 'show' : ''}`} style={{ display: 'block', backgroundColor: 'rgba(0,0,0,0.5)' }}>
          <div className="modal-dialog modal-lg modal-dialog-centered">
            <div className="modal-content">
              <form onSubmit={handleAddIngredient}>
                <div className="modal-header">
                  <h5 className="modal-title">Add New Ingredient</h5>
                  <button type="button" className="btn-close" onClick={closeNewIngredient}></button>
                </div>
                <div className="modal-body">
                  <div className='mb-3'>
                    <label className="form-label">Ingredient Name</label>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="e.g. Tomato"
                      value={newIngredientName}
                      onChange={(e) => setNewIngredientName(e.target.value)}
                      maxLength={100}
                      ref={addIngredientNameRef}
                      required
                    />
                  </div>

                  <div className="mb-3">
                    <label className="form-label">Unit</label>
                    <select
                      className="form-select"
                      value={newIngredientUnit}
                      onChange={(e) => setNewIngredientUnit(e.target.value)}
                      required
                    >
                      <option value="" disabled>-- Select --</option>
                      <option value="g">g</option>
                      <option value="ml">ml</option>
                      <option value="pcs">pcs</option>
                    </select>
                  </div>

                  <div className="mb-3">
                    <label className="form-label">Shelf Life (in days)</label>
                    <input
                      type="number"
                      className="form-control"
                      min="1"
                      max="99999999"
                      value={newIngredientShelfLife}
                      onChange={(e) => setNewIngredientShelfLife(e.target.value)}
                      required
                    />
                  </div>

                  <div className="mb-3">
                    <label className="form-label">Threshold (in selected unit)</label>
                    <input
                      type="number"
                      className="form-control"
                      min="0"
                      max="99999999"
                      value={newIngredientThreshold}
                      onChange={(e) => setNewIngredientThreshold(e.target.value)}
                      required
                    />
                  </div>
                </div>
                <div className="modal-footer">
                  <button type="button" className="btn btn-secondary" onClick={closeNewIngredient}>Cancel</button>
                  <button type="submit" className="btn btn-primary">Add Ingredient</button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {editSuccessMsg && <div className="toast-message alert alert-success">{editSuccessMsg}</div>}

      {noChangesMsg && <div className="toast-message alert alert-success">{noChangesMsg}</div>}

      {deleteSuccessMsg && <div className="toast-message alert alert-success">{deleteSuccessMsg}</div>}

      {addSuccessMsg && <div className="toast-message alert alert-success">{addSuccessMsg}</div>}

      {addIngredientSuccessMsg && <div className="toast-message alert alert-success">{addIngredientSuccessMsg}</div>}
    </div>
  );
};

export default Pantry;
