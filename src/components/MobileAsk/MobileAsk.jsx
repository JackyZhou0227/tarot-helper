import { useEffect, useState } from 'react';
import { CornerDownLeft, Moon, Star } from 'lucide-react';
import './MobileAsk.css';

const PLACEHOLDERS = [
  '我在感情方面的发展如何？',
  '我的事业前景怎样？',
  '我今天的运势怎么样？',
];

function useKeyboardInset() {
  const [inset, setInset] = useState({ offsetTop: 0, height: 0, keyboard: 0 });

  useEffect(() => {
    const viewport = window.visualViewport;
    if (!viewport) {
      return undefined;
    }

    const update = () => {
      const keyboard = Math.max(0, window.innerHeight - viewport.height - viewport.offsetTop);
      setInset({
        offsetTop: viewport.offsetTop,
        height: viewport.height,
        keyboard,
      });
    };

    update();
    viewport.addEventListener('resize', update);
    viewport.addEventListener('scroll', update);
    window.addEventListener('orientationchange', update);
    return () => {
      viewport.removeEventListener('resize', update);
      viewport.removeEventListener('scroll', update);
      window.removeEventListener('orientationchange', update);
    };
  }, []);

  return inset;
}

export default function MobileAsk({ question, setQuestion, onDrawCards, isLoading, error }) {
  const [placeholder, setPlaceholder] = useState('');
  const inset = useKeyboardInset();
  const canSend = question.trim().length > 0 && !isLoading;

  useEffect(() => {
    let promptIndex = 0;
    let charIndex = 0;
    let timer = 0;

    const typeNext = () => {
      const prompt = PLACEHOLDERS[promptIndex];
      if (charIndex <= prompt.length) {
        setPlaceholder(prompt.slice(0, charIndex));
        charIndex += 1;
        timer = window.setTimeout(typeNext, 80);
        return;
      }
      timer = window.setTimeout(() => {
        promptIndex = (promptIndex + 1) % PLACEHOLDERS.length;
        charIndex = 0;
        setPlaceholder('');
        timer = window.setTimeout(typeNext, 280);
      }, 2200);
    };

    typeNext();
    return () => window.clearTimeout(timer);
  }, []);

  const submit = (event) => {
    event.preventDefault();
    if (canSend) {
      onDrawCards();
    }
  };

  return (
    <div className="mobile-ask">
      <div
        className="mobile-ask-stage"
        style={{
          top: inset.offsetTop,
          height: inset.height || '100dvh',
        }}
      >
        <h1 className="mobile-ask-title">
          <i className="title-glyph" aria-hidden="true"><Moon /></i>
          <span>AI塔罗占卜</span>
          <i className="title-glyph" aria-hidden="true"><Star /></i>
        </h1>
      </div>

      <form
        className={`mobile-composer${inset.keyboard > 0 ? ' is-keyboard' : ''}`}
        style={{ bottom: inset.keyboard }}
        onSubmit={submit}
      >
        {error && <p className="mobile-composer-error">{error}</p>}
        <div className="mobile-composer-bar">
          <textarea
            rows={1}
            value={question}
            placeholder={placeholder || '想问的问题'}
            enterKeyHint="send"
            onChange={(event) => {
              const field = event.target;
              setQuestion(field.value);
              field.style.height = 'auto';
              field.style.height = `${Math.min(Math.max(field.scrollHeight, 74), 140)}px`;
            }}
            onKeyDown={(event) => {
              if (event.key === 'Enter' && !event.shiftKey) {
                event.preventDefault();
                if (canSend) {
                  onDrawCards();
                }
              }
            }}
          />
          <button type="submit" className="mobile-send" disabled={!canSend} aria-label="开始占卜">
            <CornerDownLeft size={18} />
          </button>
        </div>
      </form>
    </div>
  );
}
