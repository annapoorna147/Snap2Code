
import { useState, useEffect } from "react";
import axios from "axios";
import JSZip from "jszip";
import {
  Code2, ImagePlus, WandSparkles, Monitor,
  Download, FileCode2, LayoutDashboard, Settings,
  ChevronDown, Upload, Sparkles, Eye, RefreshCw,
  Copy, Check, Tablet, Smartphone, LoaderCircle, History, Trash2, FolderOpen
} from "lucide-react";
import "./index.css";

const API_URL = "http://127.0.0.1:8001";


function createPreviewDocument(reactCode, cssCode) {
  const safeReact = JSON.stringify(reactCode).replace(/</g, "\\u003c");
  const safeCss = JSON.stringify(cssCode).replace(/</g, "\\u003c");

  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <style>
    body { margin: 0; font-family: Arial, sans-serif; }
    #preview-error {
      display: none;
      padding: 16px;
      color: #b91c1c;
      background: #fee2e2;
      white-space: pre-wrap;
      font-family: monospace;
    }
  </style>
  <style id="generated-css"></style>
  <script src="https://unpkg.com/react@18/umd/react.development.js"><\/script>
  <script src="https://unpkg.com/react-dom@18/umd/react-dom.development.js"><\/script>
  <script src="https://unpkg.com/@babel/standalone/babel.min.js"><\/script>
</head>
<body>
  <div id="preview-error"></div>
  <div id="root"></div>
  <script>
    const reactSource = ${safeReact};
    const cssSource = ${safeCss};

    document.getElementById("generated-css").textContent = cssSource;

    function showError(error) {
      const box = document.getElementById("preview-error");
      box.style.display = "block";
      box.textContent = "Preview could not be rendered:\\n" +
        (error && error.message ? error.message : String(error));
    }

    window.addEventListener("load", function () {
      try {
        let source = reactSource
          .replace(/^\\s*import\\s+.*?;?\\s*$/gm, "")
          .replace(/export\\s+default\\s+/g, "");

        const transformed = Babel.transform(source, {
          presets: ["react"]
        }).code;

        const getComponent = new Function(
          "React",
          "ReactDOM",
          transformed +
          "; return typeof App !== 'undefined' ? App : " +
          "(typeof GeneratedApp !== 'undefined' ? GeneratedApp : null);"
        );

        const Component = getComponent(React, ReactDOM);

        if (!Component) {
          throw new Error("Could not find an App component in generated React code.");
        }

        ReactDOM.createRoot(document.getElementById("root")).render(
          React.createElement(Component)
        );
      } catch (error) {
        showError(error);
      }
    });
  <\/script>
