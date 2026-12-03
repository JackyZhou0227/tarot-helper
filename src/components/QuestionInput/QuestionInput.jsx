import React, { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { ArrowUp } from 'lucide-react';
import './QuestionInput.css';

const QuestionInput = ({ question, setQuestion, onDrawCards, isLoading }) => {
  const placeholderQuestions = [
    '我在感情方面的发展如何？',
    '我的事业前景怎样？',
    '我今天的运势怎么样？',
  ];

  const [currentPlaceholderIndex, setCurrentPlaceholderIndex] = useState(0);
  const [displayedText, setDisplayedText] = useState('');
  const [isTyping, setIsTyping] = useState(true);
  const fieldRef = useRef(null);

  useEffect(() => {
    const currentQuestion = placeholderQuestions[currentPlaceholderIndex];
    let charIndex = 0;
    setDisplayedText('');
    setIsTyping(true);

    const typeInterval = setInterval(() => {
      if (charIndex < currentQuestion.length) {
        setDisplayedText(currentQuestion.slice(0, charIndex + 1));
        charIndex++;
      } else {
        clearInterval(typeInterval);
        setIsTyping(false);

        setTimeout(() => {
          setCurrentPlaceholderIndex((prevIndex) =>
            (prevIndex + 1) % placeholderQuestions.length
          );
        }, 3500);
      }
    }, 80);

    return () => clearInterval(typeInterval);
  }, [currentPlaceholderIndex]);

  useEffect(() => {
    const field = fieldRef.current;
    if (!field) {
      return;
    }
    field.style.height = 'auto';
    const next = Math.min(Math.max(field.scrollHeight, 148), 232);
    field.style.height = `${next}px`;
  }, [question]);

  const canSend = question.trim().length > 0 && !isLoading;

  const submit = () => {
    if (canSend) {
      onDrawCards();
    }
  };

  return (
    <motion.form
      className="composer"
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
      initial={{ opacity: 0, y: 28 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6 }}
    >
      <textarea
        ref={fieldRef}
        className="composer-input"
        rows={2}
        value={question}
        aria-label="占卜问题"
        onChange={(event) => setQuestion(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Enter' && !event.shiftKey) {
            event.preventDefault();
            submit();
          }
        }}
      />
      {!question && (
        <div className="typing-placeholder" aria-hidden="true">
          {displayedText}
          {isTyping && <span className="typing-cursor">|</span>}
        </div>
      )}
      <button
        type="submit"
        className="composer-send"
        disabled={!canSend}
        aria-label="发送"
      >
        <ArrowUp size={18} strokeWidth={2.5} />
      </button>
    </motion.form>
  );
};

export default QuestionInput;
