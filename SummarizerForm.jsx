import React, { useState } from "react";

const SummarizerForm = () => {
  const [selectedFile, setSelectedFile] = useState(null);
  const [summary, setSummary] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const MAX_FILE_SIZE_MB = 50; // Allow bigger files
  const API_URL = "http://localhost:8000/summarize/";

  const handleFileChange = (event) => {
    const file = event.target.files[0];
    if (!file) return;

    setError(null);
    setSummary("");
    setSelectedFile(null);

    if (file.size > MAX_FILE_SIZE_MB * 1024 * 1024) {
      setError(`File exceeds ${MAX_FILE_SIZE_MB}MB limit.`);
      return;
    }

    const allowedExtensions = ["txt", "pdf", "docx"];
    const extension = file.name.split(".").pop().toLowerCase();
    if (!allowedExtensions.includes(extension)) {
      setError("Unsupported file type. Use .txt, .pdf, or .docx.");
      return;
    }

    setSelectedFile(file);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!selectedFile) {
      setError("Please select a file first.");
      return;
    }

    setLoading(true);
    setError(null);
    setSummary("");

    const formData = new FormData();
    formData.append("file", selectedFile);

    try {
      const response = await fetch(API_URL, { method: "POST", body: formData });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.detail || "Summarization failed.");
      }

      const data = await response.json();
      setSummary(data.summary);
    } catch (err) {
      console.error(err);
      setError("Could not connect to backend or processing failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col items-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="w-full max-w-2xl bg-white p-8 rounded-2xl shadow-xl space-y-6">
        <div className="text-center">
          <h2 className="text-3xl font-extrabold text-gray-900">AI-Powered Summary</h2>
          <p className="mt-2 text-md text-gray-600">
            Upload a .txt, .pdf, or .docx file (up to {MAX_FILE_SIZE_MB}MB)
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Upload Document</label>
            <input
              type="file"
              accept=".txt,.pdf,.docx"
              onChange={handleFileChange}
              disabled={loading}
              className="block w-full text-sm text-gray-600"
            />
            {selectedFile && <p className="text-green-600 mt-2">{selectedFile.name}</p>}
          </div>

          <button
            type="submit"
            disabled={loading || !selectedFile}
            className="w-full py-3 px-4 bg-indigo-600 text-white font-medium rounded-md hover:bg-indigo-700 disabled:bg-gray-400"
          >
            {loading ? "Summarizing..." : "Get Summary"}
          </button>
        </form>

        {error && <div className="text-red-600 mt-4">{error}</div>}

        {summary && (
          <div className="bg-blue-50 border border-blue-200 p-4 mt-4 rounded">
            <h3 className="font-semibold mb-2">Summary:</h3>
            <p className="whitespace-pre-wrap">{summary}</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default SummarizerForm;
