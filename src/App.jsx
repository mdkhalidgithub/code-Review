import { useState, useEffect } from 'react'
import "prismjs/themes/prism-tomorrow.css"
import Editor from "react-simple-code-editor"
import prism from "prismjs"
import Markdown from "react-markdown"
import rehypeHighlight from "rehype-highlight";
import "highlight.js/styles/github-dark.css";
import axios from 'axios'
import './App.css'

function App() {
  const [code, setCode] = useState(` function sum() {
  return 1 + 1
}`);

  const [review, setReview] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    prism.highlightAll();
  }, []);

  async function reviewCode() {
    setLoading(true);
    setReview("");
    try {
      const response = await axios.post('https://codereview-backend-1-r9dt.onrender.com/ai/get-review', { code });
      setReview(response.data);
    } catch (error) {
      console.error('Review error:', error);
      if (error.response && error.response.status === 503) {
        setReview("The AI service is temporarily overloaded. Please try again in a few moments.");
      } else {
        setReview("Error fetching review. Please try again later.");
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <div className="header-row">
        <div className="header-left">Enter your code for checking</div>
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
                border: "1px solid #ddd",
                borderRadius: "5px",
                height: "100%",
                width: "100%"
              }}
            />
          </div>
          <div
            onClick={reviewCode}
            className="review">Review</div>
        </div>
        <div className="right">
          {loading ? (
            <div className="spinner"></div>
          ) : (
            <Markdown rehypePlugins={[ rehypeHighlight ]}>{review}</Markdown>
          )}
        </div>
      </main>
    </>
  )
}

export default App