</body>
</html>`;
}


function createHistoryThumbnail(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = () => {
      const image = new Image();

      image.onload = () => {
        const maxWidth = 480;
        const scale = Math.min(1, maxWidth / image.width);
        const canvas = document.createElement("canvas");

        canvas.width = Math.round(image.width * scale);
        canvas.height = Math.round(image.height * scale);

        const context = canvas.getContext("2d");
        context.drawImage(image, 0, 0, canvas.width, canvas.height);

        resolve(canvas.toDataURL("image/jpeg", 0.65));
      };

      image.onerror = reject;
      image.src = reader.result;
    };

    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

function App() {
  const [activeTab, setActiveTab] = useState("React");
  const [exportFramework, setExportFramework] = useState("react");
  const [zipLoading, setZipLoading] = useState(false);
  const [image, setImage] = useState(null);
  const [selectedFile, setSelectedFile] = useState(null);
  const [generatedCode, setGeneratedCode] = useState(null);
  const [loading, setLoading] = useState(false);
  const [refineLoading, setRefineLoading] = useState(false);
  const [refinementInstruction, setRefinementInstruction] = useState("");
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const [previewKey, setPreviewKey] = useState(0);
  const [deviceMode, setDeviceMode] = useState("desktop");
  const [projectHistory, setProjectHistory] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("snap2code-history") || "[]");
    } catch {
      return [];
    }
  });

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

      const result = response.data.data;
      setGeneratedCode(result);
      setActiveTab("React");

      try {
        const thumbnail = await createHistoryThumbnail(selectedFile);

        const entry = {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
          name: selectedFile.name.replace(/\.[^.]+$/, "") || "Untitled project",
          createdAt: new Date().toISOString(),
          screenshot: thumbnail,
          generatedCode: result
        };

        const updatedHistory = [entry, ...projectHistory].slice(0, 5);

        // Retry with fewer entries if browser storage is nearly full.
        let saved = false;

        for (let count = updatedHistory.length; count >= 1; count--) {
          try {
            const limitedHistory = updatedHistory.slice(0, count);
            localStorage.setItem(
              "snap2code-history",
              JSON.stringify(limitedHistory)
            );
            setProjectHistory(limitedHistory);
            saved = true;
            break;
          } catch (storageError) {
            // Try again with fewer saved projects.
          }
        }

        if (!saved) {
          setError("Code generated, but browser storage is full. Download your code to keep it safe.");
        }
      } catch (historyError) {
        setError("Code generated, but its history thumbnail could not be saved.");
      }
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

  const handleRefine = async () => {
    if (!generatedCode || !refinementInstruction.trim() || refineLoading) {
      return;
    }

    setRefineLoading(true);
    setError("");

    try {
      const response = await axios.post(
        `${API_URL}/api/refine`,
        {
          react_code: generatedCode.react_code,
          css_code: generatedCode.css_code,
          instruction: refinementInstruction.trim()
        },
        { timeout: 180000 }
      );

      if (!response.data.success || !response.data.data) {
        throw new Error("Invalid response from refinement backend.");
      }

      setGeneratedCode(previous => ({
        ...previous,
        ...response.data.data
      }));

      setRefinementInstruction("");
      setActiveTab("React");
      setPreviewKey(value => value + 1);
    } catch (err) {
      setError(
        err.response?.data?.detail ||
        err.message ||
        "Code refinement failed. Check your backend."
      );
    } finally {
      setRefineLoading(false);
    }
  };

  const getCode = () => {
    if (!generatedCode) return "";

    if (activeTab === "React") return generatedCode.react_code || "";
    if (activeTab === "CSS") return generatedCode.css_code || "";
    return generatedCode.html_code || "HTML output is not available yet.";
  };

  const getExportFiles = () => {
    if (!generatedCode) return {};

    const reactCode = generatedCode.react_code || "";
    const cssCode = generatedCode.css_code || "";
    const htmlCode = generatedCode.html_code || "";

    if (exportFramework === "react") {
      return {
        "src/App.jsx": reactCode,
        "src/App.css": cssCode,
        "package.json": JSON.stringify({
          name: "snap2code-export",
          version: "1.0.0",
          scripts: { dev: "vite", build: "vite build" },
          dependencies: {
            "@vitejs/plugin-react": "latest",
            vite: "latest",
            react: "latest",
            "react-dom": "latest"
          },
          devDependencies: {}
        }, null, 2),
        "index.html": '<div id="root"></div><script type="module" src="/src/main.jsx"></script>',
        "src/main.jsx": 'import React from "react";\nimport { createRoot } from "react-dom/client";\nimport App from "./App.jsx";\ncreateRoot(document.getElementById("root")).render(<App />);'
      };
    }

    if (exportFramework === "html") {
      return {
        "index.html": htmlCode || `<!DOCTYPE html>
<html>
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<style>${cssCode}</style>
</head>
<body>
<div id="root"></div>
</body>
</html>`
      };
    }

    if (exportFramework === "tailwind") {
      const tailwindHtml = htmlCode || `<div class="min-h-screen">
  <!-- Convert your design styles to Tailwind utility classes here -->
</div>`;

      return {
        "index.html": `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<script src="https://cdn.tailwindcss.com"></script>
