// src/utils/storage.js
import defaultData from '../data/nurani.json';
import { supabase } from './supabaseClient';

// Gets today's date in YYYY-MM-DD format
export const getTodayDateString = () => {
  const today = new Date();
  const yyyy = today.getFullYear();
  const mm = String(today.getMonth() + 1).padStart(2, '0');
  const dd = String(today.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
};

// Initialize a day's record using the default static data if not present
export const createEmptyDayRecord = () => {
  const dayRecord = {};
  for (const [className, students] of Object.entries(defaultData)) {
    dayRecord[className] = {};
    students.forEach(student => {
      dayRecord[className][student.roll] = {
        status: 'present', // Defaults to present
        uniform: true,
        shoes: true,
        idCard: true,
        parentCalled: false
      };
    });
  }
  return dayRecord;
};

// ASYNC: Get the attendance data from Supabase for a specific date
export const getAttendanceByDate = async (dateString) => {
  try {
    const { data, error } = await supabase
      .from('daily_attendance')
      .select('data')
      .eq('date', dateString)
      .maybeSingle();

    if (error) throw error;
    if (data && data.data) return data.data;
  } catch (error) {
    console.error("Error fetching attendance from Supabase:", error);
  }
  // Return default if error or not found
  return createEmptyDayRecord(); 
};

// ASYNC: Save the attendance data to Supabase (upsert based on unique date)
export const saveAttendanceByDate = async (dateString, payloadData) => {
  try {
    const { error } = await supabase
      .from('daily_attendance')
      .upsert(
        { date: dateString, data: payloadData },
        { onConflict: 'date' }
      );
      
    if (error) throw error;
  } catch (error) {
    console.error("Error saving attendance to Supabase:", error);
  }
};

// ASYNC: Get all unique dates from Supabase
export const getAllSavedDates = async () => {
  try {
    const { data, error } = await supabase
      .from('daily_attendance')
      .select('date')
      .order('date', { ascending: false });

    if (error) throw error;
    if (data && data.length > 0) {
      return data.map(record => record.date);
    }
  } catch (error) {
    console.error("Error fetching saved dates:", error);
  }
  return [];
};

// ASYNC: Get attendance records for a specific date range
export const fetchAttendanceDateRange = async (startDateStr, endDateStr) => {
  try {
    const { data, error } = await supabase
      .from('daily_attendance')
      .select('date, data')
      .gte('date', startDateStr)
      .lte('date', endDateStr)
      .order('date', { ascending: true });

    if (error) throw error;
    return data || [];
  } catch (error) {
    console.error("Error fetching date range:", error);
    return [];
  }
};

// English to Bengali number converter
export const toBengaliNumber = (num) => {
    if (num === null || num === undefined) return '';
    const engToBd = {'0': '০', '1': '১', '2': '২', '3': '৩', '4': '৪', '5': '৫', '6': '৬', '7': '৭', '8': '৮', '9': '৯'};
    return String(num).replace(/[0-9]/g, x => engToBd[x]);
};

// Format date nicely (for display)
export const formatDisplayDate = (dateString) => {
    if (!dateString) return '';
    const date = new Date(dateString);
    return date.toLocaleDateString('bn-BD', { year: 'numeric', month: 'long', day: 'numeric' });
};
