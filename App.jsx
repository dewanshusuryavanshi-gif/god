import React from "react";
import Navbar from "./components/Navbar";
import SummarizerForm from "./components/SummarizerForm";
import "./App.css"; // Import the global styles

function App() {
  return (
    <div className='app-main'>
      <Navbar />
      <main className='content'>
        <SummarizerForm />
      </main>
      <footer className='footer'>
        <p>
          © 2024 ProSummarizer Project. Built with React, Vite, and Python
          (FastAPI).
        </p>
      </footer>
    </div>
  );
}

export default App;
