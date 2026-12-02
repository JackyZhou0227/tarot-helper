import React, { useState } from 'react';
import { motion } from 'framer-motion';
import TarotCard from '../TarotCard/TarotCard';
import { tarotNameMap } from '../../constants/tarotCards';
import './SpreadTable.css';

/**
 * 桌布组件 - 在神秘风格的桌布上按坐标渲染牌阵
 * 根据 spreadTemplate.layout 配置动态调整桌布比例、卡牌尺寸等
 */
const SpreadTable = ({
  spreadTemplate,
  cards,
  revealedCards = [],
  onCardClick
}) => {
  const [hoveredCard, setHoveredCard] = useState(null);

  if (!spreadTemplate) {
    return null;
  }

  const layout = spreadTemplate.layout || {};

  // 构建CSS变量，由layout配置驱动
  const tableStyle = {
    '--table-aspect-ratio': layout.aspectRatio || 1.78,
    '--table-max-width': layout.maxWidth ? `${layout.maxWidth}px` : '1000px',
    '--card-w': `${layout.cardWidth || 72}px`,
    '--card-h': `${layout.cardHeight || 108}px`,
    '--slot-w': `${layout.slotWidth || 60}px`,
    '--slot-h': `${layout.slotHeight || 90}px`,
    '--label-size': `${layout.labelFontSize || 10}px`,
  };

  return (
    <div className="spread-table" style={tableStyle}>
      <div className="table-cloth">
        {/* 神秘装饰元素 */}
        <div className="mystical-corner top-left">✧</div>
        <div className="mystical-corner top-right">✧</div>
        <div className="mystical-corner bottom-left">✧</div>
        <div className="mystical-corner bottom-right">✧</div>

        {/* 位置槽指示器 - 只在没有卡牌时显示 */}
        {layout.showLabels !== false && spreadTemplate.positions.map((pos) => {
          const hasCard = cards?.some(c => c.position === pos.position);
          if (hasCard) return null;

          return (
            <div
              key={`slot-${pos.position}`}
              className="position-slot"
              style={{
                left: `${pos.x}%`,
                top: `${pos.y}%`,
                transform: `translate(-50%, -50%) rotate(${pos.rotation || 0}deg)`,
                zIndex: pos.zIndex || 1
              }}
            >
              <span className="position-label">{pos.name}</span>
            </div>
          );
        })}

        {/* 实际卡牌 */}
        {cards?.map((cardInSpread) => {
          const isRevealed = revealedCards.includes(cardInSpread.position);
          const isHovered = hoveredCard === cardInSpread.position;
          const cardName = tarotNameMap[cardInSpread.card?.tarot] || cardInSpread.card?.tarot;
          const orientation = cardInSpread.card?.upright ? '正位' : '逆位';

          return (
            <motion.div
              key={`card-${cardInSpread.position}`}
              className="tarot-card-wrapper"
              initial={{ opacity: 0, scale: 0.6 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.5, delay: cardInSpread.position * 0.15 }}
              style={{
                left: `${cardInSpread.x}%`,
                top: `${cardInSpread.y}%`,
                transform: `translate(-50%, -50%) rotate(${cardInSpread.rotation || 0}deg)`,
                zIndex: isHovered ? 100 : (cardInSpread.zIndex || cardInSpread.position)
              }}
              onClick={() => onCardClick?.(cardInSpread.position)}
              onMouseEnter={() => setHoveredCard(cardInSpread.position)}
              onMouseLeave={() => setHoveredCard(null)}
            >
              <TarotCard
                card={cardInSpread.card}
                isRevealed={isRevealed}
                position={cardInSpread.position}
              />

              {/* 位置标签 - 卡牌下方小标签 */}
              {isRevealed && (
                <motion.div
                  className="card-position-label"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.3 }}
                >
                  {cardInSpread.name}
                </motion.div>
              )}

              {/* 悬停tooltip - 显示卡牌详情 */}
              {isHovered && isRevealed && (
                <div className="spread-card-tooltip">
                  <div className="tooltip-name">{cardName}</div>
                  <div className="tooltip-position">{cardInSpread.name} · {cardInSpread.description}</div>
                  <div className="tooltip-orientation">{orientation}</div>
                </div>
              )}
            </motion.div>
          );
        })}
      </div>
    </div>
  );
};

export default SpreadTable;
