import { useState } from 'react';
import './App.css';
import { getTodayDateString } from './utils/storage';
import Dashboard from './components/Dashboard';
import ClassAttendance from './components/ClassAttendance';
import Reports from './components/Reports';
import ClassReport from './components/StudentReport'; // Keeping the filename to avoid missing file errors, but importing ClassReport
import { Calendar, LayoutDashboard, FileBarChart, Users } from 'lucide-react';

function App() {
  const [currentView, setCurrentView] = useState('dashboard');
  const [selectedClass, setSelectedClass] = useState(null);
  const [selectedDate, setSelectedDate] = useState(getTodayDateString());

  const handleClassSelect = (className) => {
    setSelectedClass(className);
    setCurrentView('attendance');
  };

  const handleBackToDashboard = () => {
    setSelectedClass(null);
    setCurrentView('dashboard');
  };

  return (
    <div className="app-container">
      {/* Top Navigation Bar */}
      <header className="app-header">
        <div className="container header-container">
          <div className="brand">
            <div className="logo-placeholder">NDR</div>
            <div>
              <h1 className="brand-title">জামিয়া ইসলামিয়া মেহেরপুর</h1>
              <p className="brand-subtitle">নূরানী বিভাগ</p>
            </div>
          </div>
          <div className="date-display">
             <Calendar size={18} className="date-icon" />
             <span>{new Date(selectedDate).toLocaleDateString('bn-BD', { year: 'numeric', month: 'long', day: 'numeric'})}</span>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="app-main">
        {currentView === 'dashboard' && (
          <Dashboard 
            date={selectedDate} 
            onSelectClass={handleClassSelect} 
          />
        )}
        {currentView === 'attendance' && (
          <ClassAttendance 
            className={selectedClass} 
            date={selectedDate}
            onBack={handleBackToDashboard} 
          />
        )}
        {currentView === 'reports' && (
          <Reports />
        )}
        {currentView === 'student' && (
          <ClassReport />
        )}
      </main>

      {/* Bottom Navigation */}
      <nav className="bottom-nav">
        <button 
          className={`nav-item ${currentView === 'dashboard' || currentView === 'attendance' ? 'active' : ''}`}
          onClick={() => setCurrentView('dashboard')}
        >
          <LayoutDashboard size={20} />
          <span>ড্যাশবোর্ড</span>
        </button>
        <button 
          className={`nav-item ${currentView === 'reports' ? 'active' : ''}`}
          onClick={() => setCurrentView('reports')}
        >
          <FileBarChart size={20} />
          <span>রিপোর্ট</span>
        </button>
        <button 
          className={`nav-item ${currentView === 'student' ? 'active' : ''}`}
          onClick={() => setCurrentView('student')}
        >
          <Users size={20} />
          <span>অ্যানালাইসিস</span>
        </button>
      </nav>
    </div>
  );
}

export default App;