</head>
<body>
${tailwindHtml}
</body>
</html>`,
        "README.md": "Tailwind CSS export. Review generated markup and adapt styles to Tailwind utility classes."
      };
    }

    return {};
  };

  const downloadCode = () => {
    const files = getExportFiles();
    const code = files["src/App.jsx"] ||
      files["index.html"] ||
      files["src/App.css"] ||
      "";

    if (!code) return;

    const extension = exportFramework === "react" ? "jsx" : "html";
    const blob = new Blob([code], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `snap2code.${extension}`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const downloadProjectZip = async () => {
    if (!generatedCode || zipLoading) return;

    setZipLoading(true);
    setError("");

    try {
      const zip = new JSZip();
      const files = getExportFiles();

      Object.entries(files).forEach(([filePath, content]) => {
        zip.file(filePath, content);
      });

      const blob = await zip.generateAsync({ type: "blob" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `snap2code-${exportFramework}-project.zip`;
      link.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(err.message || "Could not create project ZIP.");
    } finally {
      setZipLoading(false);
    }
  };

  const openHistoryProject = (project) => {
    setGeneratedCode(project.generatedCode);
    setImage(project.screenshot || null);
    setSelectedFile(null);
    setActiveTab("React");
    setError("");
    setPreviewKey(value => value + 1);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const deleteHistoryProject = (id) => {
    const updated = projectHistory.filter(project => project.id !== id);

    try {
      localStorage.setItem("snap2code-history", JSON.stringify(updated));
      setProjectHistory(updated);
    } catch {
      setError("Could not update project history.");
    }
  };

  const handleCopy = async () => {
    const code = getCode();
    if (!code) return;

    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      setError("Unable to copy code. Please try again.");
    }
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
          <div
            className="nav-item"
            role="button"
            tabIndex={0}
            onClick={() => document.getElementById("project-history")?.scrollIntoView({ behavior: "smooth" })}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                document.getElementById("project-history")?.scrollIntoView({ behavior: "smooth" });
              }
            }}
          >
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
                {loading ? (
                  <LoaderCircle size={19} className="generate-spinner" />
                ) : (
                  <WandSparkles size={18} />
                )}
                {loading ? "Gemini is generating..." : "Generate Code"}
                <span>{loading ? "..." : "→"}</span>
              </button>

              <p className="coming-soon generation-status" aria-live="polite">
                {loading
                  ? "Analyzing your screenshot and generating React + CSS. Please wait..."
                  : error
                    ? "Generation could not be completed. Check the error above and try again."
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
                <button className="icon-button" onClick={() => setPreviewKey(value => value + 1)}>
                  <RefreshCw size={16} />
                </button>
              </div>

              <div className="browser">
                <div className="browser-bar">
                  <div className="browser-dots"><i /><i /><i /></div>
                  <span>localhost:preview</span>
                  <div style={{ display: "flex", gap: "6px" }}>
                    {[
                      { id: "desktop", label: "Desktop", Icon: Monitor },
                      { id: "tablet", label: "Tablet", Icon: Tablet },
                      { id: "mobile", label: "Mobile", Icon: Smartphone }
                    ].map(({ id, label, Icon }) => (
                      <button
                        key={id}
                        type="button"
                        title={label}
                        aria-label={label + " preview"}
                        aria-pressed={deviceMode === id}
                        onClick={() => setDeviceMode(id)}
                        style={{
                          border: 0,
                          borderRadius: "6px",
                          padding: "6px",
                          cursor: "pointer",
                          color: deviceMode === id ? "#ffffff" : "#9ca3af",
                          background: deviceMode === id ? "#7047eb" : "transparent"
                        }}
                      >
                        <Icon size={16} />
                      </button>
                    ))}
                  </div>
                  <Eye size={15} />
                </div>
                {generatedCode ? (
                  <iframe
                    key={previewKey}
                    title="Generated website preview"
                    sandbox="allow-scripts"
                    srcDoc={createPreviewDocument(
                      generatedCode.react_code || "",
                      generatedCode.css_code || ""
                    )}
                    style={{
                      width: deviceMode === "desktop" ? "100%" :
                        deviceMode === "tablet" ? "768px" : "375px",
                      maxWidth: "100%",
                      height: "520px",
                      border: deviceMode === "desktop" ? "0" : "1px solid #444",
                      borderRadius: deviceMode === "desktop" ? "0" : "12px",
                      background: "#ffffff",
                      display: "block",
                      margin: "0 auto",
                      boxSizing: "border-box"
                    }}
                  />
                ) : (
                  <div className="empty-preview">
                    <div className="preview-illustration">
                      <Monitor size={36} />
                    </div>
                    <h3>Your preview awaits</h3>
                    <p>
                      Upload a screenshot and generate your first website
                      to see the live preview.
                    </p>
                  </div>
                )}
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
                  <div style={{
                    display: "flex",
                    gap: "8px",
                    alignItems: "center",
                    flexWrap: "wrap"
                  }}>
                    <select
                      value={exportFramework}
                      onChange={(event) => setExportFramework(event.target.value)}
                      disabled={!generatedCode}
                      aria-label="Select export framework"
                      style={{
                        padding: "8px",
                        borderRadius: "8px",
                        border: "1px solid rgba(150,150,150,0.3)",
                        background: "rgba(120,120,120,0.08)",
                        color: "inherit",
                        fontSize: "12px"
                      }}
                    >
                      <option value="react">React Project</option>
                      <option value="html">HTML / CSS / JS</option>
                      <option value="tailwind">Tailwind HTML</option>
                    </select>

                    <button
                      className="icon-button"
                      onClick={handleCopy}
                      disabled={!getCode()}
                      title="Copy code"
                    >
                      {copied ? <Check size={16} /> : <Copy size={16} />}
                      {copied ? "Copied!" : "Copy"}
                    </button>

                    <button
                      className="icon-button"
                      onClick={downloadCode}
                      disabled={!generatedCode}
                      title="Download selected framework code"
                    >
                      <Download size={16} />
                    </button>

                    <button
                      className="icon-button"
                      onClick={downloadProjectZip}
                      disabled={!generatedCode || zipLoading}
                      title="Download complete project ZIP"
                    >
                      {zipLoading ? (
                        <LoaderCircle size={16} className="generate-spinner" />
                      ) : (
                        <FolderOpen size={16} />
                      )}
                      {zipLoading ? "Creating ZIP..." : "Export ZIP"}
                    </button>
                  </div>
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

              <div
                className="panel"
                style={{
                  marginTop: "18px",
                  padding: "20px",
                  border: "1px solid rgba(150,150,150,0.2)"
                }}
              >
                <div className="panel-title" style={{ marginBottom: "14px" }}>
                  <div className="title-icon">
                    <WandSparkles size={19} />
                  </div>
                  <div>
                    <h3>AI Code Refinement</h3>
                    <p>Describe changes you want to make to your website.</p>
                  </div>
                </div>

                <textarea
                  value={refinementInstruction}
                  onChange={(event) => setRefinementInstruction(event.target.value)}
                  placeholder="Example: Make the background dark, add rounded cards, and improve the mobile layout..."
                  disabled={!generatedCode || refineLoading}
                  maxLength={2000}
                  rows={4}
                  style={{
                    width: "100%",
                    boxSizing: "border-box",
                    padding: "14px",
                    borderRadius: "10px",
                    border: "1px solid rgba(150,150,150,0.3)",
                    background: "rgba(120,120,120,0.06)",
                    color: "inherit",
                    font: "inherit",
                    resize: "vertical",
                    marginBottom: "12px"
                  }}
                />

                <div style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: "12px",
                  flexWrap: "wrap"
                }}>
                  <span style={{ fontSize: "12px", color: "#999" }}>
                    {refinementInstruction.length}/2000 characters
                  </span>

                  <button
                    className="generate-button"
                    onClick={handleRefine}
                    disabled={
                      !generatedCode ||
                      !refinementInstruction.trim() ||
                      refineLoading
                    }
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: "8px",
                      minWidth: "150px"
                    }}
                  >
                    {refineLoading ? (
                      <>
                        <LoaderCircle size={16} />
                        Refining...
                      </>
                    ) : (
                      <>
                        <WandSparkles size={16} />
                        Refine with AI
                      </>
                    )}
                  </button>
                </div>

                {!generatedCode && (
                  <p className="upload-tip" style={{ marginTop: "12px" }}>
                    Generate code from a screenshot first to enable refinement.
                  </p>
                )}
              </div>

              {generatedCode?.description && (
                <p className="upload-tip">
                  <Sparkles size={16} />
                  {generatedCode.description}
                </p>
              )}
            </div>
          </div>

          <section
            id="project-history"
            className="panel"
            style={{ marginTop: "28px", padding: "22px" }}
          >
            <div className="panel-title" style={{ marginBottom: "18px" }}>
              <div className="title-icon"><History size={19} /></div>
              <div>
                <h3>Generation History</h3>
                <p>Your five most recent generated projects</p>
              </div>
              <strong style={{ marginLeft: "auto" }}>
                {projectHistory.length}/5
              </strong>
            </div>

            {projectHistory.length === 0 ? (
              <div className="empty-preview" style={{ minHeight: "140px" }}>
                <FolderOpen size={32} />
                <h3>No saved projects yet</h3>
                <p>Generated websites will automatically appear here.</p>
              </div>
            ) : (
              <div style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fill, minmax(190px, 1fr))",
                gap: "14px"
              }}>
                {projectHistory.map(project => (
                  <div
                    key={project.id}
                    style={{
                      border: "1px solid rgba(150,150,150,0.2)",
                      borderRadius: "12px",
                      overflow: "hidden",
                      minWidth: 0
                    }}
                  >
                    {project.screenshot && (
                      <img
                        src={project.screenshot}
                        alt={project.name}
                        style={{
                          width: "100%",
                          height: "115px",
                          objectFit: "cover",
                          display: "block"
                        }}
                      />
                    )}

                    <div style={{ padding: "12px" }}>
                      <strong style={{
                        display: "block",
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        whiteSpace: "nowrap"
                      }}>
                        {project.name}
                      </strong>

                      <p style={{
                        fontSize: "11px",
                        color: "#999",
                        margin: "6px 0 12px"
                      }}>
                        {new Date(project.createdAt).toLocaleString()}
                      </p>

                      <div style={{ display: "flex", gap: "8px" }}>
                        <button
                          className="generate-button"
                          style={{ flex: 1, padding: "8px", fontSize: "12px" }}
                          onClick={() => openHistoryProject(project)}
                        >
                          Open project
                        </button>

                        <button
                          className="icon-button"
                          title="Delete project"
                          aria-label={"Delete " + project.name}
                          onClick={() => deleteHistoryProject(project.id)}
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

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
