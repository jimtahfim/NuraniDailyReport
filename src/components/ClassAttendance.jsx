import React, { useState, useEffect } from 'react';
import { getAttendanceByDate, saveAttendanceByDate, toBengaliNumber } from '../utils/storage';
import defaultData from '../data/nurani.json';
import { ArrowLeft, CheckCircle2, XCircle, User, LayoutList, Search, Activity, Check } from 'lucide-react';
import './ClassAttendance.css';

function ClassAttendance({ className, date, onBack }) {
  const [studentsData, setStudentsData] = useState({});
  const [searchQuery, setSearchQuery] = useState('');
  const [filter, setFilter] = useState('all'); // 'all', 'present', 'absent'
  
  // All students for this specific class
  const classRoster = defaultData[className] || [];

  useEffect(() => {
    // Load attendance from storage
    const loadData = async () => {
      const allData = await getAttendanceByDate(date);
      if (allData[className]) {
        setStudentsData(allData[className]);
      }
    };
    loadData();
  }, [className, date]);

  // Synchronize changes to storage
  const updateStudentData = async (roll, updates) => {
    const updatedClassData = {
        ...studentsData,
        [roll]: {
            ...studentsData[roll],
            ...updates
        }
    };
    
    // Auto toggle tracking traits based on presence
    if (updates.status === 'absent') {
        updatedClassData[roll].uniform = false;
        updatedClassData[roll].shoes = false;
        updatedClassData[roll].idCard = false;
    } else if (updates.status === 'present') {
        updatedClassData[roll].uniform = true;
        updatedClassData[roll].shoes = true;
        updatedClassData[roll].idCard = true;
    }

    // Set state immediately (Optimistic UI Update)
    setStudentsData(updatedClassData);

    // Save to storage async
    const allData = await getAttendanceByDate(date);
    allData[className] = updatedClassData;
    await saveAttendanceByDate(date, allData);
  };

  const markAllPresent = async () => {
    const updatedClassData = { ...studentsData };
    classRoster.forEach(student => {
       if (updatedClassData[student.roll]) {
         updatedClassData[student.roll].status = 'present';
       } else {
         updatedClassData[student.roll] = { status: 'present', uniform: true, shoes: true, idCard: true };
       }
    });

    // Set state immediately (Optimistic UI Update)
    setStudentsData(updatedClassData);
    
    // Save to storage async
    const allData = await getAttendanceByDate(date);
    allData[className] = updatedClassData;
    await saveAttendanceByDate(date, allData);
  };

  // derived stats
  const totalStudents = classRoster.length;
  const presentStudents = Object.values(studentsData).filter(s => s.status === 'present').length;
  const absentStudents = Object.values(studentsData).filter(s => s.status === 'absent').length;

  const filteredRoster = classRoster.filter(student => {
      const isMatch = student.name.includes(searchQuery) || student.roll.includes(searchQuery);
      const studentData = studentsData[student.roll] || {};
      
      if (!isMatch) return false;
      if (filter === 'present' && studentData.status !== 'present') return false;
      if (filter === 'absent' && studentData.status !== 'absent') return false;
      
      return true;
  });

  return (
    <div className="attendance-page animate-fade-in">
      <div className="attendance-header">
        <div className="container header-content">
          <button className="back-btn" onClick={onBack}>
            <ArrowLeft size={20} />
            <span>ফিরে যান</span>
          </button>
          <div className="class-title-area">
             <h2>{className}</h2>
             <span className="student-count">{totalStudents} জন ছাত্র</span>
          </div>
        </div>
      </div>

      <div className="container">
        {/* Actions Bar */}
        <div className="actions-bar">
          <div className="search-box">
            <Search size={18} className="search-icon" />
            <input 
              type="text" 
              placeholder="ছাত্রের নাম বা রোল খুঁজুন..." 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          
          <button className="mark-all-btn" onClick={markAllPresent}>
            <Check size={18} />
            <span>সবাই উপস্থিত</span>
          </button>
        </div>

        {/* Filter Tabs */}
        <div className="filter-tabs">
          <button className={filter === 'all' ? 'active' : ''} onClick={() => setFilter('all')}>
            সব ছাত্র ({toBengaliNumber(totalStudents)})
          </button>
          <button className={filter === 'present' ? 'active present' : ''} onClick={() => setFilter('present')}>
            উপস্থিত ({toBengaliNumber(presentStudents)})
          </button>
          <button className={filter === 'absent' ? 'active absent' : ''} onClick={() => setFilter('absent')}>
            অনুপস্থিত ({toBengaliNumber(absentStudents)})
          </button>
        </div>

        {/* Student List */}
        <div className="student-list">
          {filteredRoster.map(student => {
             const data = studentsData[student.roll] || { status: 'present', uniform: true, shoes: true, idCard: true, parentCalled: false };
             const isPresent = data.status === 'present';

             return (
               <div key={student.roll} className={`student-card ${isPresent ? 'is-present' : 'is-absent'}`}>
                 <div className="student-top-row">
                   <div className="student-identity">
                     <div className="student-roll">{student.roll}</div>
                     <div className="student-name">{student.name}</div>
                   </div>
                   
                   <div className="status-toggles">
                     <button 
                       className={`status-btn present ${isPresent ? 'active' : ''}`}
                       onClick={() => updateStudentData(student.roll, { status: 'present' })}
                     >
                       উপস্থিত
                     </button>
                     <button 
                       className={`status-btn absent ${!isPresent ? 'active' : ''}`}
                       onClick={() => updateStudentData(student.roll, { status: 'absent' })}
                     >
                       অনুপস্থিত
                     </button>
                   </div>
                 </div>

                 {/* Appearance Trackers - smoothly expand when present */}
                 <div className={`appearance-trackers ${isPresent ? 'expanded' : 'collapsed'}`}>
                   <div className="tracker-group">
                     <label className="checkbox-container">
                       <input 
                         type="checkbox" 
                         checked={data.uniform} 
                         onChange={(e) => updateStudentData(student.roll, { uniform: e.target.checked })}
                         disabled={!isPresent}
                       />
                       <span className="checkmark"></span>
                       ইউনিফর্ম
                     </label>
                     <label className="checkbox-container">
                       <input 
                         type="checkbox" 
                         checked={data.shoes} 
                         onChange={(e) => updateStudentData(student.roll, { shoes: e.target.checked })}
                         disabled={!isPresent}
                       />
                       <span className="checkmark"></span>
                       সাদা জুতো
                     </label>
                     <label className="checkbox-container">
                       <input 
                         type="checkbox" 
                         checked={data.idCard} 
                         onChange={(e) => updateStudentData(student.roll, { idCard: e.target.checked })}
                         disabled={!isPresent}
                       />
                       <span className="checkmark"></span>
                       আইডি কার্ড
                     </label>
                   </div>
                 </div>

                 {/* Absent Tracker - smoothly expand when absent */}
                 <div className={`appearance-trackers ${!isPresent ? 'expanded' : 'collapsed'}`}>
                   <div className="tracker-group">
                     <label className="checkbox-container">
                       <input 
                         type="checkbox" 
                         checked={data.parentCalled || false} 
                         onChange={(e) => updateStudentData(student.roll, { parentCalled: e.target.checked })}
                         disabled={isPresent}
                       />
                       <span className="checkmark"></span>
                       অভিভাবককে কল করা হয়েছে?
                     </label>
                   </div>
                 </div>
               </div>
             );
          })}
          
          {filteredRoster.length === 0 && (
            <div className="empty-state">
              <LayoutList size={40} className="empty-icon" />
              <p>কোনো ছাত্র পাওয়া যায়নি</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default ClassAttendance;
