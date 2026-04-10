import React, { useState, useEffect } from 'react';
import { getAttendanceByDate, toBengaliNumber } from '../utils/storage';
import defaultData from '../data/nurani.json';
import { Users, UserCheck } from 'lucide-react';
import './Dashboard.css';

function Dashboard({ date, onSelectClass }) {
  const [stats, setStats] = useState({});
  const [totalStudents, setTotalStudents] = useState(0);
  const [totalPresent, setTotalPresent] = useState(0);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      setIsLoading(true);
      const dayData = await getAttendanceByDate(date);
      const newStats = {};
      let tStudents = 0;
      let tPresent = 0;

      for (const className in defaultData) {
        const classStudents = defaultData[className];
        const classData = dayData[className] || {};
        
        const totalInClass = classStudents.length;
        let presentInClass = 0;

        classStudents.forEach(s => {
          if (classData[s.roll] && classData[s.roll].status === 'present') {
            presentInClass++;
          }
        });

        newStats[className] = {
          total: totalInClass,
          present: presentInClass
        };

        tStudents += totalInClass;
        tPresent += presentInClass;
      }

      setStats(newStats);
      setTotalStudents(tStudents);
      setTotalPresent(tPresent);
      setIsLoading(false);
    };

    fetchStats();
  }, [date]);

  const classes = Object.keys(defaultData);

  return (
    <div className="container dashboard animate-fade-in">
      {/* Overview Cards */}
      <div className="stats-overview">
        <div className="stat-card primary">
          <div className="stat-icon"><Users size={24} /></div>
          <div className="stat-info">
            <h3>মোট ছাত্র</h3>
            <p>{toBengaliNumber(totalStudents)}</p>
          </div>
        </div>
        <div className="stat-card success">
          <div className="stat-icon"><UserCheck size={24} /></div>
          <div className="stat-info">
            <h3>মোট উপস্থিত</h3>
            <p>{toBengaliNumber(totalPresent)}</p>
          </div>
        </div>
      </div>

      <div className="classes-section">
        <h2 className="section-title">শ্রেণী নির্বাচন করুন</h2>
        
        <div className="class-grid">
          {classes.map((className) => {
            const classStat = stats[className] || { total: 0, present: 0 };
            const percent = classStat.total > 0 ? Math.round((classStat.present / classStat.total) * 100) : 0;
            
            return (
              <button 
                key={className} 
                className="class-card"
                onClick={() => onSelectClass(className)}
              >
                <div className="class-header">
                  <h3>{className}</h3>
                  <div className="badge">{toBengaliNumber(classStat.total)} জন</div>
                </div>
                
                <div className="class-progress">
                  <div className="progress-text">
                    <span>উপস্থিত: {toBengaliNumber(classStat.present)}</span>
                    <span>{toBengaliNumber(percent)}%</span>
                  </div>
                  <div className="progress-bar-bg">
                    <div 
                      className="progress-bar-fill" 
                      style={{ width: `${percent}%`, backgroundColor: percent > 80 ? 'var(--color-success)' : percent > 50 ? 'var(--color-warning)' : 'var(--color-danger)' }}
                    ></div>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export default Dashboard;
