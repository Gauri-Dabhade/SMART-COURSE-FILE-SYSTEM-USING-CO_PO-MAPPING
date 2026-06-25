import React, { useState, useRef, useEffect } from 'react';
import "./Dashboard.css";
import { useNavigate } from 'react-router-dom';
import {
  FiHome,FiCalendar,FiUser,FiPhone,FiUploadCloud,FiTarget,FiClock,FiShield,FiThumbsUp,
  FiLogOut,FiChevronDown,FiBell,FiX,FiCheckCircle
} from "react-icons/fi";
import axios from 'axios';

const formatFileSize = (bytes) => {
  if (!bytes) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

const Dashboard = () => {

  const [pattern, setPattern] = useState('2019');
  const [subject, setSubject] = useState('');
  const [year, setYear] = useState('');
  const [department, setDepartment] = useState('');

  const [syllabusFile, setSyllabusFile] = useState(null);
  const [marksFile, setMarksFile] = useState(null);
  const [surveyFile, setSurveyFile] = useState(null);

  const [isLoading, setIsLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [messageType, setMessageType] = useState('info'); // info | success | error

  const navigate = useNavigate();

  const userEmail = localStorage.getItem("email") || "user@gmail.com";

  // Header profile dropdown (icon -> email + logout)
  const [headerMenuOpen, setHeaderMenuOpen] = useState(false);
  const headerMenuRef = useRef(null);

  // Sidebar profile dropdown (Profile item -> email)
  const [sidebarMenuOpen, setSidebarMenuOpen] = useState(false);
  const sidebarMenuRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (headerMenuRef.current && !headerMenuRef.current.contains(event.target)) {
        setHeaderMenuOpen(false);
      }
      if (sidebarMenuRef.current && !sidebarMenuRef.current.contains(event.target)) {
        setSidebarMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleLogout = () => {
    localStorage.removeItem('auth-token');
    setHeaderMenuOpen(false);
    setSidebarMenuOpen(false);
    navigate('/');
  };

  const handleReset = () => {
    setPattern('2019');
    setSubject('');
    setYear('');
    setDepartment('');
    setSyllabusFile(null);
    setMarksFile(null);
    setSurveyFile(null);
    setMessage('');
  };

  const handleSyllabusChange = (event) => {
    if (event.target.files[0]) {
      setSyllabusFile(event.target.files[0]);
    }
  };

  const handleMarksChange = (event) => {
    if (event.target.files[0]) {
      setMarksFile(event.target.files[0]);
    }
  };

  const handleSurveyChange = (event) => {
    if (event.target.files[0]) {
      setSurveyFile(event.target.files[0]);
    }
  };

  const handleSubmit = async () => {

    if (!syllabusFile || !subject || !year || !department) {
      setMessageType('error');
      setMessage('Fill in year, department and subject, and upload a syllabus file.');
      return;
    }

    setIsLoading(true);
    setMessageType('info');
    setMessage('Processing your files — this may take a moment.');

    const formData = new FormData();

    formData.append('syllabusFile', syllabusFile);

    if (marksFile) {
      formData.append('marksFile', marksFile);
    }
    if (surveyFile) {
      formData.append("surveyFile", surveyFile);
    }

    formData.append('subject', subject);
    formData.append('year', year);
    formData.append('department', department);

    try {

      const response = await axios.post(
        '/api/syllabus/process-syllabus',
        formData,
        { responseType: 'blob' }
      );

      const url = window.URL.createObjectURL(new Blob([response.data]));

      const link = document.createElement('a');

      link.href = url;
      link.setAttribute('download', `Generated_CO_PO_Mapping_${subject}.xlsx`);

      document.body.appendChild(link);
      link.click();
      link.remove();

      setMessageType('success');
      setMessage('CO-PO report generated successfully.');

    } catch (error) {

      const reader = new FileReader();
      let errorMsg = 'Something went wrong while processing the file.';

      reader.onload = () => {
        try {
          const parsedError = JSON.parse(reader.result);
          if (parsedError?.message) errorMsg = parsedError.message;
        } catch (e) {}
        setMessageType('error');
        setMessage(errorMsg);
      };

      if (error.response?.data) {
        reader.readAsText(error.response.data);
      } else {
        setMessageType('error');
        setMessage(errorMsg);
      }

    } finally {

      setIsLoading(false);

    }

  };

  const pdfPath = "/master-timetable-2024-25-sem2.pdf";

  const requiredReady = syllabusFile && subject && year && department;

  return (
<div className="dashboard">

  {/* Sidebar */}

  <aside className="sidebar">

    <div>

      <div className="logo-row">
        <div className="logo-mark">CF</div>
        <h2 className="logo">Smart Course<br />File System</h2>
      </div>

      <span className="sidebar-section-label">Menu</span>

      <ul className="sidebar-menu">

        <li className="active">
          <FiHome /> Dashboard
        </li>

        <li onClick={() => navigate("/timetable")}>
          <FiCalendar /> Master Timetable
        </li>

        <li>
          <FiPhone /> Contacts
        </li>

        <li
          className="profile-item"
          ref={sidebarMenuRef}
          onClick={() => setSidebarMenuOpen((prev) => !prev)}
        >
          <FiUser />
          <div className="profile-item-info">
            <span className="profile-item-name">My Profile</span>
            <span className="profile-item-email">{userEmail}</span>
          </div>

          {sidebarMenuOpen && (
            <div className="profile-dropdown">
              <span className="profile-dropdown-email">Signed in as {userEmail}</span>
            </div>
          )}
        </li>
      </ul>

    </div>

    <div className="help-card">

      <h3>Need help?</h3>

      <p>
        Contact support for assistance with uploads or report generation.
      </p>

      <button>
        Contact us
      </button>

    </div>

  </aside>

  {/* Main */}

  <div className="main-content">

    <header className="topbar">

      <div className="topbar-heading">
        <div className="breadcrumb">Dashboard</div>
        <h1>CO-PO Mapping</h1>
      </div>

      <div className="topbar-right">

        <button className="icon-btn" aria-label="Notifications">
          <FiBell />
          <span className="dot"></span>
        </button>

        <div className="profile-icon-wrapper" ref={headerMenuRef}>
          <div
            className="profile-trigger"
            onClick={() => setHeaderMenuOpen((prev) => !prev)}
          >
            <div className="profile-icon">
              <img
                src="https://cdn-icons-png.flaticon.com/512/3135/3135715.png"
                alt=""
              />
            </div>
            <FiChevronDown className="profile-trigger-chevron" />
          </div>

          {headerMenuOpen && (
            <div className="header-dropdown">
              <span className="header-dropdown-email">{userEmail}</span>
              <button className="header-dropdown-logout" onClick={handleLogout}>
                <FiLogOut /> Logout
              </button>
            </div>
          )}
        </div>

      </div>

    </header>

    {/* Hero Section */}

    <section className="hero-card">

      <div className="hero-left">

        <span className="hero-tag">
          CO-PO MAPPING · {pattern} PATTERN
        </span>

        <h1 className="hero-title">
          Upload syllabus & generate<br />
          CO-PO mapping
        </h1>

        <p className="hero-description">
          Select the course details, upload the required files, and generate
          an accurate CO-PO mapping report in seconds.
        </p>

        <div className="hero-form">

          <div>
            <label className="field-label">Year</label>
            <select
              value={year}
              onChange={(e)=>setYear(e.target.value)}
            >
              <option value="">Select year</option>
              <option value="FE">FE</option>
              <option value="SE">SE</option>
              <option value="TE">TE</option>
              <option value="BE">BE</option>
            </select>
          </div>

          <div>
            <label className="field-label">Department</label>
            <select
              value={department}
              onChange={(e)=>setDepartment(e.target.value)}
            >
              <option value="">Select department</option>
              <option value="Computer">Computer</option>
              <option value="IT">IT</option>
            </select>
          </div>

          <div>
            <label className="field-label">Subject</label>
            <select
              value={subject}
              onChange={(e)=>setSubject(e.target.value)}
            >
              <option value="">Select subject</option>
              <option value="DBMS">DBMS</option>
              <option value="Software Engineering">Software Engineering</option>
            </select>
          </div>

      </div>

      </div>

      <aside className="hero-right">
        <div className="hero-stat">
          <span className="hero-stat-label">This semester</span>
          <span className="hero-stat-value">12</span>
          <span className="hero-stat-caption">reports generated</span>
        </div>
        <div className="hero-stat-divider"></div>
        <div className="hero-stat">
          <span className="hero-stat-label">Last generated</span>
          <span className="hero-stat-value-sm">DBMS · TE</span>
          <span className="hero-stat-caption">2 days ago</span>
        </div>
      </aside>

    </section>

    {/* Upload Section */}

    <section className="upload-section">

      <h2 className="upload-title">
        Upload required files
      </h2>
      <p className="upload-subtitle">
        Syllabus is required. Marks and exit survey are optional but improve mapping accuracy.
      </p>

      <div className="upload-grid">

        <label className={`upload-card ${syllabusFile ? "has-file" : ""}`}>

          <span className="upload-card-required">Required</span>

          <input
            hidden
            type="file"
            accept=".pdf,.doc,.docx,.xlsx"
            onChange={handleSyllabusChange}
          />

          {syllabusFile && (
            <button
              type="button"
              className="upload-card-remove"
              onClick={(e) => { e.preventDefault(); setSyllabusFile(null); }}
              aria-label="Remove file"
            >
              <FiX />
            </button>
          )}

          <div className="upload-card-icon">
            {syllabusFile ? <FiCheckCircle /> : <FiUploadCloud />}
          </div>

          <h3>Upload syllabus</h3>

          <p>
            {syllabusFile
              ? `${syllabusFile.name} · ${formatFileSize(syllabusFile.size)}`
              : "PDF, DOCX or XLSX"}
          </p>

        </label>

        <label className={`upload-card ${marksFile ? "has-file" : ""}`}>

          <input
            hidden
            type="file"
            accept=".csv,.xlsx"
            onChange={handleMarksChange}
          />

          {marksFile && (
            <button
              type="button"
              className="upload-card-remove"
              onClick={(e) => { e.preventDefault(); setMarksFile(null); }}
              aria-label="Remove file"
            >
              <FiX />
            </button>
          )}

          <div className="upload-card-icon">
            {marksFile ? <FiCheckCircle /> : <FiUploadCloud />}
          </div>

          <h3>Upload marks CSV</h3>

          <p>
            {marksFile
              ? `${marksFile.name} · ${formatFileSize(marksFile.size)}`
              : "CSV only"}
          </p>

        </label>

        <label className={`upload-card ${surveyFile ? "has-file" : ""}`}>

          <input
            hidden
            type="file"
            accept=".xls,.xlsx"
            onChange={handleSurveyChange}
          />

          {surveyFile && (
            <button
              type="button"
              className="upload-card-remove"
              onClick={(e) => { e.preventDefault(); setSurveyFile(null); }}
              aria-label="Remove file"
            >
              <FiX />
            </button>
          )}

          <div className="upload-card-icon">
            {surveyFile ? <FiCheckCircle /> : <FiUploadCloud />}
          </div>

          <h3>Upload course exit survey</h3>

          <p>
            {surveyFile
              ? `${surveyFile.name} · ${formatFileSize(surveyFile.size)}`
              : "CSV or XLSX"}
          </p>

        </label>

      </div>

      <div className="generate-wrapper">

        <span className="generate-hint">
          {requiredReady
            ? "Ready to generate your report."
            : "Select year, department, subject and a syllabus file to continue."}
        </span>

        <button
          className="generate-btn"
          onClick={handleSubmit}
          disabled={isLoading}
        >
          {isLoading && <span className="spinner"></span>}
          {isLoading ? "Processing…" : "Generate mapping"}
        </button>

      </div>

      {message && (
        <div className={`message ${messageType}`}>
          {message}
        </div>
      )}

    </section>

    {/* Features */}

    <section className="features">

      <div className="feature-card">
        <div className="feature-card-icon"><FiTarget /></div>
        <div>
          <h4>Accurate mapping</h4>
          <p>Ensure alignment between CO and PO</p>
        </div>
      </div>

      <div className="feature-card">
        <div className="feature-card-icon"><FiClock /></div>
        <div>
          <h4>Save time</h4>
          <p>Reduce manual effort</p>
        </div>
      </div>

      <div className="feature-card">
        <div className="feature-card-icon"><FiShield /></div>
        <div>
          <h4>Data security</h4>
          <p>Secure and confidential</p>
        </div>
      </div>

      <div className="feature-card">
        <div className="feature-card-icon"><FiThumbsUp /></div>
        <div>
          <h4>Easy to use</h4>
          <p>Simple workflow</p>
        </div>
      </div>

    </section>

  </div>

</div>
);
};
export default Dashboard;
