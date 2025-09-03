
import { PatientData } from '@/types/patient';
import { getPatientById } from './dataManager';

export const encodeQRData = (patient: PatientData): string => {
  // Simple, compact format for better detection
  const qrData = {
    type: 'patient',
    id: patient.id,
    firstName: patient.firstName,
    lastName: patient.lastName,
    phone: patient.phone,
    email: patient.email,
    dateOfBirth: patient.dateOfBirth,
    gender: patient.gender,
    address: patient.address,
    emergencyContact: patient.emergencyContact,
    emergencyPhone: patient.emergencyPhone,
    medicalHistory: patient.medicalHistory,
    allergies: patient.allergies,
    insurance: patient.insurance
  };
  
  return JSON.stringify(qrData);
};

export const decodeQRData = async (qrString: string): Promise<PatientData> => {
  try {
    console.log("Attempting to decode QR data:", qrString);
    
    // Check if it's just a patient ID (compact mode)
    if (qrString.length < 50 && !qrString.includes('{') && !qrString.includes('"')) {
      console.log("Detected compact mode QR code (patient ID only):", qrString);
      
      const patient = await getPatientById(qrString.trim());
      if (!patient) {
        throw new Error(`Patient not found with ID: ${qrString}`);
      }
      
      console.log("Successfully retrieved patient from compact QR:", patient);
      return patient;
    }
    
    // Handle JSON data
    const parsed = JSON.parse(qrString);
    console.log("Parsed QR data:", parsed);
    
    let patientData: any;
    
    // Handle different formats
    if (parsed.type === 'patient' && parsed.id) {
      // New simple format
      patientData = parsed;
      console.log("Using simple patient format");
    } else if (parsed.type === 'dental_patient' && parsed.data) {
      // Legacy format with wrapper
      patientData = parsed.data;
      console.log("Using legacy format with wrapper");
    } else if (parsed.firstName || parsed.lastName) {
      // Direct patient data
      patientData = parsed;
      console.log("Using direct patient data format");
    } else {
      throw new Error('Invalid QR code format - no patient data found');
    }
    
    // Ensure all required fields exist
    const patient: PatientData = {
      id: patientData.id || '',
      fullName: patientData.fullName || `${patientData.firstName || ''} ${patientData.lastName || ''}`.trim() || '',
      firstName: patientData.firstName || '',
      lastName: patientData.lastName || '',
      dateOfBirth: patientData.dateOfBirth || '',
      gender: patientData.gender || '',
      contactOrder: patientData.contactOrder || '',
      phone: patientData.phone || '',
      email: patientData.email || '',
      address: patientData.address || '',
      emergencyContact: patientData.emergencyContact || '',
      emergencyContactName: patientData.emergencyContactName || '',
      emergencyPhone: patientData.emergencyPhone || '',
      medicalInformation: patientData.medicalInformation || '',
      medicalHistory: patientData.medicalHistory || '',
      allergies: patientData.allergies || '',
      insurance: patientData.insurance || '',
      dentalTechnologistName: patientData.dentalTechnologistName || '',
      dentalTechnologistPosition: patientData.dentalTechnologistPosition || '',
      dentalTechnologistContact: patientData.dentalTechnologistContact || '',
      hospitalClinicName: patientData.hospitalClinicName || '',
      createdAt: patientData.createdAt || '',
      lastVisit: patientData.lastVisit || ''
    };
    
    console.log("Successfully decoded patient:", patient);
    return patient;
  } catch (error) {
    console.error("Error decoding QR data:", error);
    console.log("Raw QR string that failed:", qrString);
    throw new Error('Failed to decode QR data: Invalid format or patient not found');
  }
};

export const validatePatientData = (patient: Partial<PatientData>): boolean => {
  return !!(patient.firstName && patient.lastName && patient.phone);
};

export const getPatientDataCompleteness = (patient: PatientData): { 
  completeness: number; 
  missingFields: string[];
  criticalFieldsPresent: boolean;
} => {
  const allFields = [
    'id', 'firstName', 'lastName', 'dateOfBirth', 'gender', 
    'phone', 'email', 'address', 'emergencyContact', 'emergencyPhone',
    'medicalHistory', 'allergies', 'insurance'
  ];
  
  const criticalFields = ['firstName', 'lastName', 'phone'];
  const missingFields: string[] = [];
  let presentFields = 0;
  
  allFields.forEach(field => {
    const value = patient[field as keyof PatientData];
    if (value && value.toString().trim()) {
      presentFields++;
    } else {
      missingFields.push(field);
    }
  });
  
  const criticalFieldsPresent = criticalFields.every(field => {
    const value = patient[field as keyof PatientData];
    return value && value.toString().trim();
  });
  
  return {
    completeness: Math.round((presentFields / allFields.length) * 100),
    missingFields,
    criticalFieldsPresent
  };
};
