import { useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Moon, Star } from 'lucide-react';
import './App.css';

import StarField from './components/StarField/StarField';
import QuestionInput from './components/QuestionInput/QuestionInput';
import MobileAsk from './components/MobileAsk/MobileAsk';
import CardDisplay from './components/CardDisplay/CardDisplay';
import DivinationResult from './components/DivinationResult/DivinationResult';
import MobileReading from './components/MobileReading/MobileReading';
import { useMediaQuery } from './hooks/useMediaQuery';

import { drawCards } from './lib/draw';
import { streamDivination } from './lib/divine';
import { delay, validateQuestion } from './utils/cardUtils';

function App() {
  const [question, setQuestion] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState('');
  const [showCards, setShowCards] = useState(false);
  const [revealedCards, setRevealedCards] = useState([]);
  const [isStreaming, setIsStreaming] = useState(false);
  const [streamingResult, setStreamingResult] = useState('');
  const [drawnCards, setDrawnCards] = useState([]);
  const [error, setError] = useState('');
  const isMobile = useMediaQuery('(max-width: 768px)');

  const sessionRef = useRef(0);
  const abortRef = useRef(null);
  const latestRef = useRef('');

  const resetDivination = () => {
    sessionRef.current += 1;
    abortRef.current?.abort();
    abortRef.current = null;
    setQuestion('');
    setDrawnCards([]);
    setResult('');
    setShowCards(false);
    setRevealedCards([]);
    setIsLoading(false);
    setIsStreaming(false);
    setStreamingResult('');
    latestRef.current = '';
    setError('');
  };

  const beginReading = async () => {
    const validation = validateQuestion(question);
    if (!validation.isValid) {
      setError(validation.message);
      return;
    }

    setError('');
    const session = sessionRef.current + 1;
    sessionRef.current = session;
    abortRef.current?.abort();

    const cards = drawCards(3);
    setDrawnCards(cards);
    setShowCards(true);
    setRevealedCards([]);
    setResult('');
    setStreamingResult('');
    latestRef.current = '';
    setError('');
    setIsStreaming(false);
    setIsLoading(true);

    for (let index = 0; index < cards.length; index += 1) {
      await delay(index === 0 ? 900 : 800);
      if (sessionRef.current !== session) {
        return;
      }
      setRevealedCards((current) => [...current, index]);
    }

    await delay(500);
    if (sessionRef.current !== session) {
      return;
    }

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const text = await streamDivination({
        question: question.trim(),
        cards,
        signal: controller.signal,
        onDelta: (full) => {
          if (sessionRef.current !== session) {
            return;
          }
          latestRef.current = full;
          setIsStreaming(true);
          setIsLoading(false);
          setStreamingResult(full);
        },
      });

      if (sessionRef.current !== session) {
        return;
      }

      setResult(text.trim() || '模型没有返回内容。');
      setIsStreaming(false);
      setIsLoading(false);
    } catch (caught) {
      if (sessionRef.current !== session || caught.name === 'AbortError') {
        return;
      }
      if (latestRef.current) {
        setResult(latestRef.current);
      }
      const raw = caught.message || '';
      const message = raw === 'Failed to fetch'
        ? '无法连接占卜服务，请稍后再试。'
        : (raw || '占卜过程中出现了问题，请稍后再试。');
      setError(message);
      setIsStreaming(false);
      setIsLoading(false);
    }
  };

  const readingFinished = Boolean(result) && !isLoading && !isStreaming;

  return (
    <div className={`App${showCards ? ' is-reading' : ''}${!showCards && isMobile ? ' is-home' : ''}`}>
      <StarField />

      {isMobile && !showCards && (
        <MobileAsk
          question={question}
          setQuestion={setQuestion}
          onDrawCards={beginReading}
          isLoading={isLoading}
          error={error}
        />
      )}

      {!(isMobile && !showCards) && (
      <motion.div
        className="title-wrap"
        initial={{ opacity: 0, y: -24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
      >
        <h1 className={`mystical-title${isMobile && showCards ? ' is-compact' : ''}`}>
          <Moon aria-hidden="true" />
          <span>AI塔罗占卜</span>
          <Star aria-hidden="true" />
        </h1>
      </motion.div>
      )}

      {!(isMobile && !showCards) && (
      <motion.div
        className="container mx-auto px-4 max-w-4xl"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 1, delay: 0.5 }}
      >
        {!showCards ? (
          <>
            <QuestionInput
              question={question}
              setQuestion={setQuestion}
              onDrawCards={beginReading}
              isLoading={isLoading}
            />
            {error && <p className="ritual-error">{error}</p>}
          </>
        ) : isMobile ? (
          <MobileReading
            cards={drawnCards}
            revealedCards={revealedCards}
            question={question}
            isLoading={isLoading}
            isStreaming={isStreaming}
            result={result}
            streamingResult={streamingResult}
            error={error}
            canReset={readingFinished || Boolean(error)}
            onReset={resetDivination}
          />
        ) : (
          <div>
            <CardDisplay
              drawnCards={drawnCards}
              revealedCards={revealedCards}
              question={question}
            />

            <DivinationResult
              isLoading={isLoading}
              isStreaming={isStreaming}
              result={result}
              streamingResult={streamingResult}
            />

            {error && <p className="ritual-error">{error}</p>}

            {(readingFinished || error) && (
              <motion.div
                className="reset-container"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5 }}
              >
                <motion.button
                  className="reset-button"
                  onClick={resetDivination}
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                >
                  重新开始
                </motion.button>
              </motion.div>
            )}
          </div>
        )}
      </motion.div>
      )}
    </div>
  );
}

export default App;
