import React, { useState, useEffect, useRef } from 'react';
import defaultData from '../data/nurani.json';
import { fetchAttendanceDateRange, formatDisplayDate, toBengaliNumber } from '../utils/storage';
import { Download, Users, CalendarDays, Activity } from 'lucide-react';
import './StudentReport.css';

function ClassReport() {
  const [selectedClass, setSelectedClass] = useState(Object.keys(defaultData)[0]);
  const [selectedStudent, setSelectedStudent] = useState('all');
  
  const today = new Date();
  const pastDate = new Date();
  pastDate.setDate(today.getDate() - 7);
  
  const [startDate, setStartDate] = useState(pastDate.toISOString().split('T')[0]);
  const [endDate, setEndDate] = useState(today.toISOString().split('T')[0]);
  
  const [reportData, setReportData] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const reportRef = useRef();

  // Populate students based on selected class
  const classStudents = defaultData[selectedClass] || [];

  useEffect(() => {
    // reset selected student if changing class
    setSelectedStudent('all');
  }, [selectedClass]);

  useEffect(() => {
    generateReport();
  }, [selectedClass, selectedStudent, startDate, endDate]);

  const generateReport = async () => {
    setIsLoading(true);
    
    const fetchedRecords = await fetchAttendanceDateRange(startDate, endDate);
    
    // Initialize stats for each student in the class
    const studentStats = {};
    classStudents.forEach(student => {
        studentStats[student.roll] = {
            roll: student.roll,
            name: student.name,
            totalTracked: 0,
            present: 0,
            absent: 0,
            parentCalled: 0,
            parentNotCalled: 0,
            uniformMisses: 0,
            shoeMisses: 0,
            idMisses: 0
        };
    });

    let totalClassDaysRendered = 0;

    fetchedRecords.forEach(record => {
      const dayData = record.data;
      if (dayData && dayData[selectedClass]) {
        totalClassDaysRendered++;
        const sDataMap = dayData[selectedClass];
        
        // Loop through all enrolled students and update stats based on that day
        classStudents.forEach(student => {
            const sData = sDataMap[student.roll];
            if (sData) {
                studentStats[student.roll].totalTracked++;
                if (sData.status === 'present') {
                    studentStats[student.roll].present++;
                    if (!sData.uniform) studentStats[student.roll].uniformMisses++;
                    if (!sData.shoes) studentStats[student.roll].shoeMisses++;
                    if (!sData.idCard) studentStats[student.roll].idMisses++;
                } else if (sData.status === 'absent') {
                    studentStats[student.roll].absent++;
                    if (sData.parentCalled) {
                        studentStats[student.roll].parentCalled++;
                    } else {
                        studentStats[student.roll].parentNotCalled++;
                    }
                }
            }
        });
      }
    });

    // Compute percentages
    let finalStudents = Object.values(studentStats);
    if (selectedStudent !== 'all') {
       finalStudents = finalStudents.filter(s => s.roll === selectedStudent);
    }

    finalStudents = finalStudents.map(s => {
       const total = s.totalTracked || 1; // prevent divide by zero
       const presentPct = Math.round((s.present / total) * 100);
       
       // Percent of time they wore items when present
       const presentDays = s.present || 1;
       const uniformPct = Math.round(((s.present - s.uniformMisses) / presentDays) * 100);
       const shoePct = Math.round(((s.present - s.shoeMisses) / presentDays) * 100);
       const idPct = Math.round(((s.present - s.idMisses) / presentDays) * 100);

       // If student hasn't been tracked, default to 0% to avoid misleading 100%
       return { 
           ...s, 
           presentPct: s.totalTracked === 0 ? 0 : presentPct, 
           uniformPct: s.present === 0 ? 0 : uniformPct, 
           shoePct: s.present === 0 ? 0 : shoePct, 
           idPct: s.present === 0 ? 0 : idPct 
       };
    });

    setReportData({
        totalDaysRendered: totalClassDaysRendered,
        students: finalStudents
    });
    
    setIsLoading(false);
  };

  const handleDownloadPDF = () => {
    // Generate isolated Print Native PDF 
    const originalTitle = document.title;
    document.title = `ClassReport_${selectedClass}_${startDate}_to_${endDate}`;
    
    window.print();
    
    // Restore title
    setTimeout(() => { document.title = originalTitle; }, 1000);
  };

  const formatShortDate = (d) => {
    return new Date(d).toLocaleDateString('bn-BD', { day: 'numeric', month: 'long', year: 'numeric' });
  };

  return (
    <div className="container student-report-page animate-fade-in">
      <div className="card report-config-card">
        <div className="card-header">
           <Users size={24} className="primary-text" />
           <h2>অ্যানালাইসিস ও পারফর্মেন্স রিপোর্ট</h2>
        </div>
        
        <div className="filters-grid">
          <div className="filter-group">
            <label>শ্রেণী নির্বাচন করুন</label>
            <select value={selectedClass} onChange={(e) => setSelectedClass(e.target.value)}>
              {Object.keys(defaultData).map(c => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>

          <div className="filter-group">
            <label>ছাত্র নির্বাচন করুন</label>
            <select value={selectedStudent} onChange={(e) => setSelectedStudent(e.target.value)}>
              <option value="all">সব ছাত্র (ক্লাস-ভিত্তিক)</option>
              {classStudents.map(s => (
                <option key={s.roll} value={s.roll}>{s.roll} - {s.name}</option>
              ))}
            </select>
          </div>

          <div className="filter-group">
            <label>শুরুর তারিখ</label>
            <input type="date" className="date-input" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
          </div>

          <div className="filter-group">
            <label>শেষের তারিখ</label>
            <input type="date" className="date-input" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
          </div>
        </div>
      </div>

      {isLoading ? (
        <div className="loading-state">ডাটা লোড হচ্ছে...</div>
      ) : reportData && reportData.students.length > 0 ? (
        <div className="report-results">
          <button className="primary-btn download-btn no-print" onClick={handleDownloadPDF}>
            <Download size={18} /> <span>প্রিন্ট / পিডিএফ করুন</span>
          </button>
          
          <div className="printable-area" ref={reportRef}>
             <div className="print-header">
                <h2>নূরানী ডেইলী রিপোর্ট</h2>
                <p>শ্রেণী: <strong>{selectedClass}</strong> | সময়কাল: {formatShortDate(startDate)} থেকে {formatShortDate(endDate)}</p>
                <p style={{fontSize: '0.9rem', color: '#888', marginTop: '4px'}}>
                    {selectedStudent !== 'all' ? `ছাত্র: ${reportData.students[0].name} (রোল: ${toBengaliNumber(reportData.students[0].roll)})` : `মোট কাজের দিন: ${toBengaliNumber(reportData.totalDaysRendered)}`}
                </p>
             </div>
             
             <div className="class-table-wrapper">
                <table className="class-report-table">
                  <thead>
                     <tr>
                        <th style={{width: '60px'}}>রোল</th>
                        <th>নাম</th>
                        <th>উপস্থিতি</th>
                        <th>ইউনিফর্ম</th>
                        <th>সাদা জুতো</th>
                        <th>আইডি কার্ড</th>
                        <th className="warning-col">কল করা হয়েছে</th>
                        <th className="danger-col">কল করা হয়নি!</th>
                     </tr>
                  </thead>
                  <tbody>
                     {reportData.students.map(student => (
                        <tr key={student.roll}>
                           <td className="center-col"><strong>{toBengaliNumber(student.roll)}</strong></td>
                           <td>{student.name}</td>
                           <td className="center-col success-text">
                              <strong>{toBengaliNumber(student.presentPct)}%</strong>
                              <div style={{fontSize: '0.8rem', color: '#666'}}>({toBengaliNumber(student.present)}/{toBengaliNumber(student.totalTracked)})</div>
                           </td>
                           <td className="center-col"><strong>{toBengaliNumber(student.uniformPct)}%</strong></td>
                           <td className="center-col"><strong>{toBengaliNumber(student.shoePct)}%</strong></td>
                           <td className="center-col"><strong>{toBengaliNumber(student.idPct)}%</strong></td>
                           <td className="center-col">
                              {student.parentCalled > 0 ? <span className="warning-badge">{toBengaliNumber(student.parentCalled)}</span> : '-'}
                           </td>
                           <td className="center-col">
                              {student.parentNotCalled > 0 ? <span className="danger-badge">{toBengaliNumber(student.parentNotCalled)}</span> : '-'}
                           </td>
                        </tr>
                     ))}
                  </tbody>
                </table>
             </div>
          </div>
        </div>
      ) : (
        <div className="loading-state">কোনো ডাটা পাওয়া যায়নি</div>
      )}
    </div>
  );
}

export default ClassReport;
