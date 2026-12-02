import React from 'react';
import { motion } from 'framer-motion';
import './SpreadSelector.css';

const SpreadSelector = ({ spreads, selectedSpread, onSelect }) => {
  if (!spreads || spreads.length === 0) {
    return null;
  }

  return (
    <div className="spread-selector-container">
      <h3 className="spread-selector-title">选择牌阵</h3>
      <div className="spread-options">
        {spreads.map((spread) => (
          <motion.div
            key={spread.id}
            className={`spread-option ${selectedSpread?.id === spread.id ? 'selected' : ''}`}
            onClick={() => onSelect(spread)}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
          >
            <div className="spread-option-header">
              <span className="spread-name">{spread.name}</span>
              <span className="spread-card-count">{spread.cardCount}张牌</span>
            </div>
            <p className="spread-description">{spread.description}</p>
            {selectedSpread?.id === spread.id && (
              <motion.div
                className="spread-selected-indicator"
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ type: "spring", stiffness: 500, damping: 30 }}
              >
                ✧
              </motion.div>
            )}
          </motion.div>
        ))}
      </div>
    </div>
  );
};

export default SpreadSelector;
