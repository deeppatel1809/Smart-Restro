import React, { useEffect, useState } from 'react';
import { getCategories, getPlot } from '../api/data.js';
import '../css/plot.css';

const plotOptions = [
  { key: 'total_amount_by_category', label: 'Revenue by Menu Item', requiresCategory: true, requiresDate: true },
  { key: 'total_quantity_by_category', label: 'Quantities sold by Menu Item', requiresCategory: true, requiresDate: true },
  { key: 'total_amount_category', label: 'Total Revenue by Category', requiresCategory: false, requiresDate: true },
  { key: 'total_quantity_category', label: 'Quantities sold by Category', requiresCategory: false, requiresDate: true },
  { key: 'plot_ingredient_usage', label: 'Ingredient Usage', requiresCategory: false, requiresDate: false },
  { key: 'total_amount_month', label: 'Revenue by Month', requiresCategory: false, requiresDate: false },
  { key: 'total_amount_year', label: 'Revenue by Year', requiresCategory: false, requiresDate: false },
  { key: 'cumulative_revenue', label: 'Cumulative Revenue', requiresCategory: false, requiresDate: false },
];

const timeFilters = ['allTime', 'today', 'lastWeek', 'lastMonth', 'lastYear'];

const Plot = () => {
  const [index, setIndex] = useState(0);
  const [image, setImage] = useState('');
  const [loading, setLoading] = useState(false);
  const [imageError, setImageError] = useState(null);
  const [imageLoaded, setImageLoaded] = useState(false);

  const [filter, setFilter] = useState('allTime');
  const [category, setCategory] = useState('');
  const [categories, setCategories] = useState([]);
  const [categoryError, setCategoryError] = useState(null);

  const fetchCategories = async () => {
    try {
      const response = await getCategories();
      const fetched = response.data.map(cat => cat.name).filter(Boolean);
      const unique = [...new Set(fetched)];
      setCategories(unique);
      if (plotOptions[index].requiresCategory && unique.length > 0 && !category) {
        setCategory(unique[0]);
      }
      if (unique.length === 0) {
        setImage('No data available.');
      }
      setCategoryError(null);
    } catch (error) {
      console.error("Error fetching categories:", error);
      setCategoryError("Unable to load categories. Please try again later.");
      setCategories([]);
      setCategory('');
    } finally {
      setLoading(false);
    }
  };

  const fetchImage = async () => {
    const currentPlot = plotOptions[index];
    if (currentPlot.requiresCategory && !category) return;

    setLoading(true);
    setImageError(null);
    try {
      const plot = currentPlot.key;
      const response = await getPlot(plot, filter, category);
      if (response.data.image === 'No data available.') {
        setImage('No data available.');
      } else {
        setImage(response.data.image);
      }
    } catch (error) {
      console.error("Error fetching image:", error);
      setImage('');
      setImageError('Failed to load plot. Please try again later.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCategories();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index]);

  useEffect(() => {
    setImage('');
    setImageLoaded(false);
    const currentPlot = plotOptions[index];
    if (!currentPlot.requiresCategory || (currentPlot.requiresCategory && category)) {
      fetchImage();
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index, filter, category]);

  useEffect(() => {
    const currentPlot = plotOptions[index];
    if (!currentPlot.requiresCategory) {
      setCategory('');
    } else if (categories.length > 0) {
      setCategory(categories[0]);
    }
  }, [index, categories]);

  const prev = () => setIndex((index - 1 + plotOptions.length) % plotOptions.length);
  const next = () => setIndex((index + 1) % plotOptions.length);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'ArrowRight') {
        next();
      } else if (e.key === 'ArrowLeft') {
        prev();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index]);

  const downloadPlotImage = (base64Image, fileName) => {
    const link = document.createElement('a');
    link.href = `data:image/png;base64,${base64Image}`;
    link.download = `${fileName.replace(/\s+/g, '_')}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="container-fluid py-4 px-3">
      <div className="row g-0 shadow-lg rounded-start overflow-hidden" style={{ height: '85vh' }}>
        <div className="col-md-4 d-flex flex-column justify-content-between p-4 bg-light">
          <div>
            <h2 className="fw-bold text-dark"><i className="bi bi-bar-chart text-success"></i> SmartRestro Analytics</h2>
            <p className="lead mb-4">{plotOptions[index].label}</p>

            {plotOptions[index].requiresDate && (
              <div className="mb-3">
                <label className="form-label fw-semibold"><i className="bi bi-calendar3 text-success"></i> Time Filter</label>
                <select className="form-select" value={filter} onChange={e => setFilter(e.target.value)}>
                  <option disabled>-- Select a Time Filter --</option>
                  {timeFilters.map(f => (
                    <option key={f} value={f}>
                      {f.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase())}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {plotOptions[index].requiresCategory && (
              <div className="mb-3">
                <label className="form-label fw-semibold"><i className="bi bi-card-list text-success"></i> Category</label>
                <select className="form-select" value={category} onChange={e => setCategory(e.target.value)}>
                  <option disabled>-- Select a Category --</option>
                  {categories.map(cat => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </select>
                {categoryError && <div className="text-danger mt-2 small">{categoryError}</div>}
              </div>
            )}
          </div>
          <div className="d-flex flex-column gap-3">
            <button className="btn-stylish d-flex align-items-center justify-content-center gap-2" onClick={prev}>
              <i className="bi bi-arrow-left-circle-fill"></i> Previous
            </button>
            <button className="btn-stylish d-flex align-items-center justify-content-center gap-2" onClick={next}>
              Next <i className="bi bi-arrow-right-circle-fill"></i>
            </button>
          </div>
        </div>
        <div className="col-md-8 bg-white d-flex justify-content-center align-items-center p-4">
          <div className="position-relative w-100 h-100 d-flex justify-content-center align-items-center">
            {loading ? (
              <div className="spinner-border text-primary" role="status" />
            ) : ((plotOptions[index].requiresCategory && categoryError) ? (
              <p className="text-muted">{categoryError}
                <button
                  className="btn btn-outline-secondary ms-3"
                  onClick={() => {
                    setLoading(true);
                    fetchCategories();
                  }}
                >
                  Retry
                </button>
              </p>
            ) : (imageError ? (
              <div className="alert text-dark text-center">{imageError}
                <button
                  className="btn btn-outline-secondary ms-3"
                  onClick={() => {
                    setLoading(true);
                    fetchImage();
                  }}
                >
                  Retry
                </button>
              </div>
            ) : (image === 'No data available for the selected time period.' ? (
              <p className="text-muted">No data available for selected parameters.</p>
            ) :(image === 'No data available.' ? (
              <p className="text-muted">No data available.</p>
            ) : (
              <>
                <img
                  src={`data:image/png;base64,${image}`}
                  alt={`Plot: ${plotOptions[index].label}`}
                  onLoad={() => setImageLoaded(true)}
                  className={`img-fluid rounded shadow ${imageLoaded ? 'fade-in' : ''}`}
                  style={{ maxHeight: '75vh', width: '80%', objectFit: 'contain', transition: 'opacity 0.6s ease-in-out', opacity: imageLoaded ? 1 : 0 }}
                />
                <button
                  className="btn btn-outline-success position-absolute top-0 end-0 m-3"
                  title="Download plot"
                  onClick={() => downloadPlotImage(image, plotOptions[index].label)}
                >
                  <i className="bi bi-download"></i>
                </button>
              </>
            )))))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Plot;
