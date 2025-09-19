import React, { useState, useEffect } from 'react';
import { getInsights } from '../api/data.js';
import '../css/insights.css';

const monthMap = {
  1: "January",
  2: "February",
  3: "March",
  4: "April",
  5: "May",
  6: "June",
  7: "July",
  8: "August",
  9: "September",
  10: "October",
  11: "November",
  12: "December",
};

const Insights = () => {
  const [insights, setInsights] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const response = await getInsights();
        const rawInsights = response.data.insight || [];

        // transform numeric months -> real names
        const transformed = rawInsights.map(item => {
          let newItem = item;

          newItem = newItem.replace(/Month:\s*(\d+)/g, (_, m) => `Month: ${monthMap[m]}`);
          newItem = newItem.replace(/Months:\s*([\d,\s]+)/g, (_, nums) => {
            const names = nums
              .split(",")
              .map(n => monthMap[n.trim()])
              .filter(Boolean)
              .join(", ");
            return `Months: ${names}`;
          });

          return newItem;
        });

        setInsights(transformed);
      } catch (err) {
        console.error('Error fetching insights:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  if (loading) return <div className="text-center py-5 text-muted">Loading insights...</div>;
  if (!insights.length) return <div className="text-center py-5 text-muted">No insights available.</div>;

  const getFirstByPrefix = (prefix) =>
    insights.find(i => i.startsWith(prefix))?.replace(`${prefix}:`, '').trim();

  const filterByPrefix = (prefix) =>
    insights.filter(i => i.startsWith(prefix)).map(i => i.replace(`${prefix}:`, '').trim());

  const suggestions = insights.filter(i => i.startsWith("Consider promoting"));

  return (
    <div className="container py-5">
      <h2 className="mb-4">
        <i className="bi bi-graph-up-arrow"></i> SmartRestro Insights
      </h2>
      <div className="row">
        <div className="col-md-7">
          <div className="insight-grid">
            <div className='insight-card'>
              <i className="bi bi-fire text-danger"></i>
              <h6>Top Selling</h6>
              <p>{getFirstByPrefix("Top Selling Items")}</p>
            </div>

            <div className='insight-card'>
              <i className="bi bi-lightbulb"></i>
              <h6>Underperforming</h6>
              <p>{getFirstByPrefix("Underperforming Items")}</p>
            </div>

            <div className='insight-card'>
              <i className="bi bi-arrow-up-right text-success"></i>
              <h6>Best Revenue Category</h6>
              <p>{getFirstByPrefix("Best Performing Category")}</p>
            </div>

            <div className='insight-card'>
              <i className="bi bi-arrow-down-right text-danger"></i>
              <h6>Low Revenue Category</h6>
              <p>{getFirstByPrefix("Lowest Performing Category")}</p>
            </div>

            <div className="insight-card bg-light">
              <i className="bi bi-graph-up text-success"></i>
              <h6>Peak Month</h6>
              <p>{getFirstByPrefix("Peak Revenue Month")}</p>
            </div>

            <div className="insight-card bg-light">
              <i className="bi bi-graph-down text-danger"></i>
              <h6>Slow Month</h6>
              <p>{getFirstByPrefix("Slow Revenue Month")}</p>
            </div>
          </div>
        </div>

        <div className="col-md-5">
          <div className="insight-card bg-light mb-3">
            <i className="bi bi-lightbulb-fill text-primary"></i>
            <h6>Suggestions</h6>
            {suggestions.map((s, idx) => (
              <p key={idx}>{s.replace("Consider promoting:", "").trim()}</p>
            ))}
          </div>

          <div className='insight-card bg-light mb-3'>
            <i className="bi bi-box-seam"></i>
            <h6>Combo Offers</h6>
            {filterByPrefix("Suggest combo offers").map((i, idx) => (
              <p key={idx}>{i}</p>
            ))}
          </div>

          <div className='insight-card bg-light mb-3'>
            <i className="bi bi-stars text-warning"></i>
            <h6>High Season</h6>
            <p>{getFirstByPrefix("High Season Months")}</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Insights;
