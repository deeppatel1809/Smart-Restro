import React, { useEffect, useState } from 'react';
import {
  getIngredients,
  addIngredient,
  getIngredientQuantities,
  addIngredientQuantity,
  updateIngredientQuantity,
  deleteIngredientQuantity,
} from '../api/data';
import '../css/ingredientquantity.css';

const IngredientQuantity = ({ menuItemId, menuItemName, onClose }) => {
  const [ingredients, setIngredients] = useState([]);
  const [ingredientQuantity, setIngredientQuantity] = useState([]);

  const [ingredientLoading, setIngredientLoading] = useState(true);
  const [ingredientQuantityLoading, setIngredientQuantityLoading] = useState(true);
  
  const [ingredientError, setIngredientError] = useState(null);
  const [ingredientQuantityError, setIngredientQuantityError] = useState(null);

  const [modalClass, setModalClass] = useState(false);

  const [addSuccessMsg, setAddSuccessMsg] = useState('');
  const [updateSuccessMsg, setUpdateSuccessMsg] = useState('');
  const [deleteSuccessMsg, setDeleteSuccessMsg] = useState('');

  const [newName, setNewName] = useState('');
  const [newQuantity, setNewQuantity] = useState('');
  const [newUnit, setNewUnit] = useState('');

  const [showAddIngredient, setShowAddIngredient] = useState(false);
  const [newIngredientName, setNewIngredientName] = useState('');
  const [newIngredientUnit, setNewIngredientUnit] = useState('');
  const [newIngredientShelfLife, setNewIngredientShelfLife] = useState('');
  const [newIngredientThreshold, setNewIngredientThreshold] = useState('');

  const [addIngredientSuccessMsg, setAddIngredientSuccessMsg] = useState('');

  const addIngredientNameRef = React.useRef(null);

  const fetchIngredients = async () => {
    setIngredientLoading(true);
    setIngredientError(null);
    try {
      const response = await getIngredients();
      setIngredients(response.data);
    } catch (error) {
      console.error('Failed to fetch ingredients:', error);
      setIngredientError('Unable to load ingredients. Please try again later.')
    } finally {
      setIngredientLoading(false);
    }
  };

  useEffect(() => {
    fetchIngredients();
  }, []);

  const fetchIngredientQuantities = async () => {
    setIngredientQuantityLoading(true);
    setIngredientQuantityError(null);
    try {
      const res = await getIngredientQuantities(menuItemId);
      setIngredientQuantity(res.data);
    } catch (error) {
      console.error('Failed to fetch ingredient quantities:', error);
      setIngredientQuantityError('Unable to load ingredient quantities. Please try again later.')
    } finally {
      setIngredientQuantityLoading(false);
      setTimeout(() => setModalClass(true), 10);
    }
  };

  useEffect(() => {
    fetchIngredientQuantities();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const esc = (e) => e.key === 'Escape' && closeModal();
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    document.body.style.overflow = modalClass ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [modalClass]);

  const closeModal = () => {
    document.activeElement?.blur();
    setModalClass(false);
    setTimeout(onClose, 300);
  };

  useEffect(() => {
    if (showAddIngredient) {
      setTimeout(() => {
        addIngredientNameRef.current?.focus();
      }, 10);
    }
  }, [showAddIngredient]);

  useEffect(() => {
    if (addSuccessMsg || updateSuccessMsg || deleteSuccessMsg) {
      const timer = setTimeout(() => {
        setAddSuccessMsg('');
        setUpdateSuccessMsg('');
        setDeleteSuccessMsg('');
        setAddIngredientSuccessMsg('');
      }, 3000);
      return () => clearTimeout(timer);
    }
  }, [addSuccessMsg, updateSuccessMsg, deleteSuccessMsg, addIngredientSuccessMsg]);

  const handleAddIngredientQuantity = async (e) => {
    e.preventDefault();

    const newIngredientQuantity = {
      menu_item: menuItemId,
      ingredient: newName.trim(),
      quantity: parseFloat(newQuantity),
      unit: newUnit,
    }

    try {
      const res = await addIngredientQuantity(newIngredientQuantity);
      setAddSuccessMsg("Ingredient added to item.");
      setNewName('');
      setNewQuantity('');
      setNewUnit('');
      setIngredientQuantity(prev => [...prev, res.data]);
    } catch (error) {
      if (error.response?.status === 409) {
        alert("Ingredient already exists.");
      } else {
        console.error("Error adding ingredient quantity:", error);
        alert("Failed to add ingredient to menu item.");
      }
    }
  };

  const handleEditIngredientQuantity = async (e) => {
    e.preventDefault();

    try {
      for (const entry of ingredientQuantity) {
        await updateIngredientQuantity(entry.id, {
          quantity: parseFloat(entry.quantity),
          unit: entry.unit,
        });
      }
      setUpdateSuccessMsg("Ingredient updated successfully.");
      fetchIngredientQuantities();
    } catch (error) {
      console.error("Error updating ingredient quantity:", error);
      alert("Failed to update ingredient in menu item.");
    }
  };

  const handleDeleteIngredientQuantity = async (item) => {
    if (!window.confirm(`Are you sure you want to delete ${item.ingredient.name} from ${item.menu_item.name}?`)) return;
    try {
      await deleteIngredientQuantity(item.id);
      setDeleteSuccessMsg(`Ingredient deleted successfully.`);
      setIngredientQuantity(prev =>
        prev.filter(ing => ing.ingredient.name !== item.ingredient.name)
      );
    } catch (error) {
      console.error('Error deleting ingredient quantity:', error);
      setIngredientQuantityError('Failed to delete ingredient.');
    }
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
      setAddIngredientSuccessMsg('New ingredient added.');
      setNewName(res.data.name);
      closeNewIngredient();
    } catch (error) {
      if (error.response?.status === 409) {
        alert("Ingredient already exists. It has been selected.");
        setNewName(toTitleCase(newIngredientName.trim()));
        closeNewIngredient();
      } else {
        console.error('Error adding ingredient:', error);
        alert('Failed to add new ingredient.');
      }
    }
  };

  const closeNewIngredient = () => {
    setShowAddIngredient(false);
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
    <>
      {addSuccessMsg && (
        <div className="toast-message alert alert-success">{addSuccessMsg}</div>
      )}
      {updateSuccessMsg && (
        <div className="toast-message alert alert-success">{updateSuccessMsg}</div>
      )}
      {deleteSuccessMsg && (
        <div className="toast-message alert alert-success">{deleteSuccessMsg}</div>
      )}
      {addIngredientSuccessMsg && (
        <div className="toast-message alert alert-success">{addIngredientSuccessMsg}</div>
      )}
      <div
        className={`modal fade ${modalClass ? 'show' : ''}`}
        style={{ display: 'block', backgroundColor: 'rgba(0,0,0,0.5)' }}
      >
        <div className="modal-dialog modal-lg modal-dialog-centered modal-dialog-scrollable">
          <div className="modal-content">
            <div className="modal-header">
              <h5>Ingredient for : {menuItemName}</h5>
              <button className="btn-close" onClick={closeModal} />
            </div>
            <div className="modal-body">
              {ingredientError && ingredientQuantityError && (
                <div className="alert alert-danger text-center">
                  {"Unable to load ingredients and ingredient quantities. Please try again later."}
                  <button
                    className="btn btn-sm btn-light ms-2"
                    onClick={() => {
                      fetchIngredients();
                      fetchIngredientQuantities();
                    }}>
                    Retry
                  </button>
                </div>
              )}

              {ingredientQuantityError && !ingredientError && (
                <div className="alert alert-danger text-center">
                  {ingredientQuantityError} <button className="btn btn-sm btn-light ms-2" onClick={fetchIngredientQuantities}>Retry</button>
                </div>
              )}

              {!ingredientQuantityError && ingredientError && (
                <div className="alert alert-danger text-center">
                  {ingredientError} <button className="btn btn-sm btn-light ms-2" onClick={fetchIngredients}>Retry</button>
                </div>
              )}

              {(ingredientLoading || ingredientQuantityLoading) && !ingredientQuantityError && !ingredientError && (
                <div className="alert text-center">Loading...</div>
              )}

              {!(ingredientLoading || ingredientQuantityLoading) && !ingredientQuantityError && !ingredientError && (
                <>
                  <form onSubmit={handleAddIngredientQuantity}>
                    <div className="row align-items-end mb-4">
                      <div className="col-md-5">
                        <label className="form-label">Ingredient</label>
                        <select
                          className="form-select"
                          value={newName}
                          onChange={(e) => {
                            const selected = e.target.value;
                            if (selected === 'Add new ingredient') {
                              setShowAddIngredient(true);
                              setNewName('');
                              addIngredientNameRef.current?.focus();
                            } else {
                              setNewName(selected);
                              const ing = ingredients.find(i => i.name === selected);
                              if (ing) setNewUnit(ing.unit);
                              setShowAddIngredient(false);
                            }
                          }}
                          required
                        >
                          <option value="" disabled>-- Select --</option>
                          <option value="Add new ingredient" className="text-primary">Add New Ingredient</option>
                          {ingredients.map(ing => (
                            <option key={ing.id} value={ing.name}>{ing.name}</option>
                          ))}
                        </select>
                      </div>
                      <div className="col-md-2">
                        <label className="form-label">Quantity</label>
                        <input
                          type="number"
                          className="form-control"
                          value={newQuantity}
                          onChange={(e) => setNewQuantity(e.target.value)}
                          min="1"
                          max="99999999"
                          required
                        />
                      </div>
                      <div className="col-md-2">
                        <label className="form-label">Unit</label>
                        <select
                          className="form-select"
                          value={newUnit}
                          onChange={(e) => setNewUnit(e.target.value)}
                          required
                        >
                          {(function () {
                            const ing = ingredients.find(i => i.name === newName)
                            if (!ing) return null;
                            if (ing.unit === 'g') return ['g', 'kg'].map(u => <option key={u} value={u}>{u}</option>);
                            if (ing.unit === 'ml') return ['ml', 'l'].map(u => <option key={u} value={u}>{u}</option>);
                            return [ing.unit].map(u => <option key={u} value={u}>{u}</option>);
                          })()}
                        </select>
                      </div>
                      <div className="col-md-3 text-end d-flex gap-2">
                        <button className="btn btn-primary w-100" type='submit'>Add</button>
                        <button className="btn btn-outline-secondary w-100" onClick={() => {
                          setNewName('');
                          setNewQuantity('');
                          setNewUnit('');
                          setTimeout(() => document.activeElement?.blur(), 10);
                        }}>
                          Cancel
                        </button>
                      </div>
                    </div>
                  </form>
                  {showAddIngredient && (
                    <form onSubmit={handleAddIngredient}>
                      <div className="card border shadow-sm mb-4">
                        <div className="card-header bg-light d-flex justify-content-between align-items-center">
                          <h6 className="mb-0">Add New Ingredient</h6>
                          <div className="d-flex gap-2">
                            <button
                              className="btn btn-primary"
                              type="submit"
                            >
                              Add
                            </button>
                            <button
                              className="btn btn-outline-secondary"
                              type="button"
                              onClick={() => {
                                setShowAddIngredient(false);
                                setNewIngredientName('');
                                setNewIngredientUnit('');
                                setNewIngredientShelfLife('');
                                setNewIngredientThreshold('');
                              }}
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                        <div className="card-body py-3 px-3">
                          <div className="row gx-2 gy-3 align-items-end">
                            <div className="col-md-3">
                              <label className="form-label mb-2">Ingredient Name</label>
                              <input
                                type="text"
                                className="form-control"
                                placeholder="e.g. Tomato"
                                value={newIngredientName}
                                onChange={(e) => setNewIngredientName(e.target.value)}
                                ref={addIngredientNameRef}
                                maxLength={100}
                                required
                              />
                            </div>

                            <div className="col-md-2">
                              <label className="form-label mb-2">Unit</label>
                              <select
                                className="form-select"
                                value={newIngredientUnit}
                                onChange={(e) => setNewIngredientUnit(e.target.value)}
                                required
                              >
                                <option value="" disabled>-- Unit --</option>
                                <option value="g">g</option>
                                <option value="ml">ml</option>
                                <option value="pcs">pcs</option>
                              </select>
                            </div>

                            <div className="col-md-3">
                              <label className="form-label mb-2">Shelf Life (in days)</label>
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

                            <div className="col-md-4">
                              <label className="form-label mb-2">Threshold (in selected unit)</label>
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
                        </div>
                      </div>
                    </form>
                  )}

                  <form onSubmit={handleEditIngredientQuantity}>
                    {ingredientQuantity.length === 0 ? (
                      <div className="alert alert-warning text-center">
                        No ingredients found.
                      </div>
                      ) : (
                        <table className="table table-bordered text-center">
                          <thead className="table-light">
                            <tr>
                              <th style={{width: '30%' }}>Ingredient</th>
                              <th style={{width: '30%' }}>Quantity</th>
                              <th style={{width: '20%' }}>Unit</th>
                              <th style={{width: '10%' }}>Actions</th>
                            </tr>
                          </thead>
                          <tbody>
                          {ingredientQuantity.map((entry, index) => {
                            const ing = ingredients.find(
                              i => i.name === entry.ingredient.name
                            );
                            const unitOptions =
                              ing?.unit === 'g'
                                ? ['g', 'kg']
                                : ing?.unit === 'ml'
                                ? ['ml', 'l']
                                : ing?.unit === 'pcs'
                                ? ['pcs']
                                : ing?.unit
                                ? [ing.unit]
                                : [];

                            return (
                              <tr key={entry.id}>
                                <td>{entry.ingredient.name}</td>
                                <td>
                                  <input
                                    type="number"
                                    value={entry.quantity}
                                    min="1"
                                    max="99999999"
                                    onChange={(e) => {
                                      const updated = [...ingredientQuantity];
                                      updated[index].quantity = e.target.value;
                                      setIngredientQuantity(updated);
                                    }}
                                    className="form-control"
                                    required
                                  />
                                </td>
                                <td>
                                  <select
                                    className="form-select"
                                    value={entry.unit}
                                    onChange={(e) => {
                                      const updated = [...ingredientQuantity];
                                      updated[index].unit = e.target.value;
                                      setIngredientQuantity(updated);
                                    }}
                                    required
                                  >
                                    {unitOptions.map((unit) => (
                                      <option key={unit} value={unit}>
                                        {unit}
                                      </option>
                                    ))}
                                  </select>
                                </td>
                                <td>
                                  <button
                                    type="button"
                                    className="btn btn-sm btn-danger"
                                    onClick={() => handleDeleteIngredientQuantity(entry)}
                                  >
                                    Delete
                                  </button>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    )}
                    <div className="modal-footer">
                      <button className="btn btn-secondary" type="button" onClick={closeModal}>
                        Close
                      </button>
                      <button className="btn btn-primary" type="submit">
                        Save Changes
                      </button>
                    </div>
                  </form>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default IngredientQuantity;
