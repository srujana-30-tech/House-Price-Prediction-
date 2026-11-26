import { useState, useCallback } from 'react'

/**
 * In-memory session prediction history (no localStorage).
 * Stores up to 10 predictions for the Compare Mode feature.
 */
export function usePredictionHistory() {
  const [history, setHistory] = useState([])

  const addPrediction = useCallback((entry) => {
    setHistory(prev => [
      { ...entry, id: Date.now(), timestamp: new Date().toLocaleString() },
      ...prev,
    ].slice(0, 10))
  }, [])

  const clearHistory = useCallback(() => setHistory([]), [])

  return { history, addPrediction, clearHistory }
}
