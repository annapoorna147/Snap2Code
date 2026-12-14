
import { useState, useEffect } from "react";
import axios from "axios";
import {
  Code2, ImagePlus, WandSparkles, Monitor,
  Download, FileCode2, LayoutDashboard, Settings,
  ChevronDown, Upload, Sparkles, Eye, RefreshCw
} from "lucide-react";
import "./index.css";

const API_URL = "http://127.0.0.1:8001";

function App() {
  const [activeTab, setActiveTab] = useState("React");
  const [image, setImage] = useState(null);
  const [selectedFile, setSelectedFile] = useState(null);
  const [generatedCode, setGeneratedCode] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    return () => {
      if (image) URL.revokeObjectURL(image);
    };
  }, [image]);

  const handleUpload = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) {
      setError("Please upload PNG, JPG or WEBP.");
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      setError("Image must be smaller than 10 MB.");
      return;
    }

    setImage(URL.createObjectURL(file));
    setSelectedFile(file);
    setGeneratedCode(null);
    setError("");
  };

  const handleGenerate = async () => {
    if (!selectedFile || loading) return;

    setLoading(true);
    setError("");
    setGeneratedCode(null);

    try {
      const formData = new FormData();
      formData.append("file", selectedFile);

      const response = await axios.post(
        `${API_URL}/api/generate`,
        formData,
        { timeout: 180000 }
      );

      if (!response.data.success || !response.data.data) {
        throw new Error("Invalid response from backend.");
      }

      setGeneratedCode(response.data.data);
      setActiveTab("React");
    } catch (err) {
      setError(
        err.response?.data?.detail ||
        err.message ||
        "Generation failed. Check your backend."
      );
    } finally {
      setLoading(false);
    }
  };

  const getCode = () => {
    if (!generatedCode) return "";

    if (activeTab === "React") return generatedCode.react_code || "";
    if (activeTab === "CSS") return generatedCode.css_code || "";
    return generatedCode.html_code || "HTML output is not available yet.";
  };

  const downloadCode = () => {
    const code = getCode();
    if (!code) return;

    const extension = activeTab === "React" ? "jsx" :
      activeTab === "CSS" ? "css" : "html";

    const blob = new Blob([code], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `snap2code.${extension}`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon"><Code2 size={23} /></div>
          <span>Snap2Code<span className="purple"> AI</span></span>
        </div>

        <div className="workspace-label">WORKSPACE</div>

        <nav>
          <div className="nav-item active">
            <LayoutDashboard size={19} /> Dashboard
          </div>
          <div className="nav-item">
            <FileCode2 size={19} /> My Projects
          </div>
          <div className="nav-item">
            <Settings size={19} /> Settings
          </div>
        </nav>

        <div className="sidebar-bottom">
          <div className="upgrade-card">
            <Sparkles size={20} />
            <h3>Build faster with AI</h3>
            <p>Turn your ideas into code.</p>
          </div>

          <div className="profile">
            <div className="avatar">S</div>
            <div>
              <strong>Developer</strong>
              <p>Personal workspace</p>
            </div>
            <ChevronDown size={16} />
          </div>
        </div>
      </aside>

      <main className="main">
        <header className="topbar">
          <div className="breadcrumb">
            Workspace / <strong>Dashboard</strong>
          </div>
          <div className="top-actions">
            <span className="status">
              <span className="dot" /> System online
            </span>
            <button className="icon-button">
              <Code2 size={19} />
            </button>
          </div>
        </header>

        <section className="content">
          <div className="welcome">
            <div>
              <div className="eyebrow">
                <Sparkles size={14} /> AI POWERED DEVELOPMENT
              </div>
              <h1>
                Turn screenshots into <span className="gradient">code.</span>
              </h1>
              <p>
                Upload any website screenshot. Let AI recreate it
                with clean, responsive frontend code.
              </p>
            </div>
            <div className="version">BETA <span>v1.0</span></div>
          </div>

          <div className="stats">
            <div className="stat-card">
              <span>AI ENGINE</span>
              <strong><span className="dot" /> {loading ? "Generating" : "Ready"}</strong>
            </div>
            <div className="stat-card">
              <span>OUTPUT FORMAT</span>
              <strong>React + CSS</strong>
            </div>
            <div className="stat-card">
              <span>WORKSPACE</span>
              <strong>{generatedCode ? "Code generated" : "New project"}</strong>
            </div>
          </div>

          <div className="section-heading">
            <div>
              <h2>Create your website</h2>
              <p>Upload a reference screenshot and generate frontend code.</p>
            </div>
            <span className="step-label">STEP 01 / 03</span>
          </div>

          <div className="builder-grid">
            <div className="panel upload-panel">
              <div className="panel-title">
                <div className="title-icon"><ImagePlus size={19} /></div>
                <div>
                  <h3>Reference image</h3>
                  <p>Upload your design</p>
                </div>
              </div>

              <label className="dropzone">
                {image ? (
                  <img src={image} className="uploaded-image" alt="Website reference" />
                ) : (
                  <>
                    <div className="upload-icon"><Upload size={27} /></div>
                    <h3>Drop your screenshot here</h3>
                    <p>or click to browse files</p>
                    <span className="browse-button">Choose image</span>
                    <small>PNG, JPG, WEBP · Max 10 MB</small>
                  </>
                )}
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={handleUpload}
                  hidden
                />
              </label>

              <div className="upload-tip">
                <Sparkles size={16} />
                <span>Use a high-quality screenshot for better results.</span>
              </div>

              {error && (
                <p style={{ color: "#ff7777", fontSize: "12px" }}>{error}</p>
              )}

              <button
                className="generate-button"
                onClick={handleGenerate}
                disabled={!selectedFile || loading}
              >
                <WandSparkles size={18} />
                {loading ? "Gemini is generating..." : "Generate Code"}
                <span>→</span>
              </button>

              <p className="coming-soon">
                {loading
                  ? "Analyzing your screenshot. Please wait..."
                  : "Powered by Google Gemini AI"}
              </p>
            </div>

            <div className="panel preview-panel">
              <div className="panel-title preview-heading">
                <div>
                  <div className="title-icon"><Monitor size={19} /></div>
                  <div>
                    <h3>Live preview</h3>
                    <p>Your generated website will appear here</p>
                  </div>
                </div>
                <button className="icon-button" onClick={() => setGeneratedCode(null)}>
                  <RefreshCw size={16} />
                </button>
              </div>

              <div className="browser">
                <div className="browser-bar">
                  <div className="browser-dots"><i /><i /><i /></div>
                  <span>localhost:preview</span>
                  <Eye size={15} />
                </div>
                <div className="empty-preview">
                  <div className="preview-illustration">
                    <Monitor size={36} />
                  </div>
                  <h3>
                    {generatedCode ? "Code generated successfully!" : "Your preview awaits"}
                  </h3>
                  <p>
                    {generatedCode
                      ? "Your React and CSS code is ready below. Live rendering is our next step."
                      : "Upload a screenshot and generate your first website to see your code."}
                  </p>
                </div>
              </div>

              <div className="code-section">
                <div className="code-header">
                  <div>
                    {["React", "HTML", "CSS"].map(tab => (
                      <button
                        key={tab}
                        className={activeTab === tab ? "code-tab selected" : "code-tab"}
                        onClick={() => setActiveTab(tab)}
                      >
                        {tab}
                      </button>
                    ))}
                  </div>
                  <button
                    className="icon-button"
                    onClick={downloadCode}
                    disabled={!getCode()}
                    title="Download code"
                  >
                    <Download size={16} />
                  </button>
                </div>

                <div className="code-placeholder">
                  {generatedCode ? (
                    <pre style={{
                      width: "100%",
                      maxHeight: "350px",
                      overflow: "auto",
                      whiteSpace: "pre-wrap",
                      overflowWrap: "anywhere",
                      textAlign: "left",
                      padding: "15px",
                      fontSize: "11px",
                      color: "#d6c5ff"
                    }}>
                      <code>{getCode()}</code>
                    </pre>
                  ) : (
                    <span>
                      <Code2 size={19} /> {activeTab} code will appear here
                    </span>
                  )}
                </div>
              </div>

              {generatedCode?.description && (
                <p className="upload-tip">
                  <Sparkles size={16} />
                  {generatedCode.description}
                </p>
              )}
            </div>
          </div>

          <footer>
            Built with <span>♥</span> using Snap2Code AI
            <span className="footer-right">Made for developers</span>
          </footer>
        </section>
      </main>
    </div>
  );
}

export default App;
