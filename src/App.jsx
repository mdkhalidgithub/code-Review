import { useState, useEffect, useRef } from 'react'
import "prismjs/themes/prism-tomorrow.css"
import Editor from "react-simple-code-editor"
import prism from "prismjs"
import Markdown from "react-markdown"
import rehypeHighlight from "rehype-highlight";
import "highlight.js/styles/github-dark.css";
import axios from 'axios'
import './App.css'

function App() {
  const [code, setCode] = useState(`function sum() {
  return 1 + 1;
}`);

  const [review, setReview] = useState("");
  const [activeModel, setActiveModel] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [cooldown, setCooldown] = useState(0);

  const cooldownTimerRef = useRef(null);
  const debounceTimeoutRef = useRef(null);

  useEffect(() => {
    prism.highlightAll();
    return () => {
      if (cooldownTimerRef.current) clearInterval(cooldownTimerRef.current);
      if (debounceTimeoutRef.current) clearTimeout(debounceTimeoutRef.current);
    };
  }, []);

  // Cooldown timer handler
  const startCooldown = (seconds) => {
    setCooldown(seconds);
    if (cooldownTimerRef.current) {
      clearInterval(cooldownTimerRef.current);
    }
    cooldownTimerRef.current = setInterval(() => {
      setCooldown((prev) => {
        if (prev <= 1) {
          clearInterval(cooldownTimerRef.current);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  };

  async function reviewCode() {
    setLoading(true);
    setReview("");
    setActiveModel("");
    setError(null);
    startCooldown(5); // 5 seconds cooldown to prevent spamming

    try {
      const response = await axios.post('http://localhost:3000/ai/get-review', { code });
      
      if (response.data) {
        setReview(response.data.review || "");
        setActiveModel(response.data.model || "");
      }
    } catch (err) {
      console.error('Review request failed:', err);
      const responseData = err.response?.data;
      const status = err.response?.status;
      
      let errorMsg = "An unexpected error occurred.";
      let errorDetails = err.message;

      if (responseData) {
        if (typeof responseData === 'object') {
          errorMsg = responseData.error || errorMsg;
          errorDetails = responseData.details || errorDetails;
        } else if (typeof responseData === 'string') {
          errorMsg = responseData;
        }
      }
      
      setError({
        status: status || 500,
        message: errorMsg,
        details: errorDetails
      });
    } finally {
      setLoading(false);
    }
  }

  const handleReviewClick = () => {
    if (loading || cooldown > 0) return;

    // Debounce the review request button
    if (debounceTimeoutRef.current) {
      clearTimeout(debounceTimeoutRef.current);
    }

    debounceTimeoutRef.current = setTimeout(() => {
      reviewCode();
    }, 300);
  };

  return (
    <>
      <div className="header-row">
        <div className="header-left">
          <span>✨ AI Code Reviewer</span>
        </div>
        {activeModel && (
          <div className="model-badge">
            Reviewed by: <code>{activeModel}</code>
          </div>
        )}
      </div>
      <main>
        <div className="left">
          <div className="code">
            <Editor
              value={code}
              onValueChange={code => setCode(code)}
              highlight={code => prism.highlight(code, prism.languages.javascript, "javascript")}
              padding={10}
              style={{
                fontFamily: '"Fira code", "Fira Mono", monospace',
                fontSize: 16,
                border: "1px solid #333",
                borderRadius: "5px",
                height: "100%",
                width: "100%"
              }}
            />
          </div>
          <button
            onClick={handleReviewClick}
            disabled={loading || cooldown > 0}
            className={`review ${loading || cooldown > 0 ? 'disabled' : ''}`}
          >
            {loading ? (
              <span>Reviewing...</span>
            ) : cooldown > 0 ? (
              <span>Wait {cooldown}s</span>
            ) : (
              <span>Review Code</span>
            )}
          </button>
        </div>
        <div className="right">
          {loading ? (
            <div className="loading-container">
              <div className="spinner"></div>
              <div className="loading-text">Analyzing code & finding optimizations...</div>
              <div className="loading-subtext">Automatically attempting fallback models if rate limits are hit.</div>
            </div>
          ) : error ? (
            <div className="error-card">
              <div className="error-header">
                <span className="error-icon">⚠️</span>
                <span className="error-title">{error.message}</span>
              </div>
              <div className="error-body">
                <p className="error-details"><strong>Technical details:</strong> {error.details}</p>
                <div className="error-suggestions">
                  <strong>Suggested Actions:</strong>
                  <ul>
                    <li>Wait a minute or two for the API rate limit/quota to reset.</li>
                    <li>Ensure you have configured either <code>GOOGLE_GEMINI_KEY</code> or <code>OPENROUTER_API_KEY</code> in your backend <code>.env</code> file.</li>
                    <li>If using a free-tier key, you might need to wait or get a new API key from Google AI Studio or OpenRouter.</li>
                  </ul>
                </div>
              </div>
            </div>
          ) : review ? (
            <Markdown rehypePlugins={[ rehypeHighlight ]}>{review}</Markdown>
          ) : (
            <div className="placeholder-text">
              🚀 Click "Review Code" to analyze your code block and get detailed optimization suggestions.
            </div>
          )}
        </div>
      </main>
    </>
  )
}

export default App