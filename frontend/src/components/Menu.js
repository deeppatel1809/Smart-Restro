import React, { useState, useEffect } from 'react';
import { getMenuItems, getCategories, deleteMenuItem, updateMenuItem , addMenuItem, addCategory, deleteCategory } from '../api/data.js';
import '../css/menu.css';
import IngredientQuantity from './IngredientQuantity';

const Menu = () => {
  const [menuItems, setMenuItems] = useState([]);
  const [loadingMenuItems , setloadingMenuItems] = useState(true);

  const [categories, setCategories] = useState([]);
  const [loadingCategories , setloadingCategories] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');

  const [deletingId, setDeletingId] = useState(null);
  const [deleteSuccessMsg, setDeleteSuccessMsg] = useState('');

  const [editingItem, setEditingItem] = useState(null);
  const [editForm, setEditForm] = useState({
    id: '',
    name: '',
    description: '',
    price: '',
    category: ''
  });

  const [editSuccessMsg, setEditSuccessMsg] = useState('');
  const [noChangesMsg, setNoChangesMsg] = useState('');
  const [showEditModal, setShowEditModal] = useState(false);

  const [menuItemsError, setMenuItemsError] = useState(null);
  const [categoryError, setCategoryError] = useState(null);

  const [showAddModal, setShowAddModal] = useState(false);
  const [addForm, setAddForm] = useState({
    name: '',
    description: '',
    price: '',
    category: ''
  });
  const [addSuccessMsg, setAddSuccessMsg] = useState('');

  const [editModalClass, setEditModalClass] = useState(false);
  const [addModalClass, setAddModalClass] = useState(false);

  const [newCategoryName, setNewCategoryName] = useState('');
  const [addingCategory, setAddingCategory] = useState(false);

  const addNameRef = React.useRef(null);
  const editNameRef = React.useRef(null);
  const addCategoryRef = React.useRef(null);
  const editCategoryRef = React.useRef(null);

  const [deleteCategoryMsg, setDeleteCategoryMsg] = useState('');

  const [showRecipeModal, setShowRecipeModal] = useState(false);
  const [selectedItem, setSelectedItem] = useState(null);

  const fetchMenuItems = async () => {
    setloadingMenuItems(true);
    setMenuItemsError(null);
    try {
      const response = await getMenuItems();
      setMenuItems(response.data);
    } catch (error) {
      console.error("Error fetching menu items:", error);
      setMenuItemsError("Unable to load menu items. Please try again later.");
    } finally {
      setloadingMenuItems(false);
    }
  };

  useEffect(() => {
    fetchMenuItems();
  }, []);

  const fetchCategories = async () => {
    setloadingCategories(true);
    setCategoryError(null);
    try {
      const response = await getCategories();
      const fetched = response.data.map(cat => cat.name).filter(Boolean);
      setCategories(['All',  ...new Set(fetched)]);
    } catch (error) {
      console.error("Error fetching categories:", error);
      setCategoryError("Unable to load categories. Please try again later.");
      setCategories(['All']);
    } finally {
      setloadingCategories(false);
    }
  };

  useEffect(() => {
    fetchCategories();
  }, []);

  useEffect(() => {
      const esc = (e) => e.key === 'Escape' && (closeEditModal() || closeAddModal());
      if (showEditModal) window.addEventListener('keydown', esc);
      if (showAddModal) window.addEventListener('keydown', esc);
      return () => window.removeEventListener('keydown', esc);
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [showEditModal, showAddModal]);

  useEffect(() => {
    if (showEditModal || showAddModal) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [showEditModal, showAddModal]);

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this menu item?')) return;

    setDeletingId(id);
    try {
      await deleteMenuItem(id);
      setMenuItems(prev => prev.filter(item => item.id !== id));
      setDeleteSuccessMsg('Item deleted successfully.');
    } catch (error) {
      console.error("Error deleting item:", error);
      alert('Failed to delete item.');
    } finally {
      setDeletingId(null);
      setTimeout(() => setDeleteSuccessMsg(''), 3000);
    }
  };

  const handleEditClick = (item) => {
    document.activeElement?.blur();
    setEditingItem(item);
    setEditForm({
      id: item.id,
      name: item.name,
      description: item.description,
      price: item.price,
      category: item.category.name
    });
    setShowEditModal(true);
    setTimeout(() => setEditModalClass(true), 10);
  };

  const handleEditChange = (e) => {
    const { name, value } = e.target;
    setEditForm(prev => ({ ...prev, [name]: value }));
  };

  const handleEditSubmit = async (e) => {

    e.preventDefault();

    const { id, name, description, price, category } = editForm;

    const trimmedName = name.trim();
    const trimmedDescription = description.trim();
    const parsedPrice = parseFloat(price);
    const trimmedCategory = category.trim();

    const noChanges =
      trimmedName === editingItem.name &&
      trimmedDescription === editingItem.description &&
      parsedPrice === parseFloat(editingItem.price) &&
      trimmedCategory === editingItem.category.name;

    if (noChanges) {
      setNoChangesMsg('No changes detected.');
      closeEditModal();
      setTimeout(() => setNoChangesMsg(''), 3000);
      return;
    }

    const updatedItem = {
      id: parseInt(id),
      name: trimmedName,
      description: trimmedDescription,
      price: parsedPrice,
      category: { name: trimmedCategory }
    };

    try {
      const response = await updateMenuItem(id, updatedItem);
      setMenuItems(prev =>
        prev.map(item => (item.id === id ? response.data : item))
      );
      setEditSuccessMsg('Item updated successfully.');
      closeEditModal();
      resetEditState();
      setTimeout(() => setEditSuccessMsg(''), 3000);
    } catch (error) {
      if (error.response?.status === 409) {
        alert('Another menu item with this name already exists.');
        setEditForm(prev => ({ ...prev, name: '' }));
        setTimeout(() => editNameRef.current?.focus(), 0);
      } else {
        console.error("Error updating item:", error);
        alert('Failed to update item.');
      }
    }
  };

  const closeEditModal = () => {
    setEditModalClass(false);
    setAddingCategory(false)
    setTimeout(() => setShowEditModal(false), 300);
    setTimeout(resetEditState, 300);
  };

  const resetEditState = () => {
    setEditingItem(null);
    setEditForm({ id: '', name: '', description: '', price: '', category: '' });
  };

  const handleAddChange = (e) => {
    const { name, value } = e.target;
    setAddForm(prev => ({ ...prev, [name]: value }));
  };

  const handleAddSubmit = async (e) => {

    e.preventDefault();

    const { name, description, price, category } = addForm;

    const newItem = {
      
      name: name.trim(),
      description: description.trim(),
      price: parseFloat(price).toFixed(2),
      category: { name: category.trim() }
    };

    try {
      const response = await addMenuItem(newItem);
      setMenuItems(prev => [...prev, response.data]);
      setAddSuccessMsg('Item added successfully.');
      closeAddModal();
      setTimeout(() => setAddSuccessMsg(''), 3000);
    } catch (error) {
      if (error.response?.status === 409) {
        alert('A menu item with this name already exists.');
        setAddForm(prev => ({ ...prev, name: '' }));
        setTimeout(() => addNameRef.current?.focus(), 0);
      } else {
        console.error("Error adding item:", error);
        alert('Failed to add item.');
      }
    }
  };

  const closeAddModal = () => {
    setAddModalClass(false);
    setAddingCategory(false)
    setTimeout(() => setShowAddModal(false), 300);
    setTimeout(() => {
      setAddForm({ name: '', description: '', price: '', category: '' });
    }, 300);
  };

  const handleAddCategory = async (e) => {
    e.preventDefault();

    const trimmed = toTitleCase(newCategoryName.trim());
    if (trimmed === "") {
      alert("Please enter a category.");
      return;
    }

    const newCategory = { category: trimmed };

    try {
      await addCategory(newCategory);
      setCategories(prev => [...new Set([...prev, trimmed])]);
      if (showAddModal) {
        setAddForm(prev => ({ ...prev, category: trimmed }));
      } else if (showEditModal) {
        setEditForm(prev => ({ ...prev, category: trimmed }));
      }
      setAddingCategory(false);
      setNewCategoryName('');
    } catch (error) {
      if (error.response?.status === 409) {
        alert("Category already exists. It has been selected.");
        setCategories(prev => [...new Set([...prev, trimmed])]);
        if (showAddModal) {
          setAddForm(prev => ({ ...prev, category: trimmed }));
        } else if (showEditModal) {
          setEditForm(prev => ({ ...prev, category: trimmed }));
        }
        setAddingCategory(false);
        setNewCategoryName('');
      } else {
        console.error("Error adding category:", error);
        alert("Failed to add category.");
      }
    }
  };

  const handleDeleteCategory = async (categoryName) => {
    if (!window.confirm(`Are you sure you want to delete the category "${categoryName}"? All associated menu items will also delete.`)) return;

    try {
      await deleteCategory(categoryName);
      setCategories(prev => prev.filter(cat => cat !== categoryName));
      setMenuItems(prev => prev.filter(item => item.category.name !== categoryName));
      setDeleteCategoryMsg('Category deleted successfully.');
      setTimeout(() => setDeleteCategoryMsg(''), 3000);
    } catch (error) {
      console.error('Error deleting category:', error);
      alert('Failed to delete category.');
    }
  };

  const filteredItems = menuItems.filter(item => {
    const matchesSearch = item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.description?.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = selectedCategory === 'All' || item.category.name === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const groupedItems = filteredItems.reduce((acc, item) => {
    const cat = item.category.name;
    if (!acc[cat]) acc[cat] = [];
    acc[cat].push(item);
    return acc;
  }, {});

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
        <h2 className="menu-title"><i className="bi bi-list-ul"></i> Menu Management</h2>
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
              className="form-control pe-5"
              placeholder="Search by name or description..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            {searchQuery && (
              <button
                className="btn btn-sm btn-close position-absolute top-50 end-0 translate-middle-y me-2"
                onClick={() => setSearchQuery('')}
                style={{ zIndex: 5 }}
              ></button>
            )}
          </div>
        </div>
        <div className="col-md-4">
          <select
            className="form-select"
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
          >
            {categories.map((cat) => (
              <option key={cat} value={cat}>{cat}</option>
            ))}
          </select>
        </div>
      </div>

      {menuItemsError && categoryError && (
        <div className="alert alert-danger text-center">
          {"Unable to load menu items and categories. Please try again later."}
          <button
            className="btn btn-sm btn-light ms-2"
            onClick={() => {
              fetchMenuItems();
              fetchCategories();
            }}>
            Retry
          </button>
        </div>
      )}

      {menuItemsError && !categoryError && (
        <div className="alert alert-danger text-center">
          {menuItemsError} <button className="btn btn-sm btn-light ms-2" onClick={fetchMenuItems}>Retry</button>
        </div>
      )}

      {!menuItemsError && categoryError && (
        <div className="alert alert-danger text-center">
          {categoryError} <button className="btn btn-sm btn-light ms-2" onClick={fetchCategories}>Retry</button>
        </div>
      )}

      {(loadingMenuItems || loadingCategories) && !menuItemsError && !categoryError && (
        <div className="alert text-center">Loading...</div>
      )}

      {!(loadingMenuItems || loadingCategories) && !menuItemsError && !categoryError && (
        filteredItems.length === 0 ? (
          <div className="alert alert-warning text-center">No items found.</div>
        ) : (
          categories
          .filter(cat => cat !== 'All' && groupedItems[cat])
          .map(cat => (
            <div key={cat} className="my-5">
              <div className="d-flex justify-content-between align-items-center">
                <h4 className='category-title'>{cat}</h4>
                <button
                  className="btn btn-sm btn-outline-danger mb-4"
                  onClick={() => handleDeleteCategory(cat)}
                >
                  <i className="bi bi-trash me-1"></i> Delete Category
                </button>
              </div>
              <div className="table-responsive">
                <table className="table table-bordered">
                  <thead className="table-light">
                    <tr>
                      <th style={{ width: '20%' }}>Name</th>
                      <th>Description</th>
                      <th style={{ width: '10%' }}>Price</th>
                      <th style={{ width: '20%' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {groupedItems[cat].map(item => (
                      <tr key={item.id}>
                        <td className="fw-semibold">{item.name}</td>
                        <td className="text-muted">{item.description || '—'}</td>
                        <td className="text-success fw-semibold">₹{parseFloat(item.price).toFixed(2)}</td>
                        <td className="d-flex gap-1 flex-wrap">
                          <button
                            className="btn btn-sm btn-outline-info"
                            onClick={() => {
                              setSelectedItem(item);
                              setShowRecipeModal(true);
                            }}
                          >
                            <i className="bi bi-card-list me-1"></i>Recipe
                          </button>
                          <button className="btn btn-sm btn-outline-primary" onClick={() => handleEditClick(item)}>
                            <i className="bi bi-pencil-square me-1"></i>Edit
                          </button>
                          <button className="btn btn-sm btn-outline-danger" onClick={() => handleDelete(item.id)} disabled={deletingId === item.id}>
                            {deletingId === item.id ? <span className="spinner-border spinner-border-sm"></span> : <i className="bi bi-trash me-1"></i>}
                            Delete
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ))
        )
      )}

      {showEditModal && (
        <div className={`modal fade ${editModalClass ? 'show' : ''}`} tabIndex="-1" style={{ display: 'block', backgroundColor: 'rgba(0,0,0,0.5)' }} role="dialog">
          <div className="modal-dialog modal-lg modal-dialog-centered">
            <div className="modal-content">
              <div className="modal-header">
                <h5>Edit Menu Item</h5>
                <button type="button" className="btn-close" onClick={closeEditModal} aria-label="Close"></button>
              </div>
              <form onSubmit={handleEditSubmit}>
                <div className="modal-body">
                  <div className="mb-3">
                    <label className="form-label">Category</label>
                    <select
                      className="form-select"
                      name="category"
                      value={editForm.category}
                      onChange={(e) => {
                        if (e.target.value === 'Add new category') {
                          setAddingCategory(true);
                          setEditForm(prev => ({ ...prev, category: '' }));
                          setTimeout(() => editCategoryRef.current?.focus(), 0);
                        } else {
                          setEditForm(prev => ({ ...prev, category: e.target.value }));
                          setAddingCategory(false);
                        }
                      }}
                      required
                    >
                      <option value="" disabled>-- Select a category --</option>
                      <option value="Add new category" className='text-primary'>Add new category</option>
                      {categories.filter(cat => cat !== 'All').map(cat => (
                        <option key={cat} value={cat}>{cat}</option>
                      ))}
                    </select>
                    {addingCategory && (
                      <div className="row mt-3 align-items-center">
                        <div className="col-10">
                          <input
                            type="text"
                            className="form-control"
                            placeholder="New category name"
                            value={newCategoryName}
                            onChange={(e) => setNewCategoryName(e.target.value)}
                            required
                            maxLength={100}
                            ref={editCategoryRef}
                          />
                        </div>
                        <div className="col-2">
                          <button
                            className="btn btn-primary w-100"
                            type="button"
                            onClick={handleAddCategory}
                          >
                            Add
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                  <div className="mb-3">
                    <label className="form-label">Name</label>
                    <input type="text" className="form-control" name="name" value={editForm.name} onChange={handleEditChange} maxLength={100} required   ref={editNameRef}/>
                  </div>
                  <div className="mb-3">
                    <label className="form-label">Description</label>
                    <textarea className="form-control" name="description" value={editForm.description} onChange={handleEditChange} required></textarea>
                  </div>
                  <div className="mb-3">
                    <label className="form-label">Price</label>
                    <input type="number" className="form-control" name="price" value={editForm.price} onChange={handleEditChange} min="0" max="99999999" required/>
                  </div>
                </div>
                <div className="modal-footer">
                  <button className="btn btn-secondary" type="button" onClick={closeEditModal}>Cancel</button>
                  <button className="btn btn-primary" type="submit">Save</button>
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
                <h5>Add New Menu Item</h5>
                <button type="button" className="btn-close" onClick={closeAddModal} aria-label="Close"></button>
              </div>
                <form onSubmit={handleAddSubmit}>
                  <div className="modal-body">
                    <div className="mb-3">
                      <label className="form-label">Category</label>
                      <select
                        className="form-select"
                        name="category"
                        value={addForm.category}
                        onChange={(e) => {
                          if (e.target.value === 'Add new category') {
                            setAddingCategory(true);
                            setAddForm(prev => ({ ...prev, category: '' }));
                            setTimeout(() => addCategoryRef.current?.focus(), 0);
                          } else {
                            setAddForm(prev => ({ ...prev, category: e.target.value }));
                            setAddingCategory(false);
                          }
                        }}
                        required
                      >
                        <option value="" disabled>-- Select a category --</option>
                        <option value="Add new category" className='text-primary'>Add new category</option>
                        {categories.filter(cat => cat !== 'All').map(cat => (
                          <option key={cat} value={cat}>{cat}</option>
                        ))}
                      </select>
                      {addingCategory && (
                        <div className="row mt-3 align-items-center">
                          <div className="col-10">
                            <input
                              type="text"
                              className="form-control"
                              placeholder="New category name"
                              value={newCategoryName}
                              onChange={(e) => setNewCategoryName(e.target.value)}
                              maxLength={100}
                              required
                              ref={addCategoryRef}
                            />
                          </div>
                          <div className="col-2">
                            <button
                              className="btn btn-primary w-100"
                              type="button"
                              onClick={handleAddCategory}
                            >
                              Add
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                    <div className="mb-3">
                      <label className="form-label">Name</label>
                      <input type="text" className="form-control" name="name" value={addForm.name} onChange={handleAddChange} maxLength={100} required   ref={addNameRef}/>
                    </div>
                    <div className="mb-3">
                      <label className="form-label">Description</label>
                      <textarea className="form-control" name="description" value={addForm.description} onChange={handleAddChange} required></textarea>
                    </div>
                    <div className="mb-3">
                      <label className="form-label">Price</label>
                      <input type="number" className="form-control" name="price" value={addForm.price} onChange={handleAddChange} min="0" max="99999999" required/>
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

      {showRecipeModal && selectedItem && (
        <IngredientQuantity
          menuItemId={selectedItem.id}
          menuItemName={selectedItem.name}
          onClose={() => {
            setShowRecipeModal(false);
            setSelectedItem(null);
          }}
        />
      )}

      {deleteSuccessMsg && <div className="toast-message alert alert-success">{deleteSuccessMsg}</div>}

      {editSuccessMsg && <div className="toast-message alert alert-success">{editSuccessMsg}</div>}

      {noChangesMsg && <div className="toast-message alert alert-success">{noChangesMsg}</div>}

      {addSuccessMsg && <div className="toast-message alert alert-success">{addSuccessMsg}</div>}

      {deleteCategoryMsg && <div className="toast-message alert alert-success">{deleteCategoryMsg}</div>}
    </div>
  );
};

export default Menu;
