import { tarotNameMap } from '../../constants/tarotCards';
import { getCardImagePath, DEFAULT_SKIN } from '../../constants/tarotSkins';
import DivinationResult from '../DivinationResult/DivinationResult';
import './MobileReading.css';

function MobileCard({ card, revealed, index }) {
  const name = tarotNameMap[card.tarot] || card.name || card.tarot;

  return (
    <article className="mobile-card" style={{ animationDelay: `${index * 0.12}s` }}>
      <div className={`mobile-card-flip${revealed ? ' is-revealed' : ''}`}>
        <div className="mobile-card-face mobile-card-back" aria-hidden="true">
          <span>✦</span>
        </div>
        <div className="mobile-card-face mobile-card-front">
          <img
            src={getCardImagePath(card.tarot, DEFAULT_SKIN)}
            alt={revealed ? name : '未翻开的牌'}
            className={card.upright ? '' : 'is-reversed'}
          />
        </div>
      </div>
      <p className="mobile-card-name">{revealed ? name : '—'}</p>
      <p className="mobile-card-orient">{revealed ? (card.upright ? '正位' : '逆位') : ''}</p>
    </article>
  );
}

export default function MobileReading({
  cards,
  revealedCards,
  question,
  isLoading,
  isStreaming,
  result,
  streamingResult,
  error,
  canReset,
  onReset,
}) {
  return (
    <section className="mobile-reading" aria-label="占卜">
      <div className="mobile-card-row">
        {cards.map((card, index) => (
          <MobileCard
            key={`${card.tarot}-${index}`}
            card={card}
            revealed={revealedCards.includes(index)}
            index={index}
          />
        ))}
      </div>

      <p className="mobile-question">{question}</p>

      <DivinationResult
        isLoading={isLoading}
        isStreaming={isStreaming}
        result={result}
        streamingResult={streamingResult}
      />

      {error && <p className="ritual-error mobile-reading-error">{error}</p>}

      {canReset && (
        <button type="button" className="mobile-reset" onClick={onReset}>
          重新开始
        </button>
      )}
    </section>
  );
}
