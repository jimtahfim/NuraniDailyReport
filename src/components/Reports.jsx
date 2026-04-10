import React, { useState, useEffect } from 'react';
import { getAllSavedDates, getAttendanceByDate, formatDisplayDate, toBengaliNumber } from '../utils/storage';
import defaultData from '../data/nurani.json';
import { CalendarDays, LayoutList } from 'lucide-react';
import './Reports.css';

function Reports() {
  const [savedDates, setSavedDates] = useState([]);
  const [selectedDate, setSelectedDate] = useState('');
  const [reportData, setReportData] = useState(null);

  useEffect(() => {
    const fetchData = async () => {
      const dates = await getAllSavedDates();
      setSavedDates(dates);
      if (dates.length > 0) {
        setSelectedDate(dates[0]);
      } else {
        // Setup current day if none saved yet
        const today = new Date().toISOString().split('T')[0];
        setSavedDates([today]);
        setSelectedDate(today);
      }
    };
    fetchData();
  }, []);

  useEffect(() => {
    if (selectedDate) {
      generateReportDetails(selectedDate);
    }
  }, [selectedDate]);

  const generateReportDetails = async (date) => {
    const rawData = await getAttendanceByDate(date);
    let totals = {
      students: 0,
      present: 0,
      absent: 0,
      uniform: 0,
      shoes: 0,
      idCard: 0
    };

    const classStats = [];

    for (const className in defaultData) {
      const roster = defaultData[className];
      const classData = rawData[className] || {};
      
      let present = 0;
      let absent = 0;
      let uniform = 0;
      let shoes = 0;
      let idCard = 0;

      roster.forEach(s => {
         const d = classData[s.roll] || { status: 'present', uniform: false, shoes: false, idCard: false };
         if (d.status === 'present') {
             present++;
             if (d.uniform) uniform++;
             if (d.shoes) shoes++;
             if (d.idCard) idCard++;
         } else {
             absent++;
         }
      });

      totals.students += roster.length;
      totals.present += present;
      totals.absent += absent;
      totals.uniform += uniform;
      totals.shoes += shoes;
      totals.idCard += idCard;

      classStats.push({
         className,
         total: roster.length,
         present,
         absent,
         uniform,
         shoes,
         idCard,
         presentPercent: roster.length > 0 ? Math.round((present / roster.length) * 100) : 0
      });
    }

    setReportData({ totals, classStats });
  };

  const exportAsJSON = async () => {
    const rawData = await getAttendanceByDate(selectedDate);
    const blob = new Blob([JSON.stringify(rawData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `attendance_${selectedDate}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const exportAsCSV = async () => {
     let csvContent = "Class,Roll,Name,Status,Uniform,Shoes,ID Card\n";
     const rawData = await getAttendanceByDate(selectedDate);
     
     for (const className in defaultData) {
        const roster = defaultData[className];
        const classData = rawData[className] || {};
        
        roster.forEach(s => {
            const d = classData[s.roll] || { status: 'present', uniform: false, shoes: false, idCard: false };
            csvContent += `"${className}",${s.roll},"${s.name}",${d.status},${d.uniform ? 'Yes':'No'},${d.shoes ? 'Yes':'No'},${d.idCard ? 'Yes':'No'}\n`;
        });
     }

     const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
     const url = URL.createObjectURL(blob);
     const a = document.createElement('a');
     a.href = url;
     a.download = `attendance_${selectedDate}.csv`;
     a.click();
     URL.revokeObjectURL(url);
  };

  return (
    <div className="container reports-page animate-fade-in">
      <div className="date-selector-card">
        <div className="selector-header">
           <CalendarDays size={24} className="primary-text" />
           <h2>রিপোর্ট এবং ইতিহাস</h2>
        </div>
        <div className="select-wrapper">
          <select 
            value={selectedDate} 
            onChange={(e) => setSelectedDate(e.target.value)}
          >
            {savedDates.map(date => (
               <option key={date} value={date}>{formatDisplayDate(date)}</option>
            ))}
          </select>
        </div>
      </div>

      {reportData && (
        <>
          <div className="summary-cards">
            <div className="metric-box">
              <span className="metric-label">মোট ছাত্র</span>
              <span className="metric-value">{toBengaliNumber(reportData.totals.students)}</span>
            </div>
            <div className="metric-box success-bg">
              <span className="metric-label">উপস্থিত</span>
              <span className="metric-value">{toBengaliNumber(reportData.totals.present)}</span>
            </div>
            <div className="metric-box danger-bg">
              <span className="metric-label">অনুপস্থিত</span>
              <span className="metric-value">{toBengaliNumber(reportData.totals.absent)}</span>
            </div>
          </div>
          
          {/* Trackers overview */}
          <div className="trackers-overview">
             <h3>উপস্থিতদের পরিদর্শন সারাংশ</h3>
             <div className="tracker-stats-grid">
               <div className="t-stat">
                 <span className="t-value">{toBengaliNumber(reportData.totals.uniform)}</span>
                 <span className="t-label">ইউনিফর্ম</span>
               </div>
               <div className="t-stat">
                 <span className="t-value">{toBengaliNumber(reportData.totals.shoes)}</span>
                 <span className="t-label">সাদা জুতো</span>
               </div>
               <div className="t-stat">
                 <span className="t-value">{toBengaliNumber(reportData.totals.idCard)}</span>
                 <span className="t-label">আইডি কার্ড</span>
               </div>
             </div>
          </div>

          <div className="class-reports">
            <h3 className="section-subtitle"><LayoutList size={18} /> শ্রেণীভিত্তিক রিপোর্ট</h3>
            {reportData.classStats.map(stat => (
               <div key={stat.className} className="report-class-row">
                 <div className="rc-header">
                    <h4>{stat.className}</h4>
                    <span className="rc-percent">{toBengaliNumber(stat.presentPercent)}%</span>
                  </div>
                  <div className="rc-details">
                     <span>উপস্থিত: <strong>{toBengaliNumber(stat.present)}</strong>/{toBengaliNumber(stat.total)}</span>
                     <span>ইউনিফর্ম: {toBengaliNumber(stat.uniform)}</span>
                     <span>জুতো: {toBengaliNumber(stat.shoes)}</span>
                     <span>আইডি: {toBengaliNumber(stat.idCard)}</span>
                  </div>
               </div>
             ))}
          </div>
        </>
      )}
    </div>
  );
}

export default Reports;